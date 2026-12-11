# Proposta de redesign — Shark Flow (área do cliente)

> **Relacionamento com a auditoria:** este documento é a continuação de `docs/AUDITORIA-AREA-CLIENTE.md`. O inventário (Regra Zero) está lá; aqui estão as decisões de resultado. Nenhuma função é descartada sem destino — a matriz de destino está na auditoria, §7.
>
> **Aviso de marca (importante):** a identidade **atual, conforme o código**, é Shark Flow com tubarão estilizado (`SharkMark`, `currentColor`), tagline *"Tráfego com correnteza clara"*, Inter self-hosted e paleta aquática clara (`#eaf5ff` / `#0b63d6` / `#0089a8`) com tema escuro alternativo (`#041424` / `#38bdf8` / `#22d3ee`). A **Direção A recomendada abaixo é uma proposta de nova identidade visual** — ela troca a paleta aquática por dark-first com lima/violeta/coral/âmbar. Mantém o `SharkMark` e a tagline; **não** inventa novo logo, novo nome, preço, prazo, garantia ou resultado. Depende de aprovação do CEO antes de virar padrão.

---

## 1. Três direções criativas

### Direção A — "Correnteza profunda" (dark-first premium) — **recomendada**

| Item | Especificação |
|---|---|
| **Mood** | Aquário noturno, instrumento de precisão, calma operacional. Dados densos com muito respiro. Não é neon, não é gamer, não é gradiente roxo de template. |
| **Referências estéticas** | Ferramentas premium de produto em tema escuro (Linear, Raycast, Vercel), painéis de instrumentação, aquários e luz baixa de sala de controle. Referência de *comportamento*, não de cópia de layout. |
| **Fundo e superfícies** | `--color-bg: #0B0F0D`; `--color-surface-1: #121816`; `--color-surface-2: #18201D`; `--color-surface-3: #1E2824` |
| **Texto** | `--color-text: #ECF1EE`; `--color-text-muted: #9AA6A0` |
| **Acentos** | Lima `--color-accent: #B6F04A` (ação principal e "próximo passo"); violeta `--color-ai: #8B7CFF` (tudo que é IA); coral `--color-danger: #FF6B5E` (risco/erro); âmbar `--color-warning: #FFC24B` (atenção e rótulo DEMONSTRAÇÃO) |
| **Elevação** | Borda de 1px + `inset 0 1px 0 rgb(236 241 238 / 0.06)`; sem sombra pesada. Profundidade por superfície, não por blur. |
| **Prós** | Diferenciação clara do SaaS azul; sessões longas de monitoramento ficam menos cansativas; o lima cria um "próximo passo" inequívoco; o violeta separa IA de métrica sem precisar de texto explicativo; três acentos semânticos cobrem risco e atenção. |
| **Contras** | É mudança de identidade — exige aprovação e reescrita dos tokens; exige disciplina de contraste (texto claro **nunca** sobre violeta/coral/âmbar); o tema claro continua obrigatório para ambientes iluminados. |
| **Quando escolher** | Quando o produto for usado diariamente por horas, com tabelas e gráficos, e a IA for o diferencial competitivo. É o caso descrito em `PRODUCT.md`. |

### Direção B — "Água clara, refinada" (continuidade da marca atual)

| Item | Especificação |
|---|---|
| **Mood** | Luz, gelo e leitura clínica. Superfícies brancas, ciano discreto, ocean profundo reservado para cabeçalhos. |
| **Referências estéticas** | Documentação de produtos de saúde, ferramentas de analytics claras, Stripe Docs em tema claro. |
| **Paleta** | Fundo `#F4F8FC`, superfície `#FFFFFF`, texto `#0A2440`, primário `#0B63D6`, acento `#0089A8`, manter tokens `atm-*` atuais com leve ajuste de `--muted-foreground` |
| **Prós** | Zero migração de identidade; respeita literalmente o que já existe; ótima legibilidade em salas claras e em impressão/PDF. |
| **Contras** | Continua lendo como SaaS genérico; o dark mode vira "segunda classe"; não há um acento para IA que não seja o mesmo azul das métricas. |
| **Quando escolher** | Se o CEO priorizar continuidade de marca e o custo de mudança for maior que o ganho de diferenciação. |

### Direção C — "Mesa de trabalho" (editorial claro, acento único)

| Item | Especificação |
|---|---|
| **Mood** | Papel, tinta e caderno de operações. Tipografia grande, pouco croma, hierarquia por peso e espaço. |
| **Referências estéticas** | Jornais financeiros, cadernos de campo, editores de documento. |
| **Paleta** | Fundo `#F4F1EA`, superfície `#FFFFFF`, tinta `#14201B`, secundária `#4A5750`, acento lima escuro `#3D6600` para texto e `#B6F04A` para botões |
| **Prós** | Legibilidade máxima; relatórios e PDF parecem parte do mesmo sistema; envelhece bem. |
| **Contras** | Menos "produto de IA"; o modo escuro vira exceção; se mal executado, cai em template de blog. |
| **Quando escolher** | Se a prioridade for leitura e exportação, não monitoramento em tempo real. |

### Recomendação justificada

**Adotar a Direção A como padrão, com o tema claro da Direção B como alternativa explícita (`[data-theme="light"]`).**

Motivos:

1. O produto é de **decisão contínua**: `/dashboard`, `/analytics`, `/optimizations` e `/ia` são lidos todos os dias. Fundo escuro reduz fadiga e faz o dado brilhar sem precisar de mais cor.
2. A tese de `PRODUCT.md` é "a IA explica e o humano decide". O **violeta reservado para IA** e o **lima reservado para próxima ação** tornam essa tese visível sem depender de texto.
3. **Coral = risco, âmbar = atenção/demo** resolve, com cor + ícone + rótulo, o problema atual de três avisos `DEMONSTRAÇÃO` competindo entre si.
4. Contraste verificado: texto normal `#ECF1EE` sobre `#0B0F0D` = **16.89:1**; texto secundário `#9AA6A0` = **7.66:1**; lima sobre fundo = **14.29:1**; violeta = **5.90:1**; coral = **6.91:1**; âmbar = **12.01:1**. Todos acima de 4.5:1 (AA texto normal). Superfície mais clara `#1E2824` com texto secundário = **6.02:1**.
5. **Restrição obrigatória:** nunca usar `#ECF1EE` sobre violeta (**2.86:1**), coral (**2.45:1**) ou âmbar (**1.41:1**). Nesses casos, o texto é `#0B0F0D` (5.90:1 / 6.91:1 / 12.01:1).

---

## 2. Mapa de telas textual novo

### 2.1 Árvore de rotas

```
DashboardShell                         (shell persistente, ver §5.0)
├── Skip link "Pular para o conteúdo principal"
├── Sidebar 264px                       (8 rotas + 2 agrupamentos secundários)
├── Topbar 64px                         (conta Meta · saldo · notificações · busca ⌘K · avatar)
└── <main id="conteudo-principal">      (max 1400px, padding 32px)
    ├── /dashboard        → Início
    ├── /campanhas        → Campanhas            (absorve /analytics e /campaigns)
    ├── /criar            → Criar com IA         (absorve wizard + revisão)
    ├── /criativos        → Criativos/Vídeos     (absorve pesquisa, roteiro, upload, edição)
    ├── /ia               → IA copiloto          (absorve insights, chat, ajustes, otimizações, relatórios)
    ├── /saldo            → Saldo/pagamentos     (absorve créditos, planos, cancelamento)
    ├── /conta/meta       → Conta Meta           (absorve integração OAuth)
    └── /configuracoes    → Configurações        (experiência, membros, notificações)

Fora do shell (mantidos):
    /boas-vindas · /pagamento · /regularizar · /convite/[id] · /ajuda/meta-ads
```

### 2.2 Sidebar

| Agrupamento | Item | Rota | Observação |
|---|---|---|---|
| **Trabalho** | Início | `/dashboard` | L1 do dia: estado da operação |
| Trabalho | Campanhas | `/campanhas` | Tabela + analytics integrados |
| Trabalho | Criar com IA | `/criar` | Wizard com rascunho automático |
| Trabalho | Criativos/Vídeos | `/criativos` | Abas: Arquivos, Pesquisa, Roteiros, Planos de edição |
| **Decisão** | IA copiloto | `/ia` | Abas: Conversa, Insights, Otimizações, Relatórios |
| **Conta** | Saldo/pagamentos | `/saldo` | Saldo, recarga, plano, cancelamento |
| Conta | Conta Meta | `/conta/meta` | Status OAuth, contas, sincronização |
| Conta | Configurações | `/configuracoes` | Experiência, equipe, notificações |

Regras: 8 itens no máximo, um único nível, ícone + rótulo sempre. Item ativo = barra lima de 3px à esquerda + superfície `--color-surface-2` + `aria-current="page"`. Rodapé da sidebar mostra organização ativa e papel; **remover** o watermark "ATM". Colapso desktop para 72px (ícones com `aria-label` + tooltip) e drawer off-canvas no mobile com `inert` quando fechado (já existe).

### 2.3 Topbar

| Zona | Conteúdo | Comportamento |
|---|---|---|
| Esquerda | Breadcrumb "Área de trabalho / {rota atual}" | Opcional em telas com título próprio; não duplicar o H1 |
| Centro | Busca `⌘K` | Largura 320px, placeholder "Buscar páginas, campanhas, insights…". Hoje busca só páginas do menu — manter honesto até existir índice real; nunca mostrar resultado inventado. `⌘/Ctrl+K` e `/`; setas, Home/End, Enter, Esc |
| Direita | Chip **Conta Meta** | Point verde quando conectada, âmbar quando não; abre `/conta/meta`. Mostra só " conectada / não conectada", nunca ID do usuário na topbar |
| Direita | Chip **Saldo** | Valor vem de `/api/credits`; abre `/saldo`; estado de carregamento com skeleton curto |
| Direita | Sino **Notificações** | Badge numérico quando há itens; abre popover com 3 recentes + "Ver todas → `/configuracoes#notificacoes`" |
| Direita | **Avatar** | Iniciais; menu com organização, tema (escuro/claro/sistema) e sair |
| Global | Skip link | Primeiro elemento do DOM, visível no foco |

**Removido:** menu "Produtos" (repetia os 15 itens da sidebar), botão "Nova organização" da topbar (vai para o menu do avatar), e-mail visível (vai para o menu do avatar).

### 2.4 O que acontece com `/central` e com as páginas duplicadas de Inteligência

**`/central` deixa de existir como página.** Não é um "esconderijo" de funcionalidade: cada aba ganha um lar definitivo.

| Aba atual de `/central` | Nova rota | Comportamento da URL antiga |
|---|---|---|
| Criar com IA (conversa local) | `/criar` (wizard com rascunho) + `/ia#conversa` (assistente persistente) | `/central` → **301** para `/criar`, com aviso único: "A Central virou Criar com IA. Seus rascunhos estão aqui." |
| Pesquisar criativos | `/criativos?aba=pesquisa` | Link antigo redireciona com a aba preservada |
| Roteiros de vídeo | `/criativos?aba=roteiros` | Idem |
| Enviar vídeo | `/criativos?aba=arquivos` | Idem |

**Aviso de implementação:** os links internos que hoje apontam para `/central` (`dashboard/page.tsx:49`, `campaign-wizard.tsx:528`, `video-edit-panel.tsx:171,190`) devem ser atualizados no mesmo commit dos redirects, para não criar corrente de redirecionamento.

**Páginas duplicadas de Inteligência — decisão explícita:**

| Rota antiga | Destino | Ação |
|---|---|---|
| `/ai` | `/ia?aba=insights` | Fundir. Manter alias por 301 |
| `/ai/ajustes` | `/ia?aba=otimizacoes` (prévia antes/depois dentro do cartão da proposta) | **Remover rota**. A prévia sem decisão é caminho morto; a trava `CONFIRMO` é substituída pela frase de decisão única de Otimizações |
| `/chat/assistente` | `/ia?aba=conversa` | Fundir. Manter alias por 301; `insightId` continua funcionando e corrige o bug do link |
| `/optimizations` | `/ia?aba=otimizacoes` | Fundir. Manter alias por 301 para deep links `?insightId=` |
| `/reports` | `/ia?aba=relatorios` | Mover para o agrupamento de saídas; manter alias por 301 |
| `/campanha/revisar` | `/criar?etapa=revisao` | Fundir no wizard; manter alias por 301 |
| `/analytics` | `/campanhas?aba=analise` | Fundir; manter alias por 301 |
| `/campaigns` | `/campanhas` | Manter alias |
| `/campanha/creditos` | `/saldo` | Mover; manter alias por 301 |
| `/settings/notificacoes` | `/configuracoes#notificacoes` | Fundir; manter alias por 301 |

**Regra de ouro dos aliases:** nenhum alias vira "página fantasma". Todo alias redireciona para a rota canônica correspondente, preservando `?insightId`, `?aba` e `?plano` quando aplicável.

### 2.5 Fluxo entre páginas

```
Início ──"Ver campanhas"──▶ Campanhas ──"Criar campanha"──▶ Criar com IA
                                  │                              │
                                  │                              ├─ rascunho salvo automaticamente
                                  │                              ├─ "Preciso de um vídeo" ─▶ Criativos/Vídeos
                                  │                              └─ "Montar campanha" ─▶ revisão (mesma rota) ─▶ Publicar (em Campanhas)
                                  │
                                  └─"O que fazer agora"──▶ IA copiloto ──"Gerar proposta"──▶ aba Otimizações
                                                                │
                                                                └─"Conversar"──▶ aba Conversa (contexto do insight preservado)

Topbar: Conta Meta ─▶ /conta/meta · Saldo ─▶ /saldo · Notificações ─▶ /configuracoes#notificacoes
```

---

## 3. Design system

### 3.1 Tokens CSS

```css
:root {
  color-scheme: dark;

  /* Superfícies */
  --color-bg: #0B0F0D;
  --color-surface-1: #121816;
  --color-surface-2: #18201D;
  --color-surface-3: #1E2824;
  --color-surface-hover: #24302B;

  /* Texto */
  --color-text: #ECF1EE;
  --color-text-muted: #9AA6A0;
  --color-text-on-accent: #0B0F0D;

  /* Bordas */
  --color-border-subtle: #26322D;
  --color-border: #33423B;
  --color-border-strong: #4C5E55;

  /* Acentos semânticos */
  --color-accent: #B6F04A;        /* ação principal / próximo passo */
  --color-accent-soft: #1B2A12;
  --color-ai: #8B7CFF;            /* IA */
  --color-ai-soft: #1E1B33;
  --color-danger: #FF6B5E;        /* erro / risco */
  --color-danger-soft: #301917;
  --color-warning: #FFC24B;       /* atenção / DEMONSTRAÇÃO */
  --color-warning-soft: #302610;
  --color-success: #B6F04A;
  --color-success-soft: #1B2A12;

  /* Gráficos */
  --color-chart-1: #B6F04A;
  --color-chart-2: #8B7CFF;
  --color-chart-3: #FFC24B;
  --color-chart-danger: #FF6B5E;

  /* Tipografia */
  --font-body: var(--font-inter), Inter, ui-sans-serif, system-ui, sans-serif;
  --font-display: var(--font-sora), "Sora", var(--font-body);
  --text-xs: 0.75rem;    /* 12px */
  --text-sm: 0.875rem;   /* 14px */
  --text-base: 1rem;     /* 16px */
  --text-lg: 1.125rem;   /* 18px */
  --text-xl: 1.25rem;    /* 20px */
  --text-2xl: 1.5rem;    /* 24px */
  --text-3xl: 2rem;      /* 32px */
  --text-4xl: 2.5rem;    /* 40px */
  --weight-regular: 400;
  --weight-medium: 500;
  --weight-semibold: 600;
  --leading-tight: 1.2;
  --leading-normal: 1.5;
  --leading-relaxed: 1.65;
  --tracking-tight: -0.02em;

  /* Espaçamento — escala 4px */
  --space-1: 4px;   --space-2: 8px;   --space-3: 12px;  --space-4: 16px;
  --space-5: 20px;  --space-6: 24px;  --space-8: 32px;  --space-10: 40px;
  --space-12: 48px; --space-16: 64px;

  /* Raios */
  --radius-xs: 8px;   /* tags, inputs pequenos */
  --radius-sm: 12px;  /* botões, inputs, chips */
  --radius-md: 16px;  /* cards */
  --radius-lg: 24px;  /* painéis grandes, modais */

  /* Movimento (ver §4) */
  --duration-micro-1: 120ms;
  --duration-micro-2: 160ms;
  --duration-micro-3: 200ms;
  --duration-screen: 300ms;
  --duration-screen-slow: 350ms;
  --duration-data: 400ms;
  --duration-data-slow: 500ms;
  --ease-standard: cubic-bezier(0.2, 0.8, 0.2, 1);

  /* Camadas */
  --z-base: 0; --z-sticky: 20; --z-overlay: 40; --z-modal: 50; --z-toast: 60;

  /* Larguras */
  --sidebar-w: 264px;
  --sidebar-w-collapsed: 72px;
  --topbar-h: 64px;
  --content-max: 1400px;
}

[data-theme="light"] {
  color-scheme: light;
  --color-bg: #F4F7F4;
  --color-surface-1: #FFFFFF;
  --color-surface-2: #EAF0EA;
  --color-surface-3: #DFE8E0;
  --color-surface-hover: #D3DFD5;
  --color-text: #121816;
  --color-text-muted: #4A5750;
  --color-text-on-accent: #0B0F0D;
  --color-border-subtle: #D8E2D9;
  --color-border: #BFCFC2;
  --color-border-strong: #94AC99;
  --color-accent: #B6F04A;
  --color-accent-soft: #EAF6D6;
  --color-ai: #5B4BD6;
  --color-ai-soft: #ECE9FF;
  --color-danger: #B02E24;
  --color-danger-soft: #FBE7E4;
  --color-warning: #8A5A00;
  --color-warning-soft: #FBF0D9;
  --color-chart-1: #3D6600;
  --color-chart-2: #5B4BD6;
  --color-chart-3: #8A5A00;
  --color-chart-danger: #B02E24;
}
```

**Herança dos nomes atuais:** os tokens `atm-*` existentes (`--atm-radius-*`, `--space-*`, `--duration-*`, `--z-*`, `--atm-ease-out`) são mantidos como aliases para os novos durante a migração, para não quebrar os componentes já implementados.

```css
--atm-radius-sm: var(--radius-sm);
--atm-radius-md: var(--radius-md);
--atm-ease-out: var(--ease-standard);
--duration-fast: var(--duration-micro-2);
--duration-base: var(--duration-screen);
--duration-slow: var(--duration-data);
```

### 3.2 Tokens JSON (para consumidores fora do CSS)

```json
{
  "color": {
    "bg": "#0B0F0D",
    "surface": { "1": "#121816", "2": "#18201D", "3": "#1E2824", "hover": "#24302B" },
    "text": { "primary": "#ECF1EE", "muted": "#9AA6A0", "onAccent": "#0B0F0D" },
    "border": { "subtle": "#26322D", "default": "#33423B", "strong": "#4C5E55" },
    "accent": { "value": "#B6F04A", "soft": "#1B2A12", "role": "primary-action" },
    "ai": { "value": "#8B7CFF", "soft": "#1E1B33", "role": "ai-only" },
    "danger": { "value": "#FF6B5E", "soft": "#301917", "role": "error-risk" },
    "warning": { "value": "#FFC24B", "soft": "#302610", "role": "attention-demo" },
    "chart": ["#B6F04A", "#8B7CFF", "#FFC24B", "#FF6B5E"]
  },
  "font": {
    "body": "Inter",
    "display": "Sora",
    "weights": [400, 500, 600],
    "sizes": { "xs": 12, "sm": 14, "base": 16, "lg": 18, "xl": 20, "2xl": 24, "3xl": 32, "4xl": 40 }
  },
  "space": { "unit": 4, "steps": [4, 8, 12, 16, 20, 24, 32, 40, 48, 64] },
  "radius": { "xs": 8, "sm": 12, "md": 16, "lg": 24 },
  "motion": {
    "micro": [120, 160, 200],
    "screen": [300, 350],
    "data": [400, 500],
    "ease": "cubic-bezier(0.2, 0.8, 0.2, 1)"
  },
  "layout": { "sidebar": 264, "sidebarCollapsed": 72, "topbar": 64, "contentMax": 1400 }
}
```

### 3.3 Tipografia

| Uso | Família | Tamanho / peso | Altura de linha | Tracking |
|---|---|---|---|---|
| H1 de página | Sora | 32px / 600 | 1.2 | -0.02em |
| H2 de seção | Sora | 24px / 600 | 1.2 | -0.02em |
| H3 de cartão | Inter | 18px / 600 | 1.2 | -0.02em |
| Corpo | Inter | 16px / 400 | 1.5 | 0 |
| Texto secundário | Inter | 14px / 400 | 1.5 | 0 |
| Rótulo / kicker | Inter | 12px / 500 | 1.5 | +0.08em |
| Número (KPI) | Inter `tabular-nums` | 32–40px / 600 | 1.1 | -0.02em |
| Código / endpoint | ui-monospace | 12px / 400 | 1.5 | 0 |

Regras: no máximo 3 pesos por família; nunca usar Sora para parágrafo; números de métrica sempre `font-variant-numeric: tabular-nums`; `text-wrap: balance` em títulos e `pretty` em parágrafos (já presente no CSS).

### 3.4 Contraste AA (valores calculados)

| Par | Razão | Uso permitido |
|---|---|---|
| `#ECF1EE` sobre `#0B0F0D` | 16.89:1 | Texto normal |
| `#9AA6A0` sobre `#0B0F0D` | 7.66:1 | Texto secundário |
| `#ECF1EE` sobre `#1E2824` | 13.28:1 | Texto em superfície 3 |
| `#9AA6A0` sobre `#1E2824` | 6.02:1 | Texto secundário em superfície 3 |
| `#B6F04A` sobre `#0B0F0D` | 14.29:1 | Link/acento |
| `#0B0F0D` sobre `#B6F04A` | 14.29:1 | Botão primário |
| `#8B7CFF` sobre `#0B0F0D` | 5.90:1 | Rótulo de IA |
| `#FF6B5E` sobre `#0B0F0D` | 6.91:1 | Erro |
| `#FFC24B` sobre `#0B0F0D` | 12.01:1 | Atenção |
| `#ECF1EE` sobre `#8B7CFF` | **2.86:1** | **PROIBIDO** — use `#0B0F0D` |
| `#ECF1EE` sobre `#FF6B5E` | **2.45:1** | **PROIBIDO** — use `#0B0F0D` |
| `#ECF1EE` sobre `#FFC24B` | **1.41:1** | **PROIBIDO** — use `#0B0F0D` |
| `#121816` sobre `#F4F7F4` (tema claro) | 16.66:1 | Texto normal |
| `#4A5750` sobre `#FFFFFF` | 7.58:1 | Texto secundário |
| `#3D6600` sobre `#F4F7F4` | 6.28:1 | Acento em texto no tema claro |

### 3.5 Componentes e estados

| Componente | Estados obrigatórios | Tokens principais |
|---|---|---|
| **Botário** (`default`, `outline`, `ghost`, `destructive`, `link`) | default, hover, active/pressed, focus-visible, disabled, loading (`aria-busy`), success | Altura 44px (sm 40, icon 44×44); raio 12; `--color-accent` + `--color-text-on-accent`; transição 160ms |
| **Input / Textarea / Select** | default, focus, filled, error (`aria-invalid`), disabled, readonly | Altura 44; raio 12; borda `--color-border`; erro `--color-danger`; foco ring 2px `--color-accent` + offset 2 |
| **Card** | default, hover (só quando clicável), selected, disabled, loading (skeleton interno) | Raio 16; borda 1px `--color-border-subtle`; fundo `--color-surface-1`; hover muda borda e fundo, **não** sombra |
| **Badge / StatusPill** | neutro, sucesso, atenção, erro, IA | Raio 999px; 12px/500; cor sempre acompanhada de texto e ícone |
| **Tabs** | default, selected, hover, focus, disabled | `role="tablist"`; `aria-selected`; underline lima 2px; setas esquerda/direita navegam |
| **Alert** | info, success, warning, danger | Raio 12; borda esquerda 3px na cor semântica; `role="alert"` para erro, `role="status"` para sucesso |
| **EmptyState** | vazio sem ação, vazio com CTA, vazio com filtro ativo | Ícone em `--color-ai-soft`; título 18/600; descrição 14px `--color-text-muted`; CTA único |
| **Skeleton** | shimmer (respeita reduced-motion → estático) | Fundo `--color-surface-2`, brilho `--color-surface-hover`; `aria-busy` no container |
| **Navegação** | default, hover, active (`aria-current="page"`), focus, collapsed, disabled | Barra lima 3px; fundo `--color-surface-2`; 44px de altura mínima |
| **Modal / Drawer** | closed, opening, open, closing, erro de foco | Backdrop `--color-bg` a 70%; `inert` quando fechado; focus trap; Esc fecha; raio 24 |
| **Toast / RenewalNotice** | entrada, persistente, dismiss, erro silencioso | `role="status"`; canto inferior direito; largura máx. 360px; sem sombra pesada |
| **Tabela** | default, linha hover, ordenada, vazia, erro, carregando | Cabeçalho 12px uppercase; `scope="col"`/`scope="row"`; `overflow-x:auto`; `min-width` por coluna |
| **Gráfico** | carregando, populado, vazio, erro | `role="img"` + `aria-label`; legenda textual abaixo; cores de `--color-chart-*`; já existe padrão no código |

---

## 4. Especificação de motion

### 4.1 Tokens

```css
--duration-micro-1: 120ms;      /* press, toggle, ripple de foco */
--duration-micro-2: 160ms;      /* hover, chevron, chip */
--duration-micro-3: 200ms;      /* accordion, entrada de alerta/toast, crossfade */
--duration-screen: 300ms;       /* troca de rota, entrada de cabeçalho/painel */
--duration-screen-slow: 350ms;  /* drawer lateral, sidebar collapse */
--duration-data: 400ms;         /* desenho de gráfico, contadores */
--duration-data-slow: 500ms;    /* sequência de gráfico com duas séries */
--ease-standard: cubic-bezier(0.2, 0.8, 0.2, 1);
--stagger-step: 50ms;           /* por item, máx. 6 itens */
```

### 4.2 Casos

| # | Caso | Duração | Propriedades | Reduced motion |
|---|---|---|---|---|
| 1 | Foco visível por teclado | 0ms | `outline: 2px solid var(--color-accent)`, offset 2 | Inalterado (não é animação) |
| 2 | Hover de botão, link e card clicável | 160ms | `background-color`, `border-color`, `transform: translateY(-1px)` | Sem `transform`; cor permitida |
| 3 | Press / active | 120ms | `transform: scale(0.985)` | Sem transform |
| 4 | Abertura de modal, drawer e popover | 200ms | `opacity` + `translateY(8px)` ou `translateX(-16px)` | Aparece instantly |
| 5 | Fechamento de overlay | 160ms | `opacity` + mesmo eixo | Instantâneo |
| 6 | Troca de rota (view transition) | 300ms | `opacity` + `translateY(6px)` no `<main>` | Sem movimento, só crossfade |
| 7 | Entrada do cabeçalho da página | 300ms | `opacity` + `translateY(8px)` | `opacity: 1` |
| 8 | Skeleton → conteúdo | 200ms | Crossfade entre skeleton e conteúdo | Troca seca |
| 9 | Traçado de linha em gráfico | 400–500ms | `stroke-dashoffset` | `stroke-dashoffset: 0` |
| 10 | Stagger de cartões e linhas de tabela | 50ms/item, máx. 300ms | `opacity` + `translateY(6px)` | Todos visíveis de uma vez |
| 11 | Barra de progresso do wizard | 200ms | `width` | Largura final imediata |
| 12 | Bolha de chat entrando | 200ms | `opacity` + `translateY(6px)` scale(0.99) | Sem transform |
| 13 | Indicador "pensando" (3 pontos) | 1s loop | `translateY(-4px)` + `opacity` | Parado, texto "Analisando métricas..." permanece |
| 14 | Toast e banner de renovação | 200ms | `opacity` + `translateY(5px)` | Aparece sem movimento |
| 15 | Expansão de accordion / "Entender melhor" | 200ms | `height` (grid-template-rows 0fr→1fr) + chevron rotate | Abertura imediata |
| 16 | Revelação da caixa de confirmação por frase | 200ms | `opacity` + `translateY(5px)` | Imediata |
| 17 | Spinner de ação em botão | 800ms linear | `rotate` | Mantido (indicador de estado, não decoração) + texto "Carregando…" |
| 18 | Barra de progresso de rolagem | contínuo | `scaleX` ligado a `animation-timeline` | `display: none` (já implementado) |

### 4.3 `prefers-reduced-motion`

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }

  /* Regras explícitas para os casos em que "rápido" ainda pisca */
  .atm-shimmer::after,
  .atm-progress,
  .atm-stagger > *,
  .atm-animate-in,
  .atm-typing-dot,
  .dash-chart-line {
    animation: none !important;
    opacity: 1 !important;
    transform: none !important;
    filter: none !important;
    stroke-dashoffset: 0 !important;
  }

  .atm-shimmer::after { content: none !important; }
  .atm-lift:hover { transform: none !important; }
}
```

**Correção obrigatória:** as classes `.atm-animate-in`, `.atm-stagger`, `.atm-shimmer` e `.atm-progress` **hoje não são cobertas** pelos blocos de reduced-motion de `globals.css` (auditoria §6.7). O bloco acima resolve a lacuna. Manter os blocos existentes — eles já cobrem `.dash-enter`, `.dash-kpi`, `.auth-*`, `.atm-bubble-in`, `.atm-fade-in`, `.atm-rail`, `.atm-count-in`, `.atm-state-in`, `.atm-card-surface`, `.atm-reveal`, `.atm-lift`, `.atm-marquee-track`, `.atm-underline`, `.atm-scroll-progress` e `.atm-path-line`.

**Regra de ouro:** movimento nunca é a única forma de comunicar estado. Loading tem `aria-busy` + texto; erro tem `role="alert"` + ícone; seleção tem `aria-selected`/`aria-pressed` + cor + forma.

---

## 5. Wireframe textual tela a tela + descrição high-fidelity

### Convenções comuns a todas as telas

- **Grid:** 12 colunas na área de conteúdo; gutter 24px; padding externo 32px; max 1400px; baseline vertical 8px. Colunas citadas como "cols X–Y de 12" são relativas ao `<main>`, não ao viewport.
- **Fold desktop:** 768px de altura da área de conteúdo. **Fold mobile:** 667px a partir do topo do conteúdo (375px de largura, 4 colunas, gutter 16px, margem 16px).
- **Hierarquia:** exatamente um L1 por tela. Em dashboards com barra de KPIs, a barra funciona como L1 coletivo (padrão já usado no código).
- **Responsivo:** sidebar → drawer; tabelas densas → lista de cartões; filtros → bottom sheet; gráficos mantidos com altura reduzida e legenda textual.
- **Touch targets:** mínimo 44×44px em mobile, incluindo links inline e botões de ícone (usar área de toque invisível quando o visual for menor).

---

### 5.0 Shell (persistente)

| Zona | Componentes | spans | Prioridade | L | Responsivo |
|---|---|---|---|---|---|
| Skip link | "Pular para o conteúdo principal" | — | 1 | L3 | Stays (visível no foco) |
| Sidebar | Brand (SharkMark + "Shark Flow" + tagline), 8 links, seletor de organização, papel, collapse | — | 2 | L3 | Collapses → drawer com `inert` |
| Topbar | Breadcrumb, busca ⌘K, chip Conta Meta, chip Saldo, sino, avatar | — | 1 | L2 | Colapsa para: menu, busca-ícone, sino, avatar |
| Main | Conteúdo da rota | cols 1–12 | 1 | — | Stays |
| Toast | RenewalNotice (condicional) | — | 3 | L3 | Stays, largura `min(360px, calc(100vw - 32px))` |

**High-fidelity:** sidebar fundo `--color-surface-1`, borda direita `--color-border-subtle`; topbar fundo `--color-bg` com `backdrop-filter: blur(12px)` a 70% de opacidade; altura 64px; main com `padding-block: 32px`; `max-width: 1400px`. Item ativo da sidebar: barra lima 3px à esquerda, fundo `--color-surface-2`, ícone em `--color-accent`. Sem sombras pesadas.

**Estados:** drawer fechado = `inert` + `aria-hidden`; busca = `role="dialog"` com focus trap; Organization switcher = lista com `aria-expanded`.

**Teclado:** Tab 1 = skip link; ⌘/Ctrl+K ou `/` abre busca; Esc fecha busca/drawer/popover e devolve foco ao gatilho; setas navegam resultados com `aria-activedescendant`.

---

### 5.1 Início — `/dashboard`

| Campo | Valor |
|---|---|
| Objetivo | Orientar o usuário sobre o estado da operação e apontar o próximo passo |
| Ação principal | "Ver campanhas" (quando há dados) ou "Criar com IA" (quando não há) |
| L1 | Barra de 3–4 KPIs |
| Fold | KPIs + faixa de fonte de dados visíveis sem rolagem |
| Condicional | Perfil incompleto; modo iniciante; dados demo vs reais; aviso de renovação |

| Zona | Componentes | spans | P | L | Responsivo |
|---|---|---|---|---|---|
| Aviso de perfil | Alert info + CTA "Completar agora" | cols 1–12 | 2 | L3 | Stays (condicional) |
| Cabeçalho | H1 "Início", descrição curta, seletor de período | cols 1–8 / 9–12 | 1 | L2 | Reorders (período abaixo do título) |
| Faixa de origem | Badge "DEMONSTRAÇÃO" + texto "dados fictícios" ou "Meta conectada" | cols 1–12 | 1 | L2 | Stays |
| Barra de KPIs | Gasto, conversas, custo por conversa, CTR | cols 1–3 / 4–6 / 7–9 / 10–12 | 1 | **L1** | Reorders → 2×2 |
| Leitura do período | Gráfico investimento × conversas + legenda textual | cols 1–8 | 2 | L2 | Stays, altura 240px |
| O que fazer agora | 3 cartões com evidência, diagnóstico e "Entender melhor" | cols 9–12 | 2 | L2 | Reorders → abaixo do gráfico |
| Campanhas | Tabela resumida (5 linhas) + "Ver todas" | cols 1–12 | 2 | L2 | Collapses → cartões |
| Glossário | Termos com tooltip ao foco | cols 1–12 | 3 | L3 | Stays (detalhe <details>) |

**Estados:** carregando = skeleton de KPIs e gráfico com `aria-busy`; vazio = EmptyState "Conecte sua conta ou crie sua primeira campanha" com dois CTAs; erro = Alert coral com "Tentar novamente".

**High-fidelity:** superfície dos KPIs `--color-surface-1`, raio 16, borda `--color-border-subtle`; rótulo 12px uppercase `--color-text-muted`; número 32px Sora 600 com `tabular-nums`; variação positiva em `--color-accent`, negativa em `--color-danger`, sempre com ícone de seta. Cartões "O que fazer agora" têm barra superior violeta quando o insight veio da IA.

---

### 5.2 Campanhas — `/campanhas`

| Campo | Valor |
|---|---|
| Objetivo | Encontrar, entender e agir sobre campanhas |
| Ação principal | "Criar com IA" |
| L1 | Tabela de campanhas |
| Condicional | Sem campanhas; filtros ativos; plano sem público (gate) |

| Zona | Componentes | spans | P | L | Responsivo |
|---|---|---|---|---|---|
| Cabeçalho | H1, descrição, botão "Criar com IA", botão "Exportar CSV" | cols 1–8 / 9–12 | 1 | L2 | Reorders |
| Barra de período | Presets 7/15/30/90 dias + "Período livre" | cols 1–12 | 2 | L2 | Collapses → bottom sheet |
| KPIs compactos | Investimento, leads, CPL, CTR | cols 1–3 / 4–6 / 7–9 / 10–12 | 1 | L2 | Reorders → 2×2 |
| Filtros | Status, campanha, cidade + chips ativos + busca | cols 1–12 | 2 | L3 | Collapses → "Filtros" |
| Tabela | Nome, status, investimento, leads, CPL, CTR, participação, ação | cols 1–12 | 1 | **L1** | Collapses → cartões |
| Análise (aba) | Gráfico investimento/leads, CPL por campanha, cidades, público | cols 1–12 | 2 | L2 | Reorders; público com gate |

**Estados:** vazio = EmptyState "Nenhuma campanha" + CTA; filtro sem resultado = "Nenhuma campanha corresponde aos filtros" + "Limpar filtros"; erro = Alert coral + retry; carregando = skeleton de linhas.

**High-fidelity:** linha de tabela 56px; `th` 12px uppercase; CPL em negrito 14px `tabular-nums`; barra de participação 6px em `--color-accent`; status com ponto de cor **+ texto**; linha hover muda fundo para `--color-surface-2` sem translate.

---

### 5.3 Criar com IA — `/criar`

| Campo | Valor |
|---|---|
| Objetivo | Montar uma campanha respondendo uma pergunta por vez, com rascunho preservado |
| Ação principal | "Continuar" (a cada passo) / "Montar campanha" (resumo) |
| L1 | Pergunta atual (título 24px Sora) + barra de progresso |
| Fold | Progresso, pergunta e campo de resposta visíveis |
| Condicional | Rascunho restaurado; revisando resposta; erro de validação; salvamento |

| Zona | Componentes | spans | P | L | Responsivo |
|---|---|---|---|---|---|
| Cabeçalho | Badge violeta "Campanha guiada pela IA", "Pergunta N de 6" | cols 1–12 | 1 | L2 | Stays |
| Progresso | `role="progressbar"` + 6 marcadores numerados | cols 1–12 | 1 | L2 | Stays |
| Pergunta | H2 24px + ajuda em 14px | cols 1–12 | 1 | **L1** | Stays |
| Validação | Alert coral "Falta pouco" + mensagem específica | cols 1–12 | 2 | L2 | Stays (condicional) |
| Resposta | Input / radio / checkbox conforme o passo | cols 1–12 | 1 | L2 | Stays |
| Navegação | "Voltar" (outline) + "Continuar" (accent) + "Salvar e sair" (link) | cols 1–12 | 1 | L2 | Reorders → pilha |
| Rodapé | "Nada é publicado e nenhum valor é cobrado" | cols 1–12 | 3 | L3 | Stays |
| Resumo (última etapa) | `<dl>` com linhas editáveis ("Corrigir") + CTA | cols 1–12 | 1 | L1 | Stays |

**Estados:** rascunho restaurado = aviso `--color-ai-soft` "Retomamos onde você parou" com data; salvamento = texto "Salvando rascunho…" sem bloquear o campo; erro = `aria-invalid` + `aria-describedby` apontando para o Alert; vazio = não se aplica (primeira pergunta já tem valor).

**Regra de implementação:** persistir `step`, `answers` e `view` em chave `sharkflow.campaign.draft.v2` a cada `update()` (debounce 300ms), com `organizationId` no payload. `Montar campanha` mantém `sharkflow.campaign.plan` e o POST `/api/campaign-plans` atuais. A view `"saved"` deve ser alcançável via "Salvar e sair" ou removida.

**High-fidelity:** barra de progresso 8px em `--color-surface-3`, preenchimento `--color-accent` com transição 200ms de `width`; marcadores concluídos em `--color-accent-soft` com número em `--color-accent`; atual com borda `--color-accent` e fundo `--color-accent`.

---

### 5.4 Criativos/Vídeos — `/criativos`

| Campo | Valor |
|---|---|
| Objetivo | Guardar, pesquisar referências, escrever roteiros e planejar edições no mesmo lugar |
| Ação principal | "Enviar vídeo" |
| L1 | Abas de criativos + grade de arquivos |
| Condicional | Nenhum vídeo; aba sem resultado; PIX/processamento indisponível |

| Zona | Componentes | spans | P | L | Responsivo |
|---|---|---|---|---|---|
| Cabeçalho | H1 "Criativos e vídeos", descrição, CTA "Enviar vídeo" | cols 1–9 / 10–12 | 1 | L2 | Reorders |
| Abas | Arquivos · Pesquisa · Roteiros · Planos de edição | cols 1–12 | 1 | L2 | Stays, scroll horizontal |
| Conteúdo da aba | Grade de cards / formulário de referências / formulário de roteiro / formulário de edição | cols 1–12 | 1 | **L1** | Reorders → 1 coluna |
| Aviso de origem | "Padrões gerais, nunca cópia de concorrente" | cols 1–12 | 3 | L3 | Stays |
| Resultado | Painel com texto gerado e badge de modo | cols 1–12 | 2 | L2 | Stays |

**Estados:** carregando = skeleton da grade; vazio = EmptyState "Nenhum vídeo enviado" + CTA; erro de upload = Alert coral com tamanho/formatos aceitos vindos da API (não inventar limite); resultado vazio = "A análise não retornou texto" (já existe no código).

**High-fidelity:** card de vídeo com miniatura 16:9, raio 16, nome em 14px/600, data em 12px `--color-text-muted`; seleção = borda 2px `--color-accent` + ícone de check. Aviso "plano de edição, aplicação não executada" usa `--color-warning-soft` com ícone e texto, **uma única vez** por tela.

---

### 5.5 IA copiloto — `/ia`

| Campo | Valor |
|---|---|
| Objetivo | Converter evidência em conversa, diagnóstico, proposta e relatório sem sair da página |
| Ação principal | "Analisar e salvar" (quando não há insights) / "Gerar proposta" (quando há) |
| L1 | Aba ativa; na aba Insights, o cartão de insight mais severo |
| Condicional | Modo demo; modo LLM vs regras; sem propostas; execução desabilitada; `insightId` na URL |

| Zona | Componentes | spans | P | L | Responsivo |
|---|---|---|---|---|---|
| Cabeçalho | H1 "IA copiloto", origem dos dados, badge de modo | cols 1–12 | 1 | L2 | Stays |
| Abas | Conversa · Insights · Otimizações · Relatórios | cols 1–12 | 1 | L2 | Scroll horizontal |
| Painel de análise | Select de campanha + "Analisar e salvar" | cols 1–12 | 2 | L2 | Reorders |
| Lista de insights | Cartões com severidade, evidência e recomendação | cols 1–6 | 1 | L1 | Stays → 1 coluna |
| Prévia da proposta | Antes → Depois dentro do cartão, com frase de decisão | cols 7–12 | 1 | L2 | Reorders |
| Conversa | Histórico, sugestões, caixa de entrada, indicador "pensando" | cols 1–12 | 2 | L1 (quando ativa) | Stays |
| Rodapé | "Cada decisão é registrada com responsável, antes e depois" | cols 1–12 | 3 | L3 | Stays |

**Estados:** carregando = skeletons + `aria-busy` no container; vazio = EmptyState por aba (já existem quatro); erro = Alert coral; execução desabilitada = Alert âmbar com texto "você pode revisar e aprovar, mas nenhuma escrita será feita".

**Correções obrigatórias desta tela:** link do insight → `?aba=conversa&insightId=`; unificar as duas entradas "Gerar propostas"; trazer a prévia de `/ai/ajustes` para dentro do cartão de proposta; remover a trava `CONFIRMO` em favor da frase única de decisão.

**High-fidelity:** cartão de insight com faixa vertical de 4px na cor da severidade (coral = HIGH/CRITICAL, âmbar = MEDIUM, lima = LOW) **+ texto da severidade**; ícone de IA em `--color-ai-soft` com glifo `--color-ai`; bolhas do usuário em `--color-ai` com texto `--color-text-on-accent`; bolhas da IA em `--color-surface-2`.

---

### 5.6 Saldo/pagamentos — `/saldo`

| Campo | Valor |
|---|---|
| Objetivo | Entender saldo, solicitar recarga, gerenciar assinatura e cancelar |
| Ação principal | "Solicitar recarga" |
| L1 | Saldo disponível |
| Condicional | PIX indisponível; plano anual com fidelidade; checkout sucesso/cancelado |

| Zona | Componentes | spans | P | L | Responsivo |
|---|---|---|---|---|---|
| Cabeçalho | H1 "Saldo e pagamentos" | cols 1–12 | 1 | L2 | Stays |
| Cartão de saldo | Valor 40px Sora, "Disponível", aviso "valor registrado pelo sistema" | cols 1–12 | 1 | **L1** | Stays |
| Recarga | Input em reais com prefixo R$ + CTA | cols 1–6 | 1 | L2 | Stays |
| Planos | 3 cards com plano atual, limites e troca | cols 1–12 | 2 | L2 | Reorders → 1 coluna |
| Histórico | Lista de movimentações | cols 7–12 | 2 | L2 | Stays |
| Cancelamento | Seção ao final, com confirmação em etapas | cols 1–12 | 3 | L3 | Stays |

**Estados:** carregando = 2 skeletons; vazio = "Nenhuma movimentação"; erro = Alert coral; PIX indisponível = Alert âmbar com "Nenhum QR code, valor mínimo ou prazo é inventado" (copy atual, manter); sucesso = Alert `--color-success-soft`.

**High-fidelity:** valor do saldo em Sora 600, `tabular-nums`, sem centavos inventados; cards de plano com borda `--color-accent` no plano atual e selo "Atual" com texto **e** ícone; seção de cancelamento com borda `--color-danger` e fundo `--color-danger-soft` a 30%.

---

### 5.7 Conta Meta — `/conta/meta`

| Campo | Valor |
|---|---|
| Objetivo | Conectar, trocar token, sincronizar e desconectar a conta de anúncios |
| Ação principal | "Conectar conta" (desconectado) / "Sincronizar 30 dias" (conectado) |
| L1 | Status da conexão |
| Condicional | Credenciais não configuradas; callback com `?meta=`; nenhuma conta sincronizada |

| Zona | Componentes | spans | P | L | Responsivo |
|---|---|---|---|---|---|
| Cabeçalho | H1 "Conta Meta", link "Como fazer?" | cols 1–12 | 1 | L2 | Stays |
| Status | Pill "Conectada" / "Não conectada", ID Meta, escopos | cols 1–12 | 1 | **L1** | Reorders |
| Ações | Conectar / Trocar token / Desconectar | cols 1–12 | 1 | L2 | Stays |
| Contas de anúncios | Lista com nome, último sync | cols 1–7 | 2 | L2 | Stays |
| Sincronização | Input de ID + CTA "Sincronizar 30 dias" | cols 8–12 | 2 | L2 | Stays |
| Aviso de configuração | Alert âmbar com variáveis de ambiente faltantes | cols 1–12 | 2 | L3 | Stays (condicional) |

**Estados:** carregando = spinner no botão; vazio = "Nenhuma conta Meta conectada" + CTA (já existe); erro = Alert coral com mensagem de `?meta=`; sucesso = Alert `--color-success-soft` com contagens **reais** devolvidas pela API.

**High-fidelity:** status conectado = ponto lima + texto "Conectada" (nunca só cor); ID Meta em fonte mono 12px; token nunca exibido, com texto "Tokens cifrados no servidor" ao lado.

---

### 5.8 Configurações — `/configuracoes`

| Campo | Valor |
|---|---|
| Objetivo | Ajustar experiência, equipe e notificações sem rolagem infinita |
| Ação principal | "Ajustar notificações" ou convidar membro |
| L1 | Cartão "Como você quer usar o Shark Flow?" |
| Condicional | Papel sem permissão de convite; WhatsApp não configurado |

| Zona | Componentes | spans | P | L | Responsivo |
|---|---|---|---|---|---|
| Cabeçalho | H1 + índice âncora (Experiência, Equipe, Notificações) | cols 1–12 | 1 | L2 | Reorders |
| Experiência | 2 cards de modo com `aria-pressed` | cols 1–12 | 1 | **L1** | Reorders → 1 coluna |
| Equipe | Contador de membros, lista, formulário de convite | cols 1–12 | 2 | L2 | Stays |
| Notificações | Preferência, telefone mascarado, código de verificação | cols 1–12 | 2 | L2 | Reorders → etapas |

**Estados:** carregando = skeleton nos cards; vazio = "Ainda não há preferência registrada"; erro = Alert coral; aviso de WhatsApp não configurado = Alert âmbar separado do erro; sucesso = `role="status"` por ação.

**Correção obrigatória:** manter o parse defensivo de `experience-panel.tsx` (auditoria §6.4) e migrar para `requestJson()`.

**High-fidelity:** cards de modo com raio 16, ícone violeta para "Já trabalho com tráfego pago" e lima para "Nunca mexi com anúncios"; seleção = borda 2px `--color-accent` + fundo `--color-accent-soft` + `aria-pressed="true"`.

---

## 6. Checklist de aceite

Legenda: **[x]** = já presente no código atual e deve ser preservado. **[ ]** = depende de implementação futura neste redesign.

### 6.1 Acessibilidade (WCAG 2.1 AA)

- [x] Contraste ≥ 4.5:1 para texto normal nos temas claro e escuro (valores medidos em §3.4)
- [x] Contraste ≥ 3:1 para componentes e texto grande — **[ ]** revalidar bordas `--color-border-subtle` `#26322D` sobre `#0B0F0D` (razão baixa, usar apenas como separador decorativo, nunca como único indicador de controle)
- [x] `html lang="pt-BR"` (`src/app/layout.tsx:84`)
- [x] Skip link funcional para `#conteudo-principal` (`dashboard-shell.tsx:197-199`)
- [x] Foco visível global com `:focus-visible` (`globals.css:319-322`)
- [x] `aria-current="page"` na navegação ativa (`sidebar-nav.tsx:97`)
- [x] `aria-label` nos links colapsados e botões de ícone
- [x] Focus trap em busca e drawer, com `inert` no drawer fechado (`dashboard-shell.tsx:31-51, 268-280`)
- [x] Esc devolve foco ao gatilho da busca/drawer
- [x] `role="progressbar"` com `aria-valuenow`/`aria-valuetext` no wizard
- [x] Foco movido para o título a cada passo do wizard (`campaign-wizard.tsx:119-125`)
- [x] `aria-invalid` + `aria-describedby` em campos com erro
- [x] `fieldset`/`legend` para grupos de radio
- [x] `role="alert"` em erros e `role="status"` em confirmações
- [x] `role="img"` + `aria-label` em gráficos
- [x] `scope="col"`/`scope="row"` e `<caption>` em tabelas
- [x] Landmarks: `nav` com `aria-label`, `header`, `main#conteudo-principal`, `aside`
- [x] Respeito a `prefers-reduced-motion` em vários blocos
- [ ] Estender `prefers-reduced-motion` a `.atm-animate-in`, `.atm-stagger`, `.atm-shimmer`, `.atm-progress` (auditoria §6.7)
- [ ] Ordem de headings revisada por rota (hoje `PageHeader` usa H1 e os cards usam H3 sem H2 intermediário em várias telas)
- [ ] Touch targets de 44×44px nos links inline de "Corrigir", "Abrir arquivo" e botões de feedback do chat
- [ ] `role="status"` no toast de renovação
- [ ] Texto alternativo/legenda textual para miniaturas de vídeo
- [ ] Traduzir papéis `member`/`admin`/`owner` para pt-BR na interface
- [ ] Teste de leitor de tela nas 8 rotas canônicas (NVDA/VoiceOver)
- [ ] Não depender só de cor: severidade, status e seleção sempre com texto ou ícone
- [ ] `aria-live` polidez definida para mensagens de salvamento do rascunho

### 6.2 Implementação (depende de código futuro)

- [ ] Aprovação do CEO para a mudança de identidade visual (Direção A) — item bloqueante
- [ ] Adicionar `Sora` via `next/font` no layout raiz e expor `--font-sora` (Inter já existe)
- [ ] Publicar tokens CSS e JSON em arquivo único de tokens; manter aliases `atm-*`
- [ ] Criar rotas canônicas `/campanhas`, `/criar`, `/criativos`, `/ia`, `/saldo`, `/conta/meta`, `/configuracoes`
- [ ] Redirects 301 de todas as rotas antigas preservando `?insightId`, `?aba`, `?plano`
- [ ] `/central` redirecionando para `/criar` com aviso único; links internos atualizados no mesmo commit
- [ ] Remover raia lateral do menu "Produtos" e mover "Nova organização" para o menu do avatar
- [ ] Persistir rascunho do wizard com chave estável por organização e ação "Salvar e sair"
- [ ] Tornar a view `"saved"` alcançável ou removê-la
- [ ] Corrigir link insight → `/ia?aba=conversa&insightId=`
- [ ] Unificar `requestJson()` em todos os call sites listados na auditoria §6.5
- [ ] Manter e cobrir com teste o parse defensivo de `experience-panel.tsx`
- [ ] Fundir `/ai/ajustes` em `/ia?aba=otimizacoes` e remover a trava `CONFIRMO` duplicada
- [ ] Fundir `/chat/assistente` em `/ia?aba=conversa` mantendo histórico persistente
- [ ] Trazer prévia antes/depois para dentro do cartão de proposta
- [ ] Fundir `/analytics` em `/campanhas?aba=analise`
- [ ] Mover créditos, planos e cancelamento para `/saldo`; notificações para `/configuracoes`
- [ ] Exibir origem dos dados (demo vs Meta conectada) no topo de Início e Campanhas
- [ ] Painel passar a consumir métricas sincronizadas quando houver conexão ativa
- [ ] Remover linha de cron com `Bearer $CRON_SECRET` da UI
- [ ] Remover watermark "ATM" da sidebar
- [ ] Substituir `window.location.reload()` por `router.refresh()` após desconectar Meta
- [ ] Especializar skeletons por rota
- [ ] Testes de contraste automatizados nos tokens claro/escuro
- [ ] Teste de teclado: skip link → sidebar → busca → chips → conteúdo
- [ ] Verificar com o CEO se a oferta de retenção e os prazos existentes no cancelamento permanecem
- [ ] Nenhum preço, garantia, prazo ou resultado inventado em texto novo

### 6.3 Definição de pronto

Uma rota só é considerada pronta quando: (1) usa apenas tokens do §3; (2) tem os quatro estados — carregando, vazio, erro, sucesso — documentados e implementados; (3) passa no checklist de teclado e leitor de tela; (4) respeita `prefers-reduced-motion`; (5) o alias antigo redireciona sem perder parâmetro; (6) nenhuma função da auditoria §7 ficou sem destino.
