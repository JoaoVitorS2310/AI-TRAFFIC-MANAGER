# Segurança

Modelo de segurança **atual** do AI Traffic Manager, baseado no código deste repositório. Não descreve intenções futuras como se já estivessem implementadas.

## 1. Autenticação (better-auth)

- E-mail/senha via **better-auth 1.7.30** com o plugin `organization`; sessões, contas e verificações ficam no PostgreSQL (tabelas `User`, `Session`, `Account`, `Verification`).
- Política de senha: mínimo de 8 caracteres (**recomendado 12+**), máximo de 128, aplicada em cadastro, reset e troca (`src/server/auth/auth.ts`).
- Verificação de e-mail é enviada no cadastro. O login não exige verificação, mas **criar organização e aceitar convite exigem** `emailVerified`.
- Sessão com `activeOrganizationId`; cache de cookie curto (60 s) para reduzir leituras sem deixar revogação pendurada.
- Rate limit do better-auth habilitado com storage customizado no banco (ver seção 5): regra global de 100 requisições/10 s; regras específicas para `/sign-in/email` (20/60 s), `/sign-up/email` (10/60 s) e `/request-password-reset` (10/60 s). Um hook adicional limita a **5 tentativas por 15 minutos** por IP + e-mail (e-mail hasheado com SHA-256 na chave), com backoff progressivo.
- Rotas privadas de UI são checadas no proxy (`src/proxy.ts`) apenas quanto à existência de sessão; autorização real de tenant acontece depois (seção 3).

## 2. RBAC por organização

- Papéis do plugin `organization`: `owner`, `admin`, `member`, `viewer` (enum `Role` no schema).
- `requireTenant()`/`getTenantFromRequest()` carregam a sessão e conferem **membership no banco** (`Member`), não apenas o cookie: sessão sozinha não autoriza dados.
- Ações sensíveis usam `requirePermission(organizationId, userId, permission)` com um mapa de permissões por papel (`src/server/auth/permissions.ts`). Aprovação/rollback de otimizações, cobrança e convites exigem papéis elevados.

## 3. Isolamento por tenant (camada de aplicação)

- Toda tabela de domínio carrega `organizationId`, e os repositórios/serviços injetam esse filtro nas queries.
- Relações filhas também guardam `organizationId` para evitar join cross-tenant; IDs externos da Meta têm unicidade por conta, nunca são chave primária interna.
- O isolamento depende do código da aplicação. **Não há Row Level Security (RLS) aplicada no PostgreSQL** hoje (ver limitações).

## 4. Tokens da Meta (AES-256-GCM)

- Tokens de acesso/refresh são cifrados em repouso com **AES-256-GCM**, IV aleatório de 12 bytes por registro e auth tag; formato `iv.tag.ciphertext` em base64 (`src/server/integrations/meta/crypto.ts`).
- A chave vem de `TOKEN_ENCRYPTION_KEY` em base64 e precisa ter exatamente 32 bytes; sem ela a operação falha explicitamente.
- OAuth usa `state` opaco + PKCE. O cookie de fluxo é assinado com HMAC-SHA256 usando `BETTER_AUTH_SECRET`, `httpOnly`, `sameSite=lax`, `secure` em produção, caminho restrito e validade de 10 minutos.
- Token nunca deve ir para logs, frontend ou mensagens de erro; a conexão é sempre escopada à organização.

## 5. Rate limit no banco

- Backend compartilhado em `RateLimitCounter` (PostgreSQL): incremento atômico em transação, janela fixa, válido entre múltiplas instâncias (`src/server/lib/rate-limit.ts`).
- Padrão **fail-closed** para rotas sensíveis (auth, IA, OAuth): se o banco falhar, a requisição é negada. Rotas não sensíveis podem optar por `fail-open`.
- Há backoff exponencial opcional em bloqueios repetidos e um espelho local em memória apenas como fallback/compatibilidade síncrona.
- Contadores com mais de 24 h são podados; usado em auth, IA, OAuth Meta, upload e leitura de criativos.

## 6. Webhooks assinados

| Origem | Endpoint | Verificação |
|---|---|---|
| Meta | `/api/integrations/meta/webhook` | `GET` valida `hub.verify_token`; `POST` valida `X-Hub-Signature` (HMAC-SHA1 com `META_APP_SECRET`, comparação `timingSafeEqual`) |
| Stripe | `/api/billing/webhook` | `stripe-signature` via SDK + `STRIPE_WEBHOOK_SECRET` |
| Asaas | `/api/billing/asaas/webhook` | Token do header comparado com `ASAAS_WEBHOOK_TOKEN` |
| Mercado Pago | `/api/billing/mercadopago/webhook` | `x-signature` HMAC-SHA256 com `MP_WEBHOOK_SECRET` |
| Pagar.me | `/api/billing/pagarme/webhook` | Segredo do webhook quando configurado + nova consulta à API antes de atualizar |

Os gateways de cobrança também consultam o estado real na API antes de alterar plano/status, e eventos processados são registrados para idempotência (`ProcessedWebhookEvent` e/ou `AuditLog`).

## 7. Execução de otimizações desligada por flag

- `OPTIMIZATION_EXECUTION_ENABLED` tem padrão **`false`**: propostas podem ser geradas, mas não aplicadas na Meta.
- Mesmo habilitada, a execução exige proposta `APPROVED` por `owner`/`admin`, checagem de limites, escopo `ads_management` aprovado pela Meta, registro em `AuditLog` e payload de rollback.
- A IA nunca executa alterações diretamente a partir do chat; ela apenas cria propostas `PENDING`.

## 8. Outras proteções presentes

- CSP com nonce por requisição no proxy (`script-src` com nonce/strict-dynamic, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`).
- Upload de criativos valida extensão + MIME declarado + magic bytes, grava fora de `public/`, com nome aleatório e cota por organização.
- Ações mutantes passam por validação Zod, sessão, permissão, `organizationId` e auditoria.
- `.env` e `.env.local` estão no `.gitignore`; segredos ficam apenas no servidor.

## 9. Limitações conhecidas

1. **Sem RLS no PostgreSQL.** O isolamento é só de aplicação; um bug de query ou credencial de banco comprometida expõe todos os tenants. É a lacuna mais relevante para escalar.
2. **Sem 2FA.** Há um `TODO` explícito em `auth.ts` para TOTP de owner/admin; o schema ainda não tem tabela de dois fatores.
3. **Storage local de criativos.** Arquivos ficam no disco da instância, sem criptografia em repouso, sem URLs assinadas e sem replicação; na Vercel não persistem.
4. **Rate limit de janela fixa** (não token bucket), com espelho local de processo único como fallback; em falha de banco o comportamento depende do modo da rota.
5. **Webhook da Meta usa HMAC-SHA1**, exigido pelo protocolo da Meta; não é escolha do projeto.
6. **Sem WAF/anti-DDoS próprio.** Proteção de borda depende do provedor/hosting.
7. **Segredos em variáveis de ambiente**, sem KMS ou rotação automatizada.
8. **CSP permite `style-src 'unsafe-inline'`** por causa de estilos inline de React/Framer Motion (decisão documentada no proxy).
9. `DEV_MAIL_FALLBACK` e `DEMO_LOGIN_ENABLED` existem para desenvolvimento; habilitá-los em produção anula garantias de verificação e acesso.

## 10. Recomendações

- Aplicar **RLS** por `organizationId` com role de banco dedicada (não-superusuário) e testes de vazamento cross-tenant.
- Adicionar **2FA (TOTP)** para `owner`/`admin` e revogação de sessões em massa.
- Migrar criativos para object storage com criptografia, URLs assinadas e ciclo de vida.
- Usar KMS/secret manager, separar segredos por ambiente e rotacionar `BETTER_AUTH_SECRET`/`TOKEN_ENCRYPTION_KEY` com plano de re-cifragem.
- Exigir TLS no Postgres, rede restrita, usuário de banco com menor privilégio e backups criptografados com restore testado.
- Manter `OPTIMIZATION_EXECUTION_ENABLED=false` até aprovação da Meta e revisão de limites; solicitar apenas os escopos necessários.
- Monitorar `AuditLog`, falhas de webhook e bloqueios de rate limit; alertar sobre picos de 401/429.
- Manter dependências auditadas (`npm audit`, Dependabot) e o lockfile versionado.
- Revisar a CSP para remover `unsafe-inline` de estilos quando a UI permitir.
