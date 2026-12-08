# AI Traffic Manager — Arquitetura técnica (v1)

> Documento vivo. Última atualização: 07/12/2026 — Todas as 10 etapas concluídas e validadas (typecheck, 51 testes + 4 E2E, build, auditoria limpa). Integração Meta real aguarda credenciais.

## 1. Diagnóstico do ambiente

| Item | Situação encontrada | Implicação |
|---|---|---|
| Sistema | Windows 11, unidade D com ~1,9 TB livres | Sem restrição de espaço |
| Node / npm | v26.13.1 / v11.20.0 | Compatível com Next.js 16 e Prisma 7 |
| Git | ✅ **Git 2.56.1.2 instalado** via winget | Repositório inicializado em `ai-traffic-manager/` com commit inicial |
| PostgreSQL | ✅ **PostgreSQL 17.12 instalado** via winget, serviço ativo | Bancos locais `ai_traffic_manager` (dev) e `ai_traffic_manager_test` (testes) criados; migrations aplicados em ambos. Instância gerenciada continua sendo o destino de produção — falta a `DATABASE_URL` fornecida pelo usuário |
| Outros projetos no workspace | `aurora-template` (Astro), sites de clínicas, scripts Python, CSVs de leads | **Não serão alterados.** O novo produto vive em `D:\OpenCode\ai-traffic-manager\`, isolado |

Consequência prática: a Etapa 3 (autenticação) e a Etapa 4 (dashboard) podem ser escritas e validadas por tipo/build, mas a validação funcional com banco real depende de provisionar o PostgreSQL. Até lá, nenhum dado será apresentado como "real".

Notas de configuração já resolvidas na Etapa 2:
- Prisma 7 com `prisma.config.ts` exige carregar `.env` explicitamente (`import "dotenv/config"`); `prisma generate` foi validado.
- Scripts de instalação de `prisma` e `@prisma/engines` foram aprovados via `npm install-scripts approve`.
- `npm audit` apontou ReDoS transitivo em `effect@3.20.0` (via `@prisma/config`); resolvido com override para `effect@3.22.6` (mesmo major, sem quebrar API), resultando em 0 vulnerabilidades.
- IA (Etapa 5): sem `OPENAI_API_KEY`, o sistema roda em **modo determinístico** (regras explícitas sobre métricas) e diz isso ao usuário. Com chave, o LLM apenas reescreve explicações de insights já calculados; valores monetários introduzidos pelo modelo são rejeitados e o texto original é mantido. Nunca há execução de alterações.
- Meta (Etapa 6): sem `META_APP_ID`/`META_APP_SECRET`/redirect URI, `/api/integrations/meta/oauth/start` responde 503 e a UI diz que não há conexão — **não existe modo de demonstração que finja uma conta conectada**. O sync usa janelas de até 90 dias e grava somente linhas com `source: META`.

## 2. Decisões arquiteturais e justificativas

| Decisão | Escolha | Por quê |
|---|---|---|
| Formato do projeto | **Monolito Next.js 16 (App Router)**, com camadas por domínio dentro de `src/server/` | Time pequeno, deploy único, menos superfície de config. Workers/jobs entram como route handlers protegidos por `CRON_SECRET`; se virarem pesados, extraímos para serviço separado sem mudar o domínio |
| Linguagem | TypeScript 5.9 (fixado, não o 7.0 recém-lançado) | Ecossistema Next 16 / Prisma / better-auth ainda validado contra TS 5.x. Evita incompatibilidade de tipos sem ganho funcional |
| UI | Next.js + Tailwind CSS 4 + shadcn/ui (Radix) + lucide-react | Componentes acessíveis e copiáveis para dentro do repositório; tema claro/escuro por classe CSS; estética próxima de Linear/Stripe sem dependência de design system externo |
| Gráficos | Recharts | Suficiente para evolução, barras e distribuição geográfica; substituível por visx se precisarmos de mais controle |
| Banco | PostgreSQL + Prisma 7.10.1 com driver adapter `pg` | Prisma 7 exige driver adapter; PostgreSQL dá suporte a JSONB, transações e Row Level Security (defesa em profundidade para multi-tenant) |
| Autenticação | **better-auth 1.7.30** com email/senha + plugin `organization`, sessões em banco | Auth.js v5 ainda em beta neste ambiente; better-auth já traz multitenancy, RBAC, convites, verificação e tipagem forte, reduzindo código de segurança artesanal |
| Perfis | `owner`, `admin`, `member`, `viewer` (papéis da organization) | Menos privilégio por padrão; ações da IA e configurações sensíveis exigem `owner`/`admin` |
| Isolamento de dados | `organizationId` em **toda** tabela de domínio + repositórios que sempre injetam esse filtro + checagem de permissão no service layer | Um `WHERE organizationId = ?` esquecido é o principal risco de vazamento em SaaS multi-tenant. RLS do Postgres fica como segunda camada ( Etapa 10 ) |
| Integração Meta | Módulo isolado `src/server/integrations/meta/`: OAuth com `state` + PKCE, tokens cifrados AES-256-GCM, sync incremental, backoff e respeito a limites da Graph API | Tokens são credenciais de produção; nunca devem aparecer em logs, frontend ou mensagens de erro |
| Dados de demonstração | Apenas em `src/lib/demo/`, com rótulo explícito "DEMONSTRAÇÃO" na UI e tipo `source: 'demo'` no modelo | O usuário nunca deve confundir mock com dado real da conta dele |
| IA | Vercel AI SDK + saída estruturada via Zod + ferramentas server-side | A IA recebe só métricas persistidas no banco, nunca inventa números. tools com validação e escopo por organização |
| Ações automáticas | **Propostas** com estados e aprovação humana obrigatória | Requisito explícito: nenhuma alteração sem aprovação. Registro de quem aprovou, limites e rollback quando suportado |
| Relatórios | Snapshot imutável das métricas + PDF gerado no servidor (@react-pdf/renderer na Etapa 8) | Relatório semanal não pode mudar quando a campanha muda depois |
| Cobrança | Tabelas `Plan`/`Subscription`, limites em `src/lib/plans/limits.ts`, gateway abstraído | Permite iniciar sem pagamento real e plugar Stripe depois sem reescrever regras de negócio |
| Testes | Vitest (unitário) + testes de integração com banco de teste + Playwright (E2E, Etapa 10) | Isolamento multi-tenant e limites de plano precisam de teste automatizado, não só inspeção |

### O que **não** foi escolhido (e por quê)

- **Monorepo com Turborepo agora**: adicionaria build orchestration antes de existir código de domínio. Reavaliar quando houver worker separado.
- **SQLite para desenvolvimento**: o schema usa recursos e o destino é PostgreSQL; manter o mesmo provider evita divergência entre dev e produção.
- **Credenciais de Meta no frontend**: quebra a política de segurança e a própria Graph API; todo acesso passa pelo servidor.
- **Chamar a Graph API em cada render**: risco de rate limit e custo; sync agendado grava snapshots e o dashboard lê do banco.

## 3. Modelo de domínio (resumo)

```
Organization (tenant) ──< Member >── User
        │                      └── Session / Account / Verification (better-auth)
        ├── Subscription ── Plan (código em código + preço/limites)
        ├── MetaConnection (token cifrado, escopos, expiração)
        ├── AdAccount ──< Campaign ──< AdSet ──< Ad
        │                    └── MetricDaily / GeoMetricDaily (snapshots)
        ├── ChatConversation ──< ChatMessage
        ├── ClientFeedback
        ├── AIInsight (evidência + recomendação estruturada)
        ├── OptimizationProposal (PENDING → APPROVED/REJECTED → APPLIED/FAILED → ROLLED_BACK)
        ├── AuditLog (quem fez o quê, antes/depois, IP, sucesso)
        └── Report (WEEKLY/MONTHLY + snapshot JSON + PDF)
```

Regras de integridade:
- Todo modelo de domínio carrega `organizationId`; relações filhas também (evita join cross-tenant).
- Identificadores externos da Meta (`metaCampaignId`, `metaAdId`, ...) são únicos por conta — nunca use o ID da Meta como chave primária interna.
- Valores monetários são armazenados em **centavos** (`*Cents`) para evitar erro de ponto flutuante.
- Métricas derivadas (CTR, CPC, CPM, CPL) são calculadas no sync e validadas contra os brutos; a IA as lê, nunca as recalcula de forma divergente.

## 4. Estrutura de pastas

```
ai-traffic-manager/
├── docs/                       # arquitetura, roadmap, decisões
├── prisma/
│   ├── schema.prisma           # modelo de dados completo
│   └── migrations/             # geradas na Etapa 3, após PostgreSQL disponível
├── prisma.config.ts
├── src/
│   ├── app/
│   │   ├── (marketing)/        # landing pública
│   │   ├── (auth)/             # login, cadastro, recuperação
│   │   ├── (dashboard)/        # painel autenticado + layout com sidebar
│   │   │   ├── dashboard/
│   │   │   ├── campaigns/
│   │   │   ├── ai/
│   │   │   ├── chat/
│   │   │   ├── optimizations/
│   │   │   ├── reports/
│   │   │   └── settings/
│   │   └── api/
│   │       ├── auth/           # better-auth handler
│   │       ├── health/
│   │       ├── integrations/meta/
│   │       └── cron/
│   ├── components/
│   │   ├── ui/                 # shadcn/ui (copiado para o repo)
│   │   ├── layout/             # sidebar, topbar, shells
│   │   ├── dashboard/          # KPI cards, gráficos, tabelas
│   │   ├── ai/                 # painel de insights, chat
│   │   └── optimizations/      # propostas, diff, aprovação
│   ├── lib/
│   │   ├── utils.ts            # cn()
│   │   ├── env.ts              # validaçãoZod das variáveis (lazy, server-only)
│   │   ├── demo/               # dados fictícios, marcados como DEMONSTRAÇÃO
│   │   ├── plans/              # limites por plano
│   │   └── format.ts           # moeda, percentual, datas (pt-BR)
│   ├── server/
│   │   ├── auth/               # config better-auth, sessão, RBAC
│   │   ├── db/                 # PrismaClient + helper de tenant
│   │   ├── services/           # regras de negócio (campanhas, métricas, chat...)
│   │   ├── repositories/       # queries com organizationId obrigatório
│   │   ├── integrations/meta/  # OAuth, client Graph, sync, webhooks
│   │   ├── ai/                 # prompt, tools, análise estruturada
│   │   ├── optimizations/      # motor de propostas, validação, aplicação
│   │   ├── reports/            # agregação + PDF
│   │   └── audit/              # logging de operações sensíveis
│   └── generated/prisma/       # client Prisma gerado (gitignored)
└── tests/
    ├── unit/
    ├── integration/
    └── e2e/
```

## 5. Fluxos críticos

### 5.1 Conexão com a Meta
1. Usuário autenticado clica em "Conectar Meta" → servidor gera `state` aleatório + `code_verifier` (PKCE), guarda em cookie httpOnly de curta duração e redireciona para `/oauth/authorize` com escopo mínimo (`ads_read`; `ads_management` apenas quando otimizações forem habilitadas).
2. Callback valida `state`, troca `code` por token de longa duração, cifra o token com `TOKEN_ENCRYPTION_KEY` e grava `MetaConnection` escopada à organização.
3. Sync inicial e incremental buscam contas → campanhas → conjuntos → anúncios → insights; gravam `MetricDaily`/`GeoMetricDaily`. Respeita `X-Ad-Account-Id`, paginação, retry com backoff e janela de 90 dias por chamada (limite da API).
4. Qualquer falha de token marks conexão como `error` e notifica no painel — sem silenciar erro.

### 5.2 Análise da IA
1. Chat/insight carrega somente métricas da organização atual (já persistidas).
2. System prompt define papel, regras ("nunca invente números", "cite a evidência", "em português", "não execute ações").
3. Tools tipadas via Zod: `getCampaignMetrics`, `compareAds`, `findGeoIssues`, `listInsights`. Cada tool chama um service com `organizationId`.
4. Saída estruturada: resumo, diagnóstico, recomendações e, quando aplicável, uma **proposta** salva como `PENDING`.

### 5.3 Otimização com aprovação
`PENDING` → (owner/admin revisa diff + limites) → `APPROVED` → execução via Graph API → `APPLIED` (+ `AuditLog`, + `rollbackPayload`). Falha → `FAILED` com motivo. Nunca há execução direta a partir do chat da IA.

### 5.4 Relatórios
Job semanal/mensal agrega o período, congela snapshot em JSON, gera PDF no servidor e registra em `Report`. Inclui feedbacks do cliente, insights e alterações aprovadas no mesmo período.

## 6. Segurança

- `BETTER_AUTH_SECRET`, `TOKEN_ENCRYPTION_KEY`, `META_APP_SECRET`, `OPENAI_API_KEY`, `CRON_SECRET` **somente no servidor**, via variáveis de ambiente; `.env` e `.env.local` no `.gitignore`.
- Tokens Meta cifrados em repouso (AES-256-GCM com nonce por registro); nunca em logs ou respostas de API.
- Toda ação mutante: validação Zod + verificação de sessão + papel + `organizationId` + `AuditLog`.
- Rate limiting nas rotas de IA e OAuth; cookies `httpOnly`/`secure`/`sameSite=lax`.
- Rollback e reexecução de propostas exigem permissão de `owner`/`admin`.
- Etapa 10: RLS no PostgreSQL por `organizationId`, testes de vazamento cross-tenant, headers de segurança e auditoria final.

## 7. Roadmap de execução

Ver `docs/ROADMAP.md`. Regra: ao final de cada etapa, informar entregues, arquivos, pendências e executar testes; nada de "mock" apresentado como funcionalidade real.

## 8. Riscos e pendências

1. ~~PostgreSQL/Git não disponíveis~~ — resolvido na Etapa 3: ambos instalados, repositório versionado e migrations aplicadas localmente.
2. **Instância gerenciada de produção pendente** — o usuário escolheu Neon/Supabase/RDS; falta fornecer `DATABASE_URL` de produção para `prisma migrate deploy`.
3. **SMTP não configurado** — recuperação de senha, verificação e convites dependem de `SMTP_HOST`/`EMAIL_FROM` em produção. Em dev/teste, `DEV_MAIL_FALLBACK=true` imprime o link no console (nunca em produção real).
4. **Credenciais Meta/IA ausentes** — Etapas 5 e 6 ficam com contratos e código preparados, mas sem chamadas reais até o usuário fornecer as credenciais.
5. **Políticas da Meta** — escopo `ads_management` sujeito a revisão; por isso a Etapa 7 ficou com execução desabilitada por configuração até aprovação explícita.
6. **Gateway e preços** — nenhum valor comercial foi inventado: catálogo diz "Preço a definir" e o gateway falha explicitamente até ser configurado.
7. **Row Level Security** — o isolamento é feito na camada de aplicação (`organizationId` + membership) e testado contra vazamento cross-tenant. RLS do PostgreSQL com role não-superusuário ainda não foi aplicado; recomendado antes de escalar para múltiplas instâncias.

## 9. Validação final (07/12/2026)

- `npm run typecheck`: limpo.
- `npm test`: 51 testes unitários/de integração passando + 4 smoke E2E executados contra servidor real.
- `npm run build`: 30 rotas, compilação e checagem de tipos OK.
- `npm audit`: 0 vulnerabilidades.
- Fluxos HTTP validados: cadastro → organização → dashboard; IA (analyze/chat); Meta (503 sem credenciais, webhook 200/403/401); otimizações (aprovação e bloqueio 403); relatórios (PDF `%PDF`); planos (BASIC→PRO); headers de segurança.
