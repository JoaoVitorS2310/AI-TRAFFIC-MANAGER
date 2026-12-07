# AI Traffic Manager

Plataforma SaaS de gestão de tráfego pago com IA. **Projeto em construção** — consulte
[`docs/ROADMAP.md`](docs/ROADMAP.md) para o status real de cada etapa e
[`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) para as decisões técnicas.

## Status atual

- ✅ Arquitetura, modelo de domínio e estrutura validados
- ✅ Autenticação real: cadastro, login, recuperação/reset de senha, organizações, convites, RBAC e isolamento por tenant
- ✅ Dashboard com dados **explicitamente marcados como DEMONSTRAÇÃO**: KPIs, evolução, geografia, campanhas e ranking de anúncios; tema claro/escuro
- ✅ IA: insights determinísticos com evidências, refinamento opcional por LLM (com validação de números), chat com histórico e registro de feedback
- ✅ Código da integração Meta Ads: OAuth/PKCE, tokens cifrados, sync e webhook — **sem conexão real até você fornecer as credenciais**
- ✅ Otimizações: propostas da IA, aprovação obrigatória, limites por plano, histórico/audit log e rollback; execução desabilitada por padrão
- ✅ Relatórios semanais/mensais com snapshot imutável, exportação PDF e endpoint agendável protegido
- ⬜ Cobrança e planos: **ainda não implementados**

Nenhuma métrica de campanha é exibida nesta versão. Não há conexão com a Meta Ads.

## Ambiente local

- Node 26.13.1 / npm 11.20.0
- Git 2.56.1.2 (winget) — repositório já inicializado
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

Abra `http://localhost:3000`. Cadastre-se, crie uma organização na tela de boas-vindas e você
terá acesso ao painel.

Sem SMTP configurado, links de verificação/reset/convite são impressos no console do servidor
apenas porque `DEV_MAIL_FALLBACK=true` no `.env` local. **Nunca habilite isso em produção.**

## Scripts

| Script | Finalidade |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Gera client Prisma e builda o Next.js |
| `npm run typecheck` | Checagem de tipos sem emitir arquivos |
| `npm test` | Testes Vitest (unitários + integração com banco de teste) |
| `npm run db:generate` | Gera o client Prisma a partir do schema |
| `npm run db:migrate` | Cria/aplica migrations (exige PostgreSQL) |
| `npm run db:deploy` | Aplica migrations em produção (Use `DATABASE_URL` do provedor gerenciado) |
| `npm run db:studio` | Prisma Studio |

## Segurança

- Credenciais ficam apenas em variáveis de ambiente (`.env` está no `.gitignore`).
- Tokens da Meta serão cifrados em repouso quando a integração for implementada.
- Toda tabela de domínio possui `organizationId`; membership é checada no banco em `requireTenant()`.
- Ações sensíveis passam por matriz RBAC (`owner`/`admin`/`member`/`viewer`).
- Otimizações serão **propostas** pela IA e executadas somente após aprovação humana.

## Aviso

Dados fictícios, quando introduzidos na Etapa 4, serão marcados explicitamente como
`DEMONSTRAÇÃO` na interface e no modelo (`source: 'demo'`). Eles não representam resultados reais.
