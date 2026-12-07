# Roadmap de execução — AI Traffic Manager

Status atual: **Etapas 1 a 5 concluídas e validadas.** Próxima: Etapa 6 (integração real com Meta Ads).

| # | Etapa | Status | Entregável | Critério de aceite |
|---|---|---|---|---|
| 1 | Analisar projeto e propor arquitetura | ✅ Concluído | `docs/ARQUITETURA.md` | Decisões justificadas, ambiente diagnosticado |
| 2 | Criar estrutura de pastas | ✅ Concluído | Scaffold Next.js + Prisma schema + design tokens | ✅ `typecheck`, `prisma generate`, `test` (3/3), `build` e health check em runtime passaram; `npm audit`: 0 vulnerabilidades |
| 3 | Autenticação | ✅ Concluído | better-auth + Prisma, login/cadastro/recuperação/reset, organizações, convites, RBAC, proxy | ✅ Fluxo HTTP real validado (cadastro → org → painel); testes de isolamento cross-tenant passaram; build limpo |
| 4 | Dashboard com dados fictícios | ✅ Concluído | KPIs, gráficos (Recharts), ranking de anúncios, tabela de campanhas, tema claro/escuro, responsivo | ✅ Banner "DEMONSTRAÇÃO" no painel; 16 testes passando; build e fluxo HTTP validados; zero chamadas à Meta |
| 5 | Módulo de IA | ✅ Concluído | Motor determinístico de insights, refinamento opcional via LLM com validação de números, chat com histórico e feedback, rate limit | ✅ 23 testes; fluxo HTTP validado (analyze → insights → chat → histórico); modo LLM só com `OPENAI_API_KEY`; dados demo rotulados |
| 6 | Integração Meta Ads | ⬜ A fazer | OAuth, sync, webhooks, criptografia de token | Conexão real somente com credenciais fornecidas |
| 7 | Otimizações | ⬜ A fazer | Propostas, aprovação, limites, histórico, rollback | Nenhuma alteração sem aprovação; audit log completo |
| 8 | Relatórios | ⬜ A fazer | Semanal/mensal + exportação PDF | Snapshot imutável; PDF com acentos corretos |
| 9 | Cobrança e planos | ⬜ A fazer | Planos, limites, gateway abstraído | Limites aplicados antes de ações caras |
| 10 | Testes e correções | ⬜ A fazer | Unit, integração, E2E, RLS, segurança | Cross-tenant testado; build limpo |

## Disciplina de entrega

Ao final de **cada** etapa:
1. Dizer o que foi desenvolvido.
2. Listar arquivos criados/modificados.
3. Dizer o que ainda falta (e o que depende de credenciais/infraestrutura externa).
4. Executar testes (`typecheck`, `build`, `test`) e reportar resultado real.
5. Não rotular dado fictício como dado real nem recurso planejado como implementado.
