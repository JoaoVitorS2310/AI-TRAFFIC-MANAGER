# AI Traffic Manager

Plataforma SaaS de gestão de tráfego pago com IA. **Projeto em construção** — consulte
[`docs/ROADMAP.md`](docs/ROADMAP.md) para o status real de cada etapa e
[`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) para as decisões técnicas.

## Status atual

- ✅ Arquitetura e modelo de domínio definidos
- ✅ Estrutura de pastas e configuração base criadas e validadas (`typecheck`, 3 testes, `build`, health check e `npm audit` limpo)
- ⬜ Autenticação, dashboard de dados, IA, integração Meta, otimizações, relatórios e cobrança: **ainda não implementados**

Nenhuma métrica de campanha é exibida nesta versão. Não há conexão com a Meta Ads.

## Requisitos

- Node.js 20.19+ (ambiente atual: 26.13.1)
- npm 11+
- PostgreSQL (necessário para `migrate dev`, seed e testes de integração)
- Git (recomendado; não instalado no ambiente atual)

## Começando

```bash
cd ai-traffic-manager
npm install
cp .env.example .env   # já existe um .env local de desenvolvimento
# edite .env com DATABASE_URL e BETTER_AUTH_SECRET reais
npm run db:generate
npm run dev
```

Rotas disponíveis agora: `/` (landing), `/login` e `/dashboard` (estrutura visual, sem funcionalidade),
`/api/health` (liveness real).

## Scripts

| Script | Finalidade |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Gera client Prisma e builda o Next.js |
| `npm run typecheck` | Checagem de tipos sem emitir arquivos |
| `npm test` | Testes Vitest |
| `npm run db:generate` | Gera o client Prisma a partir do schema |
| `npm run db:migrate` | Cria/aplica migrations (exige PostgreSQL) |

## Segurança

- Credenciais ficam apenas em variáveis de ambiente (`.env` está no `.gitignore`).
- Tokens da Meta serão cifrados em repouso quando a integração for implementada.
- Toda tabela de domínio possui `organizationId`; as queries serão escopadas por organização.
- Otimizações serão **propostas** pela IA e executadas somente após aprovação humana.

## Aviso

Dados fictícios, quando introduzidos na Etapa 4, serão marcados explicitamente como
`DEMONSTRAÇÃO` na interface e no modelo (`source: 'demo'`). Eles não representam resultados reais.
