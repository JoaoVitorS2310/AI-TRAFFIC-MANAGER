# Auditoria — Área do cliente (Shark Flow)

> **Regra Zero aplicada:** este inventário foi construído lendo o projeto em `D:\OpenCode\ai-traffic-manager` em 11/12/2026. Nenhuma tela, rota, ação, componente ou estado foi inferido de fora do código. Onde o relato do usuário diverge do que está no código, as duas versões são registradas separadamente.
>
> **Escopo:** `src/app/(dashboard)/**`, shell e navegação (`dashboard-shell.tsx`, `sidebar-nav.tsx`), componentes de dashboard, campanha, IA, otimizações, relatórios, configurações, créditos, notificações e criativos. Rotas públicas e de autenticação só entram quando são destino de um fluxo da área do cliente.
>
> **Não é este documento:** proposta de redesign. Ela está em `docs/PROPOSTA-REDESIGN.md`.

---

## 0. Fontes lidas

| Grupo | Arquivos |
|---|---|
| Rotas | `src/app/(dashboard)/**` (19 páginas + `layout.tsx`, `error.tsx`, `loading.tsx`, `not-found.tsx`), `src/app/chat/page.tsx`, `src/app/regularizar/page.tsx`, `src/app/pagamento/page.tsx`, `src/app/boas-vindas/page.tsx` |
| Shell e navegação | `src/components/layout/dashboard-shell.tsx`, `src/components/layout/sidebar-nav.tsx`, `src/components/layout/theme-toggle.tsx` |
| Dashboard | `owner-dashboard.tsx`, `pro-dashboard.tsx`, `control-room.tsx`, `pro-metrics.tsx`, `campaigns-table.tsx`, `kpi-card.tsx`, `trend-chart.tsx`, `owner-trend-chart.tsx`, `geo-chart.tsx`, `ads-ranking.tsx`, `plain-language.tsx`, `demo-banner.tsx` |
| Campanha | `campaign-wizard.tsx`, `central-view.tsx`, `campaign-review.tsx`, `creative-script.tsx`, `creative-research.tsx`, `publish-panel.tsx`, `video-edit-panel.tsx` |
| IA e dados | `insights-panel.tsx`, `adjustment-panel.tsx`, `chat-panel.tsx`, `proposals-panel.tsx`, `reports-panel.tsx` |
| Config/conta | `experience-panel.tsx`, `plans-panel.tsx`, `meta-connection.tsx`, `members-panel.tsx`, `cancel-panel.tsx`, `whatsapp-panel.tsx`, `credits-panel.tsx`, `renewal-notice.tsx`, `billing/liquid-stripe-checkout.tsx`, `billing/embedded-checkout.tsx` |
| Primitivas e tema | `components/ui/*` (botão, input, card, alert, empty-state, skeleton, page-header, badge, status-pill, tooltip, tabs, switch, textarea), `src/app/globals.css`, `src/app/layout.tsx`, `components/brand/shark-mark.tsx` |
| Contrato de produto | `PRODUCT.md`, `docs/FLUXO-COMPLETO.md`, `src/lib/plans/*`, `src/app/api/**` (rotas consumidas pelas telas) |

---

## 1. Sumário executivo — achados que exigem decisão

1. **A Central de Campanhas (`/central`) é um duplicador encoberto.** Quatro abas reimplementam, com componentes próprios, quatro rotas dedicadas: conversa (~`/campanha/nova` + `/chat/assistente`), pesquisa (`/campanha/pesquisa`), roteiros (`/campanha/criativo`) e upload (`/campanha/editar-video`). O botão "Comece por aqui" da Visão geral e os links de "Enviar vídeo" apontam para `/central`. Não há fonte única de verdade.
2. **O wizard não guarda progresso ao sair no meio.** `step`, `view` e `answers` vivem apenas em `useState` (`campaign-wizard.tsx:111-114`). A persistência em `sessionStorage` acontece **somente** no `savePlan()` final (`linhas 215-253`). A view `"saved"` existe no JSX (`linhas 610-634`) mas **nunca é setada** — estado inalcançável.
3. **Itens de Inteligência se sobrepõem.** `/ai/ajustes` lê as **mesmas propostas** de `/optimizations` e mostra before/after com travas `CONFIRMO`, mas declara "nada é executado aqui". `/chat/assistente` é um segundo sistema de conversa, paralelo à aba de conversa da Central. `/ai` gera propostas que só são decididas em `/optimizations`.
4. **Bug de link real:** o botão "Conversar com a IA" em `insights-panel.tsx:257` navega para `/chat?insightId=...`. A rota `/chat` é um alias público que faz `permanentRedirect("/")` (`src/app/chat/page.tsx:8`). O insight é perdido e o usuário cai na landing.
5. **Bug relatado do print (troca de modo):** relatado como `response.json()` sem tratar corpo vazio (`Unexpected end of JSON input`) em `experience-panel.tsx`. **Estado observado:** o arquivo já usa `response.text()` com `JSON.parse` dentro de `try/catch` (`linhas 28-34`), ou seja, a defesa existe no código atual. Registrado como *relato com mitigação já presente*, com recomendação de não regredir e de estender a defesa aos demais call sites.
6. **Call sites sem defesa equivalente:** `central-view.tsx:49,74,93`, `insights-panel.tsx:94,116`, `proposals-panel.tsx:66,79,99`, `reports-panel.tsx:31,44`, `cancel-panel.tsx:38`, `meta-connection.tsx:53,77`, `creative-script.tsx:33`, `renewal-notice.tsx:25`. Todos chamam `response.json()` diretamente e podem apresentar o mesmo erro de corpo vazio.
7. **O painel não consome dados reais da Meta.** `/dashboard` chama `getDemoDashboardData()` (`dashboard/page.tsx:56`) e `/analytics` usa `buildSeries()` local (`analytics-view.tsx:50-75`), mesmo após a sincronização real gravar métricas no banco. O aviso "Fonte: gerador local de dados fictícios" está no rodapé (`dashboard/page.tsx:72-74`) e o badge `DEMONSTRAÇÃO` aparece em várias telas — transparência preservada, mas o fluxo "conectei e sincronizei, por que continua igual?" não tem resposta na interface.
8. **Créditos está no grupo Criação**, mas é função de saldo/pagamento.
9. **Cobertura de `prefers-reduced-motion` é parcial.** Existem vários blocos em `globals.css`, mas `.atm-animate-in`, `.atm-stagger`, `.atm-shimmer` e `.atm-progress` não aparecem em nenhum deles.
10. **O menu "Produtos" da topbar repete os 15 itens da sidebar** em um popover de 340px (`dashboard-shell.tsx:321-358`), acima do limite de 7±2 itens por agrupamento.

---

## 2. Navegação inventariada

### 2.1 Sidebar (`sidebar-nav.tsx:29-65`)

| Grupo | Item | Rota | Ícone | Observação |
|---|---|---|---|---|
| Monitoramento | Visão geral | `/dashboard` | LayoutDashboard | |
| Monitoramento | Central de Campanhas | `/central` | Sparkles | Duplicadora (ver §6.2) |
| Monitoramento | Analytics | `/analytics` | Activity | Título da página é "Tráfego pago" |
| Criação | Nova campanha | `/campanha/nova` | Plus | |
| Criação | Publicar | `/campanha/publicar` | Send | |
| Criação | Editar vídeo | `/campanha/editar-video` | Film | |
| Criação | Pesquisa | `/campanha/pesquisa` | Search | |
| Criação | Créditos | `/campanha/creditos` | Wallet | Função de cobrança no grupo de criação |
| Inteligência | Insights da IA | `/ai` | Bot | |
| Inteligência | Ajustes com IA | `/ai/ajustes` | Sparkles | Só prévia; não executa |
| Inteligência | Assistente de IA | `/chat/assistente` | MessageSquare | Título da página é "Conversas" |
| Inteligência | Otimizações | `/optimizations` | SlidersHorizontal | Decisão e aplicação reais |
| Inteligência | Relatórios | `/reports` | FileText | Entregável, não inteligência |
| Conta | Configurações | `/settings` | Settings | 5 seções empilhadas |
| Conta | Notificações | `/settings/notificacoes` | Bell | WhatsApp |

### 2.2 Topbar / shell (`dashboard-shell.tsx`)

| Elemento | Local | Comportamento observado |
|---|---|---|
| Skip link | `linha 197` | `.atm-skip-link` → `#conteudo-principal` |
| Brand + tagline | `208-225` | "Shark Flow" e "Tráfego com correnteza clara" |
| Indicador "Sinais da operação" | `226-231` | Decorativo, sem ação |
| Breadcrumb compacto "Área de trabalho / {label}" | `316-319` | Só desktop; duplica o título da página |
| Menu "Produtos" | `321-358` | Popover com todos os 15 itens da sidebar; nenhuma funcionalidade própria |
| Busca | `360-382` e diálogo `402-477` | Atalhos `/` e `⌘/Ctrl+K` (`139-149`); filtra **apenas nomes de páginas do menu** (`93-98`); setas/Home/End/Enter/Esc; `role="combobox"` + `listbox` |
| "Nova organização" | `385-392` | Link para `/boas-vindas?nova=1` |
| OrgSwitcher | `393` | Troca de organização |
| E-mail do usuário | `394` | Só `xl` |
| ThemeToggle | `395` | Claro/escuro/sistema via cookie + `.dark` |
| SignOutButton | `396` | Saída |
| Barra de progresso de rolagem | `399` | Decorativa |
| Aviso de renovação | `RenewalNotice` no layout | Toast flutuante inferior direito, condicional (≤7 dias) |

**Ordem de foco atual:** skip link → logo → indicador → collapse → nav (15 links) → "Voltar ao site" → menu mobile (quando aberto) → Produtos → busca → Nova organização → OrgSwitcher → tema → sair → main.

---

## 3. Inventário de telas

Legenda de "Público": **I** = iniciante, **P** = profissional, **A** = ambos. Legenda de "Estado atual": Implementado, Parcial, Demo, Alias, Inalcançável.

### 3.1 Monitoramento

| Nome | Rota | O que faz | Público | Estado atual | Problema de clareza | O que sobra | O que falta | Destino proposto (motivo) |
|---|---|---|---|---|---|---|---|---|
| Visão geral | `/dashboard` | KPIs, "para onde foi seu dinheiro", tendência, tabela de campanhas, glossário (modo I) ou comparação, tabelas, ferramentas e copiloto (modo P) | A | Implementado / Demo | Duas interfaces para a mesma rota escolhidas por `trafficProfile`; nenhuma alternância visível no topo; dados fictícios mesmo após sincronização; breadcrumb "Painel" não leva a lugar | Blocos duplicados de KPI (`kpi-card.tsx` e `owner-dashboard.tsx`/`pro-dashboard.tsx`); "Sinais da operação" sem significado; aviso de fonte no rodapé | Seletor de período visível; estado "dados reais vs demo" no topo; ponte explícita para a conta Meta conectada | **Manter como Início.** Unir variantes em um único layout com nível de detalhe progressivo; matar componentes KPI órfãos |
| Central de Campanhas | `/central` | Quatro abas: conversa com IA, análise de referências coladas, roteiros de vídeo e upload de vídeo | I | Implementado | O título promete "um assistente", mas são quatro ferramentas independentes com estado local; trocar de aba descarta `result` (`central-view.tsx:122`) | Reimplementação de `/campanha/pesquisa`, `/campanha/criativo`, parte de `/campanha/editar-video` e do chat do assistente | Persistência do rascunho; indicador de qual ferramenta é "oficial" | **Fundir e remover como página.** Conversation → Criar com IA + IA copiloto; references → Criativos/Pesquisa; scripts → Criativos/Roteiros; upload → Criativos/Arquivos. Motivo: fim da duplicação |
| Tráfego pago (Analytics) | `/analytics` | 6 KPIs, gráfico combinado investimento/leads, tabela por campanha, gráfico CPL, tabela por cidade, distribuições de público com gate de plano | P | Implementado / Demo | Título "Tráfego pago" vs rota `/analytics` vs menu "Analytics"; 7 presets + período livre convivem sem hierarquia; público "ilustrativo" com gate de plano confunde dado real com teaser | `buildSeries()` local; legenda de gráfico repetida; texto "Dados ilustrativos" em três pontos | Conexão com dados sincronizados; explicação do que muda no plano Profissional sem parecer dado real | **Fundir em Campanhas.** Motivo: analytics é a leitura das campanhas, não uma seção separada |
| Campanhas (legado) | `/campaigns` | Redireciona para `/dashboard#campanhas` | A | Alias | Nenhum. Comentário no código já diz que campanhas passaram à Visão geral | Arquivo de 6 linhas | — | **Manter alias por compatibilidade**, apontando para a nova rota canônica de Campanhas |

### 3.2 Criação

| Nome | Rota | O que faz | Público | Estado atual | Problema de clareza | O que sobra | O que falta | Destino proposto (motivo) |
|---|---|---|---|---|---|---|---|---|
| Nova campanha (wizard) | `/campanha/nova` | 6 perguntas, resumo, correção por linha e `savePlan()` | I | Implementado / Parcial | Ao sair no meio, volta do zero; resumo guardado só no fim; breadcrumb passa por `/central`; view `"saved"` nunca aparece | Breadcrumb duplo "Central → Nova campanha"; texto "nada é cobrado" repetido 3 vezes | Rascunho automático e retomada visível; saída com "salvar e sair" | **Manter, renomear para Criar com IA.** Motivo: é o fluxo canônico; corrigir persistência e breadcrumb |
| Pesquisa de criativos | `/campanha/pesquisa` | Cole referências e pede leitura de padrões gerais | A | Implementado | Mesma chamada `/api/campaign-builder` da aba "references" da Central; texto de limites longo | Segundo Alert explicando que não copia concorrente | Histórico das analisesses | **Fundir em Criativos/Vídeos → aba Pesquisa.** Motivo: mesma função já existe em `/central` |
| Roteiro do criativo | `/campanha/criativo` | Gera roteiro original a partir de negócio, segmento e referências opcionais | I | Implementado | Fora da sidebar; só alcançável por breadcrumb/revisão; usa `id` fixo (`business`, `segment`, `material`) em vez de `useId` | Texto "nunca copiamos" repetido | Entrada pela área de criativos | **Fundir em Criativos/Vídeos → aba Roteiros.** Motivo: é produção de criativo |
| Revisar campanha | `/campanha/revisar` | Lê `sessionStorage` e mostra montagem, orçamento diário (mensal ÷ 30) e próximos passos | I | Implementado | Fora da sidebar; depende de `sessionStorage` — abre em outra aba e some; 4 CTAs na mesma linha, dois com o mesmo ícone `ShieldCheck` | Quarto botão "Conectar a Meta" duplica a ação de Configurações | Estado quando o plano existe no servidor mas não no `sessionStorage` | **Fundir em Criar com IA como última etapa.** Motivo: revisão é parte do wizard, não página solta |
| Publicar campanha | `/campanha/publicar` | Lista planos salvos, prévia e ações aprovar/publicar/ativar/rejeitar/cancelar com frase digitada | P | Implementado | "Publicar" tem três estados distintos (aprovar, publicar, ativar); a frase muda por ação; `blocked` vs `error` são dois Alerts diferentes | Link "Criar campanha" no empty state (correto) | Explicação do que significa cada frase antes de digitar | **Manter como etapa final de Campanhas.** Motivo: é o único fluxo de publicação com confirmação auditável |
| Editar vídeo | `/campanha/editar-video` | Seleciona asset, formato (9:16 / 4:5 / 1:1), observações e gera/aprova plano de edição | A | Implementado | Aviso "não foi executada" no topo e de novo no plano; empty state manda para `/central` fazer upload | Segundo aviso de aplicação não executada | Link direto para upload na nova tela de criativos | **Fundir em Criativos/Vídeos → aba Planos de edição.** Motivo: mesmo domínio dos arquivos |
| Créditos | `/campanha/creditos` | Saldo, solicitação de recarga com valor livre e histórico | A | Implementado | Chamado "Créditos" no menu Criação, mas é saldo e pagamento; mensagem de PIX indisponível é longa | Aviso "não inventamos QR code, valor mínimo ou prazo" | Agrupamento com assinatura e pagamentos | **Mover para Saldo/pagamentos.** Motivo: coerência de grupo |

### 3.3 Inteligência

| Nome | Rota | O que faz | Público | Estado atual | Problema de clareza | O que sobra | O que falta | Destino proposto (motivo) |
|---|---|---|---|---|---|---|---|---|
| Insights da IA | `/ai` | Analisa campanhas, salva insights, mostra severidade/evidência/recomendação e botões para conversa e proposta | A | Implementado / Demo | Badge "DEMONSTRAÇÃO" e Alert "DEMONSTRAÇÃO" e texto do modo em três avisos; botão "Conversar" quebra (ver §6.4) | Cadeia "Evidência → Diagnóstico → Recomendação → Aprovação" repetida em toda página | Correção do link; cartão de insight com estado de proposta já vinculada | **Fundir em IA copiloto → aba Insights.** Motivo: é o raciocínio que alimenta a conversa |
| Ajustes com IA | `/ai/ajustes` | Consulta propostas salvas, filtra por linguagem natural, mostra antes/depois desbloqueado por `CONFIRMO` | A | Implementado | Tela inteira declara que nada é executado; a aprovação real está em outra rota. Dois sistemas de "confirmação digitada" (`CONFIRMO` aqui, frase por ação em Publicar/Otimizações) | Trava de 20% e trava de exclusão são regras duplicadas em `riskOf()`; `blur-[6px]` esconde informação com `aria-hidden` | Um único lugar para prévia e decisão | **Remover como página; fundir a prévia em Otimizações.** Motivo: prévia sem decisão é caminho morto |
| Conversas | `/chat/assistente` | Chat persistente com histórico, sugestões, feedback e contexto opcional de insight | A | Implementado | Nome da rota (`/chat/assistente`), nome da aba ("Assistente de IA") e título ("Conversas") divergem; segundo chat existe na Central | 6 sugestões fixas; duas implementações de bolha (Central e ChatPanel) | Entrada única; indicador de fonte dos números | **Fundir em IA copiloto → aba Conversa.** Motivo: um assistente, um histórico |
| Otimizações | `/optimizations` | Propostas, contadores, gerar a partir de insight, aprovar/rejeitar/aplicar/desfazer, registro de responsável | P | Implementado | `executionEnabled` pode estar desligado enquanto botões de aprovar aparecem; `failureReason` aparece depois da ação, não antes | Segunda lista de "Gerar propostas" (vazia e não vazia) | Prévia integrada do que será mudado antes de aprovar | **Manter como IA copiloto → aba Otimizações.** Motivo: é o ponto de decisão humana |
| Relatórios | `/reports` | Geração semanal/mensal com snapshot, timeline de status e download de PDF | P | Implementado | Está no grupo "Inteligência" mas é um entregável; linha final expõe `POST /api/cron/reports` e `Bearer $CRON_SECRET` ao usuário comum | 3 cartões de contador acima da timeline | Agrupamento com saídas/exportações | **Mover para o agrupamento de saídas dentro de IA copiloto ou Campanhas.** Motivo: classificação correta; remover detalhe operacional de cron da UI |

### 3.4 Conta

| Nome | Rota | O que faz | Público | Estado atual | Problema de clareza | O que sobra | O que falta | Destino proposto (motivo) |
|---|---|---|---|---|---|---|---|---|
| Configurações | `/settings` | Cinco cards: modo de experiência, planos, integração Meta, membros, cancelamento | A | Implementado | Página longa com cinco domínios sem sumário/âncoras; mensagens `?checkout=success/cancel` e `?meta=` aparecem no topo; troca de plano sai para `/pagamento` | Card de experiência repete link "Criar minha primeira campanha" que já está na sidebar; watermark "ATM" na sidebar (nome antigo) | Navegação interna por seções; separação entre Conta, Integração e Cobrança | **Manter, dividido em Configurações / Conta Meta / Saldo e pagamentos.** Motivo: reduzir rolagem e misturar temas |
| Notificações no WhatsApp | `/settings/notificacoes` | Opt-in/opt-out, envio e verificação de código, estados NONE/PENDING/VERIFIED/OPTED_OUT | A | Implementado | Mesma página trata preferência, telefone e código em dois cards lado a lado; avisos de configuração ausente aparecem como erro | Alert "Envio consciente" longo | Resumo do número mascarado e do status em um só lugar | **Fundir em Configurações → seção Notificações.** Motivo: é preferência de conta |

### 3.5 Rotas e estados transversais

| Nome | Rota / origem | O que faz | Público | Estado atual | Problema de clareza | O que sobra | O que falta | Destino proposto (motivo) |
|---|---|---|---|---|---|---|---|---|
| Regularizar | `/regularizar` (redirect do layout quando `PAST_DUE` ou `CANCELED` vencido) | Página fora do shell para regularizar assinatura | A | Implementado | Bloqueio acontece sem aviso prévio na área do cliente; o `RenewalNotice` só aparece nos 7 dias finais | — | Estado "acesso expirado" explicado antes do redirect | **Manter como rota de recuperação** |
| Erro de seção | `(dashboard)/error.tsx` | `role="alert"`, digest, "Tentar novamente" e "Voltar à visão geral" | A | Implementado | Texto genérico "Esta seção não carregou" | — | Ação contextual (recarregar só a query) | **Manter** |
| Carregando | `(dashboard)/loading.tsx` | Skeletons com `role="status"` e `aria-busy` | A | Implementado | Formato genérico não representa analytics/tabelas | — | Skeletons por rota | **Manter e especializar** |
| Seção não encontrada | `(dashboard)/not-found.tsx` | EmptyState com CTA para visão geral | A | Implementado | — | — | — | **Manter** |
| Aviso de renovação | `RenewalNotice` | Toast condicional (plano anual ou mensal sem auto renovação, ≤7 dias) | A | Implementado | Falha silenciosa de API (`catch` vazio) é intencional, mas sem `role` | — | `role="status"` no toast | **Manter com ajuste de acessibilidade** |
| Onboarding | `/boas-vindas`, `/boas-vindas?nova=1` | Organização, plano e perfil (6 campos obrigatórios) | I | Implementado (fora do shell) | Segundo caminho de troca de modo convive com `experience-panel` | — | Um único ponto de troca | **Manter; ligar ao novo ajuste de experiência** |
| Pagamento | `/pagamento?plano=` | Checkout de troca de plano (Stripe/PagarMe/MercadoPago/Asaas) | A | Implementado (fora do shell) | Saída abrupta do painel | — | Retorno previsível com `?checkout=success` | **Manter** |
| Chat alias público | `/chat` | `permanentRedirect("/")` | A | Alias | É destino de botão dentro do painel (bug) | Arquivo de 9 linhas | — | **Manter alias, corrigir destino do insight** |

---

## 4. Inventário de ações e fluxos

| Ação | Origem | Destino / API | Estado observado | Problema |
|---|---|---|---|---|
| Trocar modo iniciante/profissional | `experience-panel.tsx` | `PATCH /api/onboarding/profile` → `router.refresh()` | Implementado; `response.text()` com parse defensivo | Relato de `response.json()` diverge do código atual (§6.3) |
| Completar perfil | Alert em `/dashboard` | `/boas-vindas` | Implementado | Dois fluxos de perfil |
| Conectar Meta | `settings/page.tsx`, `meta-connection.tsx` | `/api/integrations/meta/oauth/start` → callback `?meta=connected` | Implementado | `statusMessages` mapeia 4 resultados |
| Sincronizar 30 dias | `meta-connection.tsx` | `POST /api/integrations/meta/sync` (`days: 30`) | Implementado | Painel segue em demo depois de sincronizar |
| Desconectar Meta | `meta-connection.tsx` | `POST /api/integrations/meta/disconnect` → `window.location.reload()` | Implementado | Recarga completa em vez de `router.refresh()` |
| Analisar e salvar insights | `insights-panel.tsx` | `POST /api/ai/analyze` → `router.refresh()` | Implementado | `response.json()` sem guarda |
| Abrir conversa a partir de insight | `insights-panel.tsx:257` | `/chat?insightId=` | **Quebrado** | Alias público redireciona para `/` (§6.4) |
| Gerar proposta de otimização | `insights-panel.tsx`, `proposals-panel.tsx` | `POST /api/optimizations/generate` | Implementado | Dois pontos de entrada para a mesma ação |
| Decidir proposta | `proposals-panel.tsx` | `POST /api/optimizations/:id/decide` | Implementado com `canApprove` | — |
| Aplicar / desfazer proposta | `proposals-panel.tsx` | `POST .../apply`, `.../rollback` | Implementado; bloqueável por `executionEnabled` | Botão aparece antes da checagem de execução |
| Gerar relatório | `reports-panel.tsx` | `POST /api/reports/generate` → `/api/reports/:id/pdf` | Implementado | Cron exposto no rodapé |
| Montar campanha | `campaign-wizard.tsx` | `sessionStorage` + `POST /api/campaign-plans` → `/campanha/revisar` | Implementado | Sem rascunho antes do fim (§6.1) |
| Corrigir resposta | `campaign-wizard.tsx` resumo | Volta à pergunta com `reviewing=true` | Implementado | — |
| Publicar / ativar campanha | `publish-panel.tsx` | `PATCH /api/campaign-plans/:id` com frase | Implementado | Três frases diferentes para três ações |
| Enviar vídeo | `central-view.tsx` aba upload | `POST /api/creatives/upload` | Implementado | Só existe dentro da Central |
| Gerar/aprovar plano de edição | `video-edit-panel.tsx` | `POST /api/creative-edits`, `PATCH /api/creative-edits/:id` | Implementado | Empty state aponta para a Central |
| Solicitar recarga de créditos | `credits-panel.tsx` | `POST /api/credits` | Implementado | PIX pode estar indisponível; nunca inventa QR |
| Ativar/desativar/verificar WhatsApp | `whatsapp-panel.tsx` | `POST /api/notifications/whatsapp` | Implementado | Envio depende de WhatsApp Business configurado |
| Convidar membro | `members-panel.tsx` | `authClient.organization.inviteMember` | Implementado | Papéis em inglês (`member`, `admin`, `owner`) na UI |
| Cancelar assinatura | `cancel-panel.tsx` | Pesquisa → oferta → `POST /api/billing/cancel` | Implementado | Oferta de retenção existe no código: **validar com o CEO se permanece**; prazo "30 dias" e desconto "15%" são copy atual, não proposta deste documento |
| Trocar plano | `plans-panel.tsx` | `/pagamento?plano=` | Implementado | Preços vêm de `src/lib/plans/catalog.ts`; não são citados nesta auditoria |
| Busca global | topbar | Filtra `navGroups` localmente | Implementado | Não busca campanhas, insights nem clientes |
| Menu Produtos | topbar | Links para os 15 itens da sidebar | Implementado | Duplicação e sobrecarga |
| Nova organização | topbar | `/boas-vindas?nova=1` | Implementado | — |

---

## 5. Estados observados no código

| Componente / tela | Carregando | Vazio | Erro | Sucesso / aviso |
|---|---|---|---|---|
| `(dashboard)/loading.tsx` | Skeletons, `role="status"`, `aria-busy` | — | — | — |
| `(dashboard)/error.tsx` | — | — | `role="alert"` + digest + retry | — |
| `(dashboard)/not-found.tsx` | — | EmptyState + CTA | — | — |
| `/dashboard` | `Suspense` com Skeleton | `ProfileAlert` some quando perfil existe | — | BeginnerShortcut condicional |
| `/central` | Skeleton h-12 + h-96 | Conversa começa com mensagem da IA | `Alert variant="destructive"` compartilhado | `result` e `uploadUrl` |
| `/analytics` | Skeleton h-10 + h-80 | Não há: série sempre gerada | Não há: não busca API | Badge DEMONSTRAÇÃO |
| Wizard `/campanha/nova` | Não há | Não há | `Alert` com `role="alert"` e `aria-invalid` | `role="progressbar"`, view `summary`; view `saved` inalcançável |
| `/campanha/revisar` | Skeleton h-96 | EmptyState "montagem ainda não foi guardada" | `catch` no parse → `null` | Alert "Antes de publicar" |
| `/campanha/publicar` | Skeletons | EmptyState "Nenhum plano salvo" | `error`, `detailError`, `blocked` (três estados) | Alert `role="status"` |
| `/campanha/editar-video` | Skeleton | EmptyState "Nenhum vídeo encontrado" + link para `/central` | `listError` com link | Alert de sucesso |
| `/ai` | Skeleton | EmptyState "Nenhum insight salvo" | `Alert role="status"` com erro | Alert de modo (llm/rules) |
| `/ai/ajustes` | 2 Skeletons | EmptyState + CTA para Otimizações | Alert destrutivo / aviso "sem proposta" | Prévia desbloqueada por `CONFIRMO` |
| `/chat/assistente` | Skeletons | 6 sugestões fixas | Alert + indicador "Analisando métricas..." | Bolhas, `role="status"`, feedback |
| `/optimizations` | Skeletons | EmptyState + "Gerar propostas" | `message` via Alert | `aria-busy` no container |
| `/reports` | Skeleton h-32 + h-64 | EmptyState + gerar primeiro | `message` via Alert | Timeline de 3 passos + PDF |
| `/settings` | 4 Skeletons | EmptyState de conta Meta não conectada | `statusMessage` por `?meta=` | `?checkout=success/cancel` |
| `/settings/notificacoes` | 2 Skeletons | Texto "Ainda não há preferência" | `error` + `setupWarning` (config WhatsApp) | Alert de sucesso por ação |
| `/campanha/creditos` | 2 Skeletons | EmptyState "Nenhuma movimentação" | `error` + `pixUnavailable` | Alert de solicitação registrada |
| `RenewalNotice` | Não há | Não aparece | `catch` silencioso | Toast condicional |
| Busca ⌘K | Não há | `li role="status"` "Nenhuma página corresponde" | Não há | `aria-activedescendant` |

---

## 6. Achados detalhados

### 6.1 Wizard não salva progresso ao sair no meio

**Evidência:** `campaign-wizard.tsx:111-114` (`step`, `view`, `answers` em `useState`); `215-253` (`sessionStorage.setItem` apenas dentro de `savePlan()`); `610-634` (bloco `view === "saved"` sem nenhum `setView("saved")` no arquivo).

**Comportamento hoje:** sair no passo 4, voltar, e o wizard reinicia no passo 1 com `answers` vazias. O plano salvo só aparece em `/campanha/revisar` depois de clicar "Montar campanha" no resumo final. Se o usuário fechar a aba nesse ponto, `sessionStorage` guarda o plano, mas a retomada não é oferecida em lugar nenhum.

**Impacto:** perda de trabalho e quebra da promessa "Resumo guardado para você continuar depois".

**Correção necessária:** rascunho automático por mudança de resposta (chave estável por organização), restauração ao montar o componente, ação "Salvar e sair" explícita e remoção ou tornar alcançável a view `"saved"`.

### 6.2 `/central` se sobrepõe com Criação

**Evidência:** `central-view.tsx:17-22` (4 abas) × rotas dedicadas em `src/app/(dashboard)/campanha/**`; `dashboard/page.tsx:49` (CTA para `/central`); `video-edit-panel.tsx:168-174, 187-194` (dois links para `/central`); `campaign-wizard.tsx:527-532` (Voltar → `/central`).

**Não é só duplicação visual:** as abas usam `callApi()` com `fetch` direto e `response.json()`, enquanto as páginas dedicadas usam `requestJson()` de `client-api.ts`. Duas camadas de erro, dois padrões de loading e dois conjuntos de texto de aviso.

**Destino de cada aba:** ver §3.1 e a matriz em §7. Nenhuma função fica sem destino.

### 6.3 Itens de Inteligência duplicados com Criação e entre si

| Par | Evidência | Sobreposição |
|---|---|---|
| `/ai/ajustes` × `/optimizations` | `adjustment-panel.tsx:109` busca `/api/optimizations`; `106-120` mapeia as mesmas propostas | Prévia e decisão da mesma entidade em telas diferentes, com duas frases de confirmação |
| `/chat/assistente` × aba "Criar com IA" da Central | `chat-panel.tsx` (ChatConversation/ChatMessage persistentes) × `central-view.tsx:59-82` (`turns` local em `useState`) | Dois chats com propósito parecido; o da Central some ao trocar de aba |
| `/ai` × `/optimizations` | `insights-panel.tsx:107-125` gera proposta; `proposals-panel.tsx` decide | Correto como cadeia, mas apresentado como seis itens de menu separados |
| `/reports` no grupo Inteligência | `sidebar-nav.tsx:55` | Classificação incorreta |
| "Ajustes com IA" × "Otimizações" | ambos no mesmo grupo | Nomes sugerem ações diferentes; são prévia e decisão da mesma coisa |

### 6.4 Bug do print — troca de modo (`experience-panel.tsx`)

**Relato do usuário:** a troca de modo em `src/components/settings/experience-panel.tsx` usa `response.json()` sem tratar resposta vazia e gera `Unexpected end of JSON input`.

**Estado observado no código (11/12/2026):** `experience-panel.tsx:28-34` faz:

```ts
const text = await response.text();
let payload: { error?: string } = {};
try {
  payload = text ? (JSON.parse(text) as { error?: string }) : {};
} catch {
  payload = {};
}
```

Ou seja, **o caso de corpo vazio já está tratado** na árvore atual. O endpoint `PATCH /api/onboarding/profile` (`route.ts:56`) sempre devolve `NextResponse.json({ trafficProfile })`, então o corpo vazio não é esperado no caminho feliz. O relato pode corresponder a uma versão anterior ou a uma resposta de erro de infraestrutura (proxy/gateway) sem corpo.

**Classificação:** *relato com mitigação já presente — verificar não regressão*.

**Ação recomendada:** usar o helper `requestJson()` de `components/lib/client-api.ts:208` (`response.json().catch(() => null)`) neste e nos demais call sites listados abaixo, para uma única política de erro.

### 6.5 Call sites de `response.json()` sem guarda

| Arquivo:linha | Contexto |
|---|---|
| `central-view.tsx:49, 74, 93` | `callApi`, `send`, `upload` |
| `insights-panel.tsx:94, 116` | `analyze`, `generateProposal` |
| `proposals-panel.tsx:66, 79, 99` | `refresh`, `call`, `generate` |
| `reports-panel.tsx:31, 44` | `refresh`, `generate` |
| `cancel-panel.tsx:38` | `confirmCancel` |
| `meta-connection.tsx:53, 77` | `disconnect`, `sync` |
| `creative-script.tsx:33` | `generate` |
| `renewal-notice.tsx:25` | `load` (tem `catch` externo, mas o parse entra no catch silencioso) |

Todos podem exibir o mesmo `Unexpected end of JSON input` se o servidor/devolver de infraestrutura responder 2xx/erro sem corpo.

### 6.6 Link quebrado: insight → conversa

`insights-panel.tsx:257` usa `router.push(\`/chat?insightId=${insight.id}\`)`. A rota `/chat` é alias público (`src/app/chat/page.tsx:7-8`) com `permanentRedirect("/")`. A conversa canônica é `/chat/assistente?insightId=` (`(dashboard)/chat/assistente/page.tsx:49-54`), que suporta `insightId` e monta `ChatInsight`. **Correção:** trocar o destino para `/chat/assistente?insightId=...` ou, no novo mapa, para a rota unificada de IA copiloto com o parâmetro.

### 6.7 Cobertura parcial de `prefers-reduced-motion`

`globals.css` possui blocos em `521-539`, `686-696`, `771-779`, `781-802`, `875-898`. Não aparecem nesses blocos: `.atm-animate-in` (404), `.atm-stagger > *` (408), `.atm-shimmer::after` (418-424) e `.atm-progress` (427-429). Skeleton com shimmer e listas com stagger continuam animando para usuários que pediram redução.

### 6.8 Sobrecarga do menu "Produtos" e nomenclatura

- 15 links em popover de 340px (`dashboard-shell.tsx:333-356`) — acima do limite de 7±2 por agrupamento.
- Rota `/analytics`, item "Analytics", título "Tráfego pago".
- Rota `/chat/assistente`, item "Assistente de IA", título "Conversas".
- Watermark "ATM" (`dashboard-shell.tsx:253`) usa o nome antigo do produto.
- Papéis de membro exibidos em inglês (`members-panel.tsx:92-95`) enquanto o resto da UI é pt-BR.
- Texto de cron com `Bearer $CRON_SECRET` visível para todos os usuários (`reports-panel.tsx:179-181`).

---

## 7. Matriz de destino (nenhuma função sem destino)

| Função atual | Destino | Ação |
|---|---|---|
| Visão geral (I e P) | Início | Manter, unificar variantes |
| Central — conversa | Criar com IA + IA copiloto | Fundir |
| Central — referências | Criativos/Vídeos · aba Pesquisa | Fundir |
| Central — roteiros | Criativos/Vídeos · aba Roteiros | Fundir |
| Central — upload | Criativos/Vídeos · aba Arquivos | Fundir |
| Analytics | Campanhas | Fundir |
| `/campaigns` | Alias para Campanhas | Manter redirect |
| Wizard 6 perguntas | Criar com IA | Manter + corrigir rascunho |
| Revisão | Criar com IA · etapa final | Fundir |
| Pesquisa de criativos | Criativos/Vídeos · aba Pesquisa | Fundir |
| Roteiro de criativo | Criativos/Vídeos · aba Roteiros | Fundir |
| Editar vídeo | Criativos/Vídeos · aba Planos de edição | Fundir |
| Publicar com frase | Campanhas · etapa final | Manter |
| Créditos / recarga | Saldo/pagamentos | Mover |
| Insights da IA | IA copiloto · aba Insights | Fundir |
| Ajustes com IA | IA copiloto · aba Otimizações (prévia) | Fundir e remover rota |
| Assistente/Conversas | IA copiloto · aba Conversa | Fundir |
| Otimizações | IA copiloto · aba Otimizações | Fundir |
| Relatórios | IA copiloto · aba Relatórios (saídas) | Mover |
| Configurações — experiência | Configurações | Manter |
| Configurações — planos | Saldo/pagamentos | Mover |
| Configurações — Meta | Conta Meta | Mover |
| Configurações — membros | Configurações | Manter |
| Configurações — cancelamento | Saldo/pagamentos | Mover |
| Notificações WhatsApp | Configurações · seção Notificações | Fundir |
| RenewalNotice | Topbar/shell | Manter |
| Onboarding, pagamento, regularizar | Fora do shell | Manter |
| `/chat` alias | Fora do shell | Manter alias; corrigir link interno |

---

## 8. Checklist de inventário (Regra Zero)

- [x] Todas as rotas sob `src/app/(dashboard)/**` listadas
- [x] Navegação da sidebar e da topbar inventariadas com destinos
- [x] Componentes de dashboard, campanha, IA, otimizações, relatórios, configurações, créditos, notificações e criativos lidos
- [x] Cada tela/fluxo/ação com nome, rota, função, público, estado, problema, excesso, falta e destino
- [x] Nenhuma função removida sem destino registrado (§7)
- [x] Estados de vazio, erro e carregamento observados no código e tabelados
- [x] Bug do print registrado com a divergência entre relato e código atual
- [x] Problema do wizard registrado com evidência de linha
- [x] Sobreposição `/central` × Criação registrada com destino por aba
- [x] Duplicação de Inteligência registrada com pares e evidência
- [x] Achados adicionais com evidência de arquivo e linha
- [ ] Validação com CEO: oferta de retenção e prazos existentes no cancelamento permanecem?
- [ ] Validação com CEO: a direção visual proposta em `PROPOSTA-REDESIGN.md` substitui a identidade atual?
