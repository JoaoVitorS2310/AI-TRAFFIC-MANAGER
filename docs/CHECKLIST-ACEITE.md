# Checklist de aceite — redesign da área do cliente

Resultados reais da rodada de 11/12/2026. `ok` = verificado nesta rodada; `parcial` = depende de credencial/ambiente externo; `pendente` = não entregue nesta rodada.

## Regra Zero — inventário

- [x] Inventário de 19 telas, shell, 15 links e 27 fluxos em `docs/AUDITORIA-AREA-CLIENTE.md`.
- [x] Toda função antiga tem destino registrado: manter, fundir ou remover com motivo.
- [x] Central de Campanhas fundida no fluxo de Criação (`/central` → `/campanha/nova`); abas redistribuídas para `/campaigns`, `/campanha/pesquisa`, `/campanha/criativo`, `/chat/assistente`.
- [x] Inteligência desduplicada: `/ai` (copiloto) e `/ai/ajustes` (ajustes), com insights, otimizações e relatórios acessíveis por links internos.
- [x] Links antigos preservados por aliases 308: `/criar`, `/criativos`, `/saldo`, `/conta/meta`, `/configuracoes`, `/campanhas`.
- [x] Bug do insight corrigido: `/chat?insightId=` → `/chat/assistente?insightId=`.
- [x] Bug do print corrigido: troca de modo usa leitura de texto + `JSON.parse` protegido; outros call sites críticos também foram defendidos.
- [x] Progresso do wizard sobrevive a saída no meio (`sessionStorage` a cada resposta, retomada no passo exato).

## Direção criativa e design system

- [x] 3 direções documentadas com prós/contras e recomendação justificada.
- [x] Direção A adotada com ressalva do CEO: dark-first premium **com identidade aquática Shark Flow** (gelo/ciano), violeta reservado à IA.
- [x] Tokens em `globals.css`: fundo `#0B0F0D`, superfícies `#121816/#18201D/#1E2824`, texto `#ECF1EE/#9AA6A0`, acento `#7FE3F2`, IA `#8B7CFF`, risco `#FF6B5E`, atenção `#FFC24B`.
- [x] Contraste AA calculado na proposta; texto nunca claro sobre violeta/coral/âmbar.
- [x] Escala 4px, raios 8/12/16/24, borda translúcida única, sem sombra pesada.
- [x] Tipografia: Inter self-hosted, `tabular-nums` em métricas; display via peso/ tracking da própria Inter (sem dependência nova).
- [x] Biblioteca premium: superfície, métrica animada, badge de IA, próxima ação, step indicator, ilustração de vazio, check de sucesso.

## Navegação e shell

- [x] Sidebar enxuta com 8 destinos em 3 agrupamentos, item ativo com barra de 3px e `aria-current`.
- [x] Topbar 64px com status Meta sem inventar, saldo real (`/api/credits`), notificações, busca ⌘K, avatar e organização.
- [x] Sidebar 264px → 72px no desktop; drawer mobile preservado com `inert`.
- [x] Watermark "ATM" removido.
- [x] Dark-first real: sem escolha salva, o app abre escuro; tema claro continua disponível.

## Motion

- [x] Tokens `--motion-micro/screen/data` e `--ease-premium`.
- [x] Transição direcional no wizard (slide + fade, 300ms).
- [x] Números de KPI com count-up (valor correto em reais, não centavos).
- [x] Gráfico desenha linha ao entrar na viewport; skeleton com shimmer; check animado; stagger curto; hover/press sutis.
- [x] `prefers-reduced-motion` desliga entrada, shimmer, check e transições.
- [x] Nenhuma animação em loop em dados críticos; nenhuma animação durante digitação.

## Qualidade

- [x] `npm run typecheck` limpo.
- [x] `npm run lint`: 0 erros; 1 aviso pré-existente e intencional em `teal-treasury-landing.tsx`.
- [x] `npm test`: 170 testes passando, 4 E2E pulados sem `E2E_BASE_URL`.
- [x] `npm run build` OK.
- [x] Smoke HTTP: landing 200; aliases 200/308; rotas protegidas `/dashboard` e `/central` → 307 para login; APIs → 401 sem sessão.
- [x] Migration aplicada nos bancos de dev e teste.
- [ ] Lighthouse/axe instrumentado — indisponível nesta sessão (motor de browser incompatível).
- [ ] Validação real de Meta/PIX/WhatsApp — depende de credenciais do usuário.

## Honestidade e segurança

- [x] Nenhuma métrica, preço, prazo ou garantia inventada.
- [x] Dados de demonstração continuam rotulados.
- [x] Token nunca exibido; webhook Meta com HMAC-SHA256; CSRF com Origin/Referer.
- [x] Publicação pausada por padrão; ativação exige confirmação; trava otimista evita dupla campanha.
- [x] WhatsApp com opt-in, verificação e permissão `WHATSAPP_MANAGE`.
- [x] Portabilidade e retenção incluem as novas tabelas.
