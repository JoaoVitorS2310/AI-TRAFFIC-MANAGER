# Design do painel do cliente — "Cobre & Marfim"

Direção aprovada pelo CEO para reconstruir a área do cliente. Substitui o visual azul-aquático genérico.
Base: skills `frontend-design`, `color-expert`, `claudedesignskills` + referências (Motion, React Bits, 21st.dev, Cult UI, Spell, Uiverse, Refero, Layers, Motion Sites, Unlumen, Rebrand Gallery, Design Spells).

## 1. Conceito

Clínica de saúde/estética não é dashboard de banco. O painel deve parecer **uma mesa de trabalho bem iluminada**: fundo grafite quente, papel marfim, um único metal quente (cobre) marcando o que é ação. Sem azul de SaaS, sem roxo decorativo, sem gradiente de fundo.

Regra 60/30/10: 60% canvas grafite, 30% superfícies, 10% cobre.

## 2. Tokens (já aplicados em `globals.css`)

| Papel | Dark (padrão) | Light |
|---|---|---|
| fundo | `#14110E` | `#FAF5EB` |
| superfície | `#1B1712` | `#FFFFFF` |
| superfície 2 | `#211C16` | `#F3E9DA` |
| texto | `#F4EEE3` (16,3:1) | `#241C14` (15,5:1) |
| texto secundário | `#BEB2A0` (9,0:1) | `#5F5448` (6,8:1) |
| ação (cobre) | `#E4A373` | `#A3572A` |
| sucesso (jade) | `#79D6AA` | `#0F6B4F` |
| alerta (âmbar) | `#EAC069` | `#8A5A00` |
| perigo (coral) | `#F0786A` | `#B3342A` |
| IA (íris) | `#B9A7FF` / texto `#C9BCFF` | `#5B3FC4` |

Proibido hex novo em componente. Só `bg-background`, `text-muted-foreground`, `border-border`, `text-primary`, `--ai-*`, etc. Derivações com `color-mix(in oklch, ...)`.

## 3. Tipografia e leitura (público 45+)

- Inter. Base do documento em **17px** (`html { font-size: 106.25% }`).
- Texto de interface nunca abaixo de **14,875px** (`0.875rem`, token `--font-size-xs`); corpo de texto 16–17px. Campos de formulário a 17px (evita zoom no iPhone).
- Peso mínimo 400. Nunca 300.
- Linha de texto ≤ 68 caracteres (`max-w-prose`).
- Números: `tabular-nums`, tracking `-0.02em`, peso 600.
- Sem ALL CAPS. Sem pontuar rótulos com `·` ou `—`.
- Título de página: 28–32px, peso 600, sem eyebrow.

## 4. Espaço e forma

- Largura útil 1240px; gutter 24px mobile, 32px desktop.
- Escala de espaço 8/12/16/24/32/48/64.
- Raio: 12px controles, 16px painéis, 999px pílulas. **Uma** família de raio por tela.
- Profundidade por camada + fio interno de 1px (`inset 0 1px 0 rgb(244 238 227 / .05)`), não por sombra difusa.
- Alvos de toque ≥ 44px; navegação ≥ 48px.

## 5. Movimento

Biblioteca: `framer-motion` (já instalada). Sem dependência nova. `useReducedMotion` obrigatório.

| Momento | Especificação |
|---|---|
| Entrada da página | opacidade 0→1, y 12→0, 280ms, `cubic-bezier(.22,1,.36,1)`, **uma vez** |
| Blocos do resumo | stagger 60ms, no máximo 3 blocos |
| Números | `@number-flow/react`, 600ms, só na montagem |
| Item ativo do menu | `layoutId` compartilhado, spring `stiffness 380 / damping 34` |
| Hover | 120ms de cor/borda; nada de scale em texto |
| Press | `scale .985`, 90ms |
| Drawer / paleta de busca | mola, 220ms |
| Reduced motion | tudo vira opacidade imediata, sem deslocamento |

Proibido: parallax, loop infinito, autoplay de carrossel, animar número em toda re-renderização, animação que atrase a leitura de um dado.

## 6. Estrutura do Resumo (tela principal do cliente)

1. **Faixa de abertura** (sem cartão): saudação pelo primeiro nome, uma frase de estado real, abaixo "Atualizado às HH:MM" e o CTA primário. O CTA segue o próximo passo verdadeiro: sem Meta conectada é **"Conectar conta Meta"**; com Meta conectada é "Criar campanha".
2. **Seu resultado**: um único painel com 3 métricas separadas por fio vertical, não três cartões. Cada uma: rótulo, número grande, variação (só se existir dado real), e uma linha de origem. Sem dado → `—` + "Aguardando dados da conta Meta" + link para conectar.
3. **O que merece sua atenção**: no máximo 3 linhas acionáveis (perfil incompleto, Meta sem conexão, plano vencendo, propostas pendentes). Cada linha: ícone, título em linguagem simples, uma frase de porquê, um link de ação. Vazio → estado calmo de confirmação.
4. **Leitura da IA**: um insight em destaque com fio esquerdo íris, evidências em chips e link "Ver todos os insights". Sem insight → explicação honesta de que a IA precisa de dados.
5. **Rodapé de origem**: fonte dos dados (Meta API ou demonstração) em 13px, muted.

Barra lateral direita (desktop ≥1280): "Próximo passo" e "Sua conta" (Meta, plano). Empilha no mobile.

## 7. Navegação (correção de bug)

O cliente não pode clicar em "Plano" e cair numa página com outra cara.

- Todo item do menu aponta para uma página **real** dentro do mesmo shell.
- `/saldo` passa a ser página de plano (não redireciona para `/campanha/creditos`).
- `/conta/meta` passa a ser página de conexões (não redireciona para `/settings`).
- Remover item duplicado `/ai/ajustes` ("Ajustes" e "Regras").
- Remover o ciclo de 3 temas; só Escuro e Claro, com controle explícito.
- Remover `ViewTransition` de rota: a troca de página usa a entrada de 280ms. Nada de crossfade de página inteira.

### 7.1 Menu final (executado)

Três grupos, 11 itens, cabe em uma tela de notebook sem rolagem:

| Grupo | Itens |
|---|---|
| Visão geral | Resumo · Relatórios · Meu público |
| Inteligência | Insights · Assistente · Instagram · Ajustes com IA |
| Marketing e automação | Campanhas · Criativos · Aprovações · Comentários |

- Conexões, Plano e saldo, Configurações e Notificações moram no menu do avatar e continuam na busca (⌘K).
- Rótulo do menu = título da página. Exceção documentada: "Resumo" abre com a saudação "Bom dia, {nome}".
- "Criativos" aponta direto para `/campanha/criativo` (sem redirect); a rota antiga `/criativos` continua como alias 308.
- "Aprovações" é o nome da tela `/optimizations` (antes "Otimizações", que não batia com o menu).
- Título de cartão (`CardTitle`) é `h2`: a ordem de cabeçalhos nunca pula de `h1` para `h3`.
- Estado vazio usa uma superfície centrada de no máximo 672px — não um painel gigante de largura total.

### 7.2 Plano e saldo sem sair da tela (executado)

O cliente pediu que "Ver planos disponíveis" abrisse os planos ali mesmo, sem trocar de página.

- O botão vira um gatilho com `aria-expanded`/`aria-controls`. O painel entra logo abaixo com altura 0 → auto + opacidade, 360ms (`cubic-bezier(.22,1,.36,1)`), cartões com stagger de 50ms. `useReducedMotion` troca tudo por opacidade de 1 frame.
- `Esc` fecha e devolve o foco ao botão; o `X` faz o mesmo. Ao abrir, a página rola só o necessário para o fim dos planos aparecer (nunca em cima do topo fixo de 64px).
- Dentro do painel: alternância Mensal/Anual (dados do catálogo, sem desconto inventado), preço do plano, o que cada um libera em frases curtas e o botão de escolha. O plano atual fica marcado com fio cobre e "Seu plano"; sem assinatura, nenhum plano é marcado.
- Escolher um plano leva a `/pagamento?plano=…&ciclo=…` porque o cartão é tokenizado lá. É a única saída da tela, e o texto avisa: "Nada é cobrado antes dessa confirmação".
- A seção **Formas de pagamento** saiu de `/saldo` (o dado de cartão vive no pagamento/provedor). **Créditos de anúncio** passou a explicar que é o valor que roda anúncios no Facebook e Instagram, com o mesmo tom honesto: o saldo só entra com pagamento confirmado.
- `/settings` ficou com modo de uso, membros e cancelamento. **Planos e assinatura** moraram para `/saldo`; **Integração com Meta Ads** mora em `/conta/meta`. O callback OAuth da Meta agora volta para `/conta/meta?meta=…`, e os atalhos de campanha/ajuda apontam para lá. `/pagamento` sem plano válido redireciona para `/saldo`.
- `/pagamento` usa a mesma casca (`AppShell`) do painel: o checkout não pode parecer outro produto no meio do fluxo. `blockExpired={false}` mantém a tela aberta para quem está com assinatura vencida. O cartão de demonstração ficou em cobre, com a marca "Shark Flow" em vez do nome da biblioteca.
- O título da página (`h1`) recebe foco para leitores de tela, mas sem anel visível: `tabindex="-1"` não entra na tabulação, e o anel em navegação por clique parecia defeito.

## 8. Critério de aceite (nota ≥ 7)

1. Nenhum número inventado; toda ausência tem estado vazio honesto.
2. Contraste AA em todo texto; AAA no corpo.
3. Nenhum clique do menu leva a tela com linguagem visual diferente.
4. Teclado: foco visível, ordem lógica, `h1` focado na troca de rota.
5. Celular 390px sem overflow horizontal.
6. Uma única animação de entrada; reduced motion respeitado.
7. Linguagem sem jargão: "saldo", "campanhas", "conexões".
