# Deploy

Guia operacional do Shark Flow (Next.js 16 + Prisma 7 + PostgreSQL). Vale para Vercel e para VPS com Docker ou systemd. Este documento cobre apenas o que existe no projeto: monolito Next.js com route handlers, Prisma migrations e storage local de criativos.

## 1. Pré-requisitos

| Item | Versão | Observação |
|---|---|---|
| Node.js | `>= 26.0.0` | Declarado em `engines` no `package.json` |
| npm | `>= 11.0.0` | Scripts e lockfile (`package-lock.json`) |
| PostgreSQL | 16+ | O schema usa `provider = "postgresql"`; produção deve usar instância gerenciada (Neon/Supabase/RDS) |
| Disco persistente | — | Necessário para `storage/creatives` (ver seção 8) |

O build executa `prisma generate && next build` (`npm run build`). O start é `next start` (`npm start`), na porta `3000` por padrão.

## 2. Variáveis de ambiente

Nenhum valor é reproduzido aqui; consulte `.env.example` para os nomes completos e use os painéis de cada serviço para obtê-los.

**Obrigatórias em qualquer deploy**

| Variável | Uso |
|---|---|
| `DATABASE_URL` | Conexão PostgreSQL usada pelo Prisma em runtime e nas migrations |
| `BETTER_AUTH_SECRET` | Assinatura de sessão/cookies do better-auth e dos payloads do OAuth Meta (mínimo 32 caracteres) |
| `BETTER_AUTH_URL` | URL pública de auth (ex.: `https://SEU_DOMINIO`) |
| `NEXT_PUBLIC_APP_URL` | URL pública usada em redirects de checkout e convites |
| `NODE_ENV` | `production` no deploy |

**Recomendadas / condicionais**

| Variável | Quando é necessária |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | URL canônica de metadata, robots e sitemap |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Produção real: verificação de e-mail, reset de senha e convites. Sem SMTP os e-mails falham (em dev, `DEV_MAIL_FALLBACK=true` imprime links no console — nunca em produção) |
| `CRON_SECRET` | Se for usar os endpoints de cron (seção 7) |
| `META_APP_ID`, `META_APP_SECRET`, `META_OAUTH_REDIRECT_URI`, `META_WEBHOOK_VERIFY_TOKEN`, `TOKEN_ENCRYPTION_KEY` | Integração Meta Ads (seção 6) |
| `PAYMENT_PROVIDER` + chaves do gateway escolhido | Cobrança: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`; `ASAAS_API_KEY`, `ASAAS_ENV`, `ASAAS_WEBHOOK_TOKEN`; `MP_ACCESS_TOKEN`, `MP_PUBLIC_KEY`, `MP_WEBHOOK_SECRET`; `PAGARME_SECRET_KEY`, `PAGARME_PUBLIC_KEY`, `PAGARME_WEBHOOK_SECRET` |
| `GEMINI_API_KEY` (ou `OPENAI_API_KEY`) | IA com modelo real. Sem chave, a aplicação roda em modo determinístico explícito |
| `OPTIMIZATION_EXECUTION_ENABLED` | Mantenha `false` até a Meta aprovar `ads_management` e você optar por habilitar execução de otimizações |

Mantenha `DEV_MAIL_FALLBACK=false` e `DEMO_LOGIN_ENABLED=false` em produção.

## 3. Ordem de deploy

1. **Backup** do banco e do diretório `storage/` (seção 9).
2. `npm ci` com o lockfile do repositório.
3. `npm run db:deploy` (`prisma migrate deploy`) com a `DATABASE_URL` de produção.
4. `npm run build`.
5. `npm start` (ou reinicie o serviço/systemd).
6. Verifique `GET /api/health`.
7. Cadastre/atualize os webhooks nos painéis dos gateways e da Meta (seções 5 e 6).

Nunca rode `prisma migrate dev` em produção: ele pode resetar o banco. O comando de produção é sempre `prisma migrate deploy`.

## 4. Deploy na Vercel

1. Importe o repositório na Vercel e configure as variáveis de ambiente do projeto (seção 2).
2. Build command: `npm run build`; output do Next.js é detectado automaticamente.
3. Aponte um PostgreSQL gerenciado e rode `npm run db:deploy` no ambiente de produção antes do primeiro deploy (ou em um step de CI/CD).
4. **Limitações reais na Vercel**: o filesystem é efêmero e não compartilhado entre instâncias. Os uploads de criativos vão para `storage/creatives` no disco local, portanto **não persistem** na Vercel. Para usar a Vercel com upload de criativos seria necessário adaptar o storage para um serviço externo (não implementado). O rate limit, esse sim, funciona entre instâncias porque é armazenado no PostgreSQL.
5. Os endpoints de cron da aplicação exportam apenas `POST` com `Authorization: Bearer $CRON_SECRET`. O Vercel Cron dispara `GET`, então use um agendador externo (n8n, GitHub Actions, cron com `curl`) ou um cron próprio.

## 5. Deploy em VPS

### 5.1 Com systemd

```ini
# /etc/systemd/system/ai-traffic-manager.service
[Unit]
Description=Shark Flow
After=network.target postgresql.service

[Service]
Type=simple
User=atm
WorkingDirectory=/srv/ai-traffic-manager
EnvironmentFile=/srv/ai-traffic-manager/.env.production
ExecStart=/usr/bin/npm start
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Sequência: `npm ci` → `npm run db:deploy` → `npm run build` → `systemctl restart ai-traffic-manager`.

Coloque um reverse proxy (nginx/Caddy) com HTTPS na frente da porta 3000 e garanta que `BETTER_AUTH_URL`/`NEXT_PUBLIC_APP_URL` usem a URL pública. Se o proxy definir `X-Forwarded-For`, configure `TRUSTED_PROXIES` com o IP ou CIDR dele; sem isso, o Shark Flow ignora esse header por segurança.

### 5.2 Com Docker

O repositório não inclui Dockerfile; um exemplo mínimo compatível com o projeto:

```dockerfile
FROM node:26-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

```bash
docker build -t ai-traffic-manager .
docker run -d --name atm \
  --env-file .env.production \
  -p 3000:3000 \
  -v atm_creatives:/app/storage \
  ai-traffic-manager
```

Monte um volume persistente em `/app/storage` (criativos) e execute `npm run db:deploy` antes de subir a aplicação (por exemplo, em um container one-off com a mesma `DATABASE_URL`). O `.env` não deve ser embutido na imagem.

## 6. Meta OAuth e webhook

1. Crie um app do tipo **Business** em <https://developers.facebook.com/apps> e adicione o produto **Login do Facebook**.
2. Em **Configurações básicas**, cadastre o domínio do app e a política de privacidade.
3. Em **Login do Facebook → Configurações OAuth**, adicione o redirect URI:
   `https://SEU_DOMINIO/api/integrations/meta/oauth/callback`
   (o mesmo valor de `META_OAUTH_REDIRECT_URI`).
4. Configure `META_APP_ID`, `META_APP_SECRET`, `META_OAUTH_REDIRECT_URI` e `META_WEBHOOK_VERIFY_TOKEN`.
5. Gere `TOKEN_ENCRYPTION_KEY` com 32 bytes em base64:
   `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`
6. Webhook: cadastre `https://SEU_DOMINIO/api/integrations/meta/webhook`. A verificação (`GET`) exige `hub.verify_token` igual a `META_WEBHOOK_VERIFY_TOKEN`; o `POST` é validado pela assinatura `X-Hub-Signature` (HMAC-SHA1 com `META_APP_SECRET`).
7. Escopos: `ads_read` é obrigatório para salvar a conexão; `ads_management` só é útil para executar otimizações e depende de revisão da Meta.

Sem essas credenciais a integração responde 503 explicitamente — não há conexão simulada.

## 7. Cron

Dois endpoints protegidos por `Authorization: Bearer $CRON_SECRET`:

| Endpoint | Método | Função |
|---|---|---|
| `/api/cron/reports` | `POST` | Gera relatórios semanais/mensais devidos |
| `/api/cron/retention` | `POST` | Expurga histórico de chat conforme o plano e auditoria com mais de 365 dias |

Exemplo com `curl`:

```bash
curl -X POST https://SEU_DOMINIO/api/cron/reports \
  -H "Authorization: Bearer $CRON_SECRET"
```

Sugestão de agenda: relatórios 1× ao dia pela manhã e retenção 1× ao dia à madrugada. Sem `CRON_SECRET` configurado, os endpoints respondem 401.

## 8. Storage de criativos

- Os uploads vão para `storage/creatives/` (relativo ao diretório de trabalho; `storage/` está no `.gitignore`).
- Limites atuais: 25 MB por arquivo e 200 MB totais por organização; apenas vídeos `mp4`, `mov` e `webm` validados por extensão, MIME e magic bytes.
- O diretório precisa estar em volume persistente (VPS/Docker) e entra no backup junto com o banco.
- Não há adaptador para S3/GCS no projeto; na Vercel os criativos enviados não sobrevivem a um novo deploy/instância.

## 9. Backup e restore do PostgreSQL

**Backup (custom format, comprimido):**

```bash
pg_dump "$DATABASE_URL" --format=custom --file=atm-$(date +%F).dump
```

Agende diariamente (cron/tarefa do provedor), retenha pelo menos 7–30 dias e guarde fora do servidor da aplicação. Inclua `storage/creatives` no mesmo esquema de backup.

**Restore:**

```bash
# 1. Pare a aplicação (evita escrita durante o restore).
# 2. Restaure em um banco vazio (ou use --clean --if-exists com consciência do risco).
pg_restore --dbname="$DATABASE_URL" --clean --if-exists --no-owner atm-2026-01-01.dump
# 3. Se o dump for anterior a novas migrations, aplique as pendentes:
npm run db:deploy
# 4. Suba a aplicação e valide /api/health.
```

Teste o restore periodicamente em um banco separado. O dump não contém os arquivos de criativos: eles precisam ser restaurados do backup do `storage/`.
