# AI Traffic Manager

Plataforma SaaS de gestão de tráfego pago com IA. As 10 etapas do roadmap foram executadas e
validadas; itens que dependem de credenciais externas estão implementados em código, mas
**não são apresentados como funcionando**. A interface foi redesenhada como um design system único:
tokens semânticos claro/escuro, PageHeader, Cards, Badges, StatusPill, Alert, Skeletons, Tabs,
EmptyState, sidebar agrupada com item ativo, drawer mobile, header sticky com busca (`/`),
view transitions direcionais e motion respeitando `prefers-reduced-motion`.
Consulte [`docs/ROADMAP.md`](docs/ROADMAP.md) e [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md).

## O que está implementado

- ✅ Autenticação real: cadastro, login, recuperação/reset de senha, organizações, convites, RBAC e isolamento por tenant
- ✅ Onboarding em três etapas: organização → plano/pagamento (sem cobrança real) → perfil da empresa (ramo, objetivo, cidades, desafio, público, concorrentes e WhatsApp)
- ✅ Dashboard com dados **explicitamente marcados como DEMONSTRAÇÃO**: KPIs, evolução, geografia, campanhas integradas na Visão Geral e ranking de anúncios; tema claro/escuro
- ✅ IA: insight por campanha salvo com contexto, chat iniciado a partir do insight, propostas vinculadas ao diagnóstico, modo determinístico e Gemini gratuito opcional (com rejeição de números inventados)
- ✅ Código da integração Meta Ads: OAuth/PKCE, tokens cifrados, sync e webhook — **sem conexão real até você fornecer as credenciais**
- ✅ Otimizações: propostas da IA, aprovação obrigatória, limites por plano, histórico/audit log e rollback; execução desabilitada por padrão
- ✅ Relatórios semanais/mensais com snapshot imutável, exportação PDF e endpoint agendável protegido
- ✅ Planos BASIC/PRO/PREMIUM com limites, assinatura por organização e gateway abstraído (**preços a definir; sem cobrança real**)

## Ambiente local

- Node 26.13.1 / npm 11.20.0
- Git 2.56.1.2 (winget) — repositório versionado com commits por etapa
- PostgreSQL 17.12 (winget), serviço `postgresql-x64-17` ativo
- Bancos locais: `ai_traffic_manager` (dev) e `ai_traffic_manager_test` (testes)
- Produção: instância gerenciada (Neon/Supabase/RDS) — aguardando `DATABASE_URL`

## Começando

```bash
cd ai-traffic-manager
npm install
# .env local já contém valores de desenvolvimento; ajuste se necessário
npx prisma migrate dev
npm run dev
```

Abra `http://localhost:3000`. Cadastre-se, crie uma organização na tela de boas-vindas e entre no painel.
No login, o botão **Entrar com conta demo** cria/usa a conta local `demo@atm.local` (senha
`Demo@12345`) com a organização "Clínica Demonstração". Esse botão **não existe em produção**.

Sem SMTP configurado, links de verificação/reset/convite são impressos no console **apenas** porque
`DEV_MAIL_FALLBACK=true` no `.env` local. Nunca habilite isso em produção.

### IA gratuita

O provedor padrão é o **Gemini** (`AI_PROVIDER=google`, modelo `gemini-3.5-flash-lite`, que possui
nível gratuito sujeito a cotas). Crie uma chave em Google AI Studio e preencha `GEMINI_API_KEY` no
`.env`. Sem chave, o painel diz explicitamente que está em modo determinístico. Para usar OpenAI,
defina `AI_PROVIDER=openai` e `OPENAI_API_KEY`.

## Scripts

| Script | Finalidade |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Gera client Prisma e builda o Next.js |
| `npm run typecheck` | Checagem de tipos sem emitir arquivos |
| `npm test` | Testes Vitest (unitários + integração; E2E roda só com `E2E_BASE_URL`) |
| `npm run db:generate` | Gera o client Prisma a partir do schema |
| `npm run db:migrate` | Cria/aplica migrations (exige PostgreSQL) |
| `npm run db:deploy` | Aplica migrations em produção (use a `DATABASE_URL` gerenciada) |
| `npm run db:studio` | Prisma Studio |

Para executar o smoke E2E contra um servidor já rodando:

```bash
E2E_BASE_URL=http://localhost:3000 npm test
```

## Validação final

- `npm run typecheck`: limpo
- `npm test`: 55 testes unitários/de integração + 4 smoke E2E passando
- `npm run build`: 30 rotas, compilação e checagem de tipos OK
- `npm audit`: 0 vulnerabilidades

## Pendências externas (não simuladas)

| Item | O que falta |
|---|---|
| PostgreSQL gerenciado | `DATABASE_URL` de produção para `prisma migrate deploy` |
| Meta Ads | `META_APP_ID`, `META_APP_SECRET`, `META_OAUTH_REDIRECT_URI`, `TOKEN_ENCRYPTION_KEY` e permissão `ads_management` revisada |
| IA | `GEMINI_API_KEY` para o nível gratuito do Gemini (recomendado) ou `OPENAI_API_KEY`. Sem chave, modo determinístico explícito |
| E-mails | `SMTP_HOST`, `SMTP_PORT`, `EMAIL_FROM` (produção falha sem SMTP) |
| Cobrança | Decisão de preços e credenciais do gateway |
| Row Level Security | Isolamento hoje é feito na camada de aplicação; RLS com role dedicada é recomendado antes de escalar |

## Aviso

Dados fictícios são marcados como `DEMONSTRAÇÃO` na UI e no modelo (`source: 'demo'`). Nenhum dado
de campanha é lido da Meta sem uma conexão OAuth real.
