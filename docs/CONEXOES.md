# Como conectar Stripe, Meta Ads e IA

Todas as chaves ficam **apenas no `.env` do servidor**. Nunca use `NEXT_PUBLIC_` para segredos.

## 1. Stripe (pagamentos e assinaturas)

1. Crie uma conta em https://dashboard.stripe.com e entre no **modo de teste**.
2. Em **Developers → API keys**, copie a **secret key** (`sk_test_...`).
3. Instale a CLI do Stripe e autentique:
   ```bash
   npm i -g stripe
   stripe login
   ```
4. Deixe o servidor rodando e inicie o túnel de webhooks em outro terminal:
   ```bash
   stripe listen --forward-to localhost:3000/api/billing/webhook
   ```
   A CLI mostra um `whsec_...` — copie esse valor.
5. Preencha o `.env`:
   ```env
   STRIPE_SECRET_KEY="sk_test_..."
   STRIPE_WEBHOOK_SECRET="whsec_..."
   NEXT_PUBLIC_APP_URL="http://localhost:3000"
   ```
6. Reinicie o servidor. Confira:
   - `GET /api/billing/config` → `configured: true`
   - trocar plano em Configurações abre o checkout do Stripe.
7. Eventos necessários no webhook: `checkout.session.completed`,
   `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`.

Em produção, use `https://SEU_DOMINIO` em `NEXT_PUBLIC_APP_URL` e cadastre o webhook no painel do Stripe com a secret key de produção (`sk_live_...`). Os preços são enviados pelo backend em BRL — não é preciso criar produtos manualmente.

## 2. Meta Ads (OAuth oficial)

1. Acesse https://developers.facebook.com/apps e crie um app do tipo **Business**.
2. Adicione o produto **Login do Facebook**.
3. Em **Configurações básicas**, cadastre o domínio do app.
4. Em **Login do Facebook → Configurações OAuth**, adicione o URI de redirecionamento:
   ```
   http://localhost:3000/api/integrations/meta/oauth/callback
   ```
   Em produção: `https://SEU_DOMINIO/api/integrations/meta/oauth/callback`.
5. Copie **App ID** e **App Secret**.
6. Gere uma chave de criptografia de 32 bytes:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```
7. Preencha o `.env`:
   ```env
   META_APP_ID="..."
   META_APP_SECRET="..."
   META_OAUTH_REDIRECT_URI="http://localhost:3000/api/integrations/meta/oauth/callback"
   META_WEBHOOK_VERIFY_TOKEN="um-token-longo-aleatorio"
   TOKEN_ENCRYPTION_KEY="cole-aqui-a-chave-de-32-bytes-em-base64"
   ```
8. Reinicie e clique em **Conectar conta** em Configurações → Integração com Meta Ads.
9. Escopos: `ads_read` para leitura; `ads_management` apenas se quiser executar otimizações (exige revisão da Meta). Tokens são cifrados no servidor.

Sem essas credenciais a interface avisa que a integração não está configurada — não criamos conexão simulada.

## 3. IA (Gemini gratuito)

1. Acesse https://aistudio.google.com/app/apikey e crie uma chave de API.
2. Preencha o `.env`:
   ```env
   AI_PROVIDER="google"
   GEMINI_API_KEY="..."
   GEMINI_MODEL="gemini-3.5-flash-lite"
   ```
3. Reinicie o servidor. A IA passa a responder pelo modelo real; sem chave, o sistema usa respostas determinísticas por regras e a interface informa isso.

Para trocar de modelo no futuro, mude `AI_PROVIDER`, `OPENAI_API_KEY`/`AI_MODEL` ou o `GEMINI_MODEL` — a camada de chamada está centralizada em `src/server/ai/analysis.ts` e `src/server/ai/campaign-builder.ts`.

## 4. E-mail (notificações de cancelamento)

```env
SMTP_HOST="smtp.seuprovedor.com"
SMTP_PORT="587"
SMTP_USER="..."
SMTP_PASS="..."
EMAIL_FROM="AI Traffic Manager <contato@seudominio.com>"
```

Sem SMTP, as mensagens de e-mail aparecem apenas na interface; em dev o link pode ser impresso no console com `DEV_MAIL_FALLBACK="true"`.

## Ordem recomendada
Banco → autenticação → IA → Meta Ads → Stripe → e-mail → domínio/produção.

O diagnóstico completo está em `docs/DIAGNOSTICO.md`.
