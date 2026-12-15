# Consolidação das auditorias — reformulação Shark Flow

Data: 14/12/2026. Este documento consolida três auditorias independentes (funcional/técnica, UX/UI e segurança), feitas antes da Fase 1.

## 1. Decisões do CEO

| Entrega | Decisão | Responsável | Motivo |
|---|---|---|---|
| Auditoria funcional e técnica | **APROVADO** | PM | Inventário completo de auth, DB, integrações, rotas e lacunas; preserva o que existe. |
| Auditoria UX/UI | **APROVADO com ressalvas** | UX/UI | Mapa acionável; itens P1 de contraste corrigidos antes da Fase 1. |
| Auditoria de segurança | **REFAZER → APROVADO após correção** | Backend/Segurança | A1 (bypass de rate limit por XFF forjado) corrigido e retestado. |
| Muse/Instagram | **APROVADO com restrição** | CEO | Muse é modelo de IA; dados do Instagram vêm apenas da Instagram Graph API. |
| Plano por fases | **APROVADO** | CEO | Usuário escolheu entrega por fases com aprovação. |

## 2. Estado real do projeto (antes da Fase 1)

### Preservar obrigatoriamente

- better-auth + organizações + membership no banco + RBAC negando por padrão.
- Multi-tenant por `organizationId`; nenhum ID externo da Meta como PK.
- Tokens Meta cifrados AES-256-GCM; OAuth PKCE/state/cookie assinado.
- Human-in-the-loop: frases exatas, travamento otimista, publicação pausada e auditoria.
- Validação de números da IA: cifra fora da evidência cai no modo determinístico.
- Sync Meta real já implementado (`MetricDaily`, `GeoMetricDaily`, `source: META`).
- Relatórios com snapshot imutável e PDF.
- Cotas por plano, limites de orçamento, webhooks assinados/idempotentes.
- LGPD: export, delete, retenção, consentimento de IA, opt-in WhatsApp.
- Acessibilidade existente: skip link, focus trap, `aria-current`, gráficos com `role=img`, glossário.

### Duplicações a fundir

| Antes | Destino |
|---|---|
| `OwnerDashboard` e `ProDashboard` | Um único "Resumo do seu negócio" com densidade por perfil. |
| `/analytics`, `/campaigns`, `/dashboard` com dados demo | Uma fonte real: `getAnalyticsContext()`; demo só rotulada. |
| `/ai/ajustes` e `/optimizations` | Prévia antes→depois dentro da proposta. |
| Vários motores demo | Um único gerador rotulado. |
| Múltiplos `response.json()` soltos | `requestJson()` centralizado. |
| Rotas "novas" que redirecionam para antigas | Escolher canonicidade e manter aliases 308. |

### Lacunas confirmadas

- Nenhuma integração Instagram Graph: faltam modelo, OAuth, sync, insights e webhooks.
- Nenhuma análise de concorrentes além de material colado manualmente.
- Tendências e público com dados ilustrativos, não reais.
- Automação de comentários inexistente.
- Assinatura de IA dividida entre chat, wizard e ajustes.
- Dashboard não consome métricas reais já persistidas.
- Notificações WhatsApp enviam só código de verificação; faltam事件 de saldo/campanha.
- Sem política de privacidade, RLS e 2FA.

## 3. Achados de segurança e status

| ID | Achado | Status |
|---|---|---|
| A1 | Bypass do rate limit via `X-Forwarded-For` forjado | **CORRIGIDO**: IP confiável só com `TRUSTED_PROXIES`; fallback `unknown`; teste de reteste |
| A2 | Consentimento de IA apenas client-side | Aberto — Fase 3 |
| A3 | Apagamento LGPD incompleto e arquivos em disco | Aberto — Fase 4 |
| A4 | Opt-out WhatsApp retém telefone | Aberto — Fase 4 |
| A5 | Sem política de privacidade | Aberto — Fase 4 |
| A6–A10 | Menores (webhook token, cache de vídeo, rel, logs, Origin) | Aberto — Fase 4 |

**Parecer atual:** favorável para iniciar Fase 1 com ressalvas; nenhuma escrita real em Instagram/Meta habilitada.

## 4. Fase 1 — escopo aprovado

1. Shell minimalista com 5 grupos e topbar enxuta.
2. Dashboard de três blocos: Resumo, Insights da IA, Atenção.
3. Sem métricas demo como padrão: se não há fonte real, mostrar `—` e "Aguardando dados da conta Meta".
4. Páginas vazias honestas para Público, Inteligência do Instagram e Automação de comentários.
5. Contraste P1 corrigido: `ai-text`, bordas de input e placeholder.
6. Foco no `<h1>` após troca de rota.
7. Preservar rotas antigas; aliases não removidos.

## 5. Fora da Fase 1

- Instagram Graph real e modelos novos (Fase 2).
- Webhooks/automação de comentários (Fase 3).
- Onboarding novo e relatórios inteligentes (Fase 4).
- RLS, 2FA, política de privacidade, apagamento completo (Fase 4).
