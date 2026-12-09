# Diagnóstico técnico da plataforma

## 1. Já implementado (código)
- Autenticação, organizações, membros e permissões.
- Onboarding com perfil (`manager` / `beginner`), organização, conexão Meta, plano e perfil da empresa.
- Planos Básico/Profissional/Premium com preços em BRL e limites crescentes, validados no backend.
- Stripe: checkout, portal, webhook com deduplicação, sincronização de assinatura e auditoria.
- Cotas mensais de IA e de otimização aplicadas por `AuditLog` (`src/server/billing/usage.ts`).
- Cancelamento com motivos, aviso de 30 dias, oferta de 15% e status `CANCELED` com `currentPeriodEnd`.
- OAuth oficial da Meta com tokens cifrados (AES-256-GCM), sincronização e webhook de revogação.
- Configurações com troca de plano direta para `/pagamento`, token manual opcional, trocar token, desconectar e tutorial.
- IA com Gemini (camada gratuita) e fallback determinístico, com arquitetura trocável por provedor (`AI_PROVIDER`).
- Analytics com período livre (data de criação da conta até hoje), 3/6 meses e gráficos.
- Central de Campanhas: conversa com IA, análise de referências coladas, roteiros de vídeo e upload de vídeo.
- Dashboard em identidade nova (“Midnight signal”) com motion orquestrada e responsividade.

## 2. Parcialmente implementado
- **Meta Ads Library**: não há acesso automático — exige login/permissões da Meta. A plataforma abre a biblioteca e analisa apenas material informado pelo usuário, sem afirmar vendas/conversão por anúncio ativo.
- **Troca de plano**: funciona, mas a cobrança real depende de `STRIPE_SECRET_KEY`. Sem chave, `/pagamento` ativa o plano em modo demonstração (sem cobrança).
- **Execução de otimizações**: proposição e aprovação funcionam; a execução real está desligada por segurança.
- **E-mail de notificação**: mensagem implementada na interface; envio real depende de SMTP.

## 3. Ainda depende de você
### Contas
- Stripe (conta e painel).
- Meta for Developers (app com Login do Facebook).
- Google AI Studio (chave Gemini) — ou OpenAI, se preferir.
- Provedor de e-mail SMTP.
- Hosting com domínio para produção.

### Chaves / variáveis
`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `META_APP_ID`, `META_APP_SECRET`,
`META_OAUTH_REDIRECT_URI`, `META_WEBHOOK_VERIFY_TOKEN`, `TOKEN_ENCRYPTION_KEY`
(32 bytes em base64), `GEMINI_API_KEY`, `OPENAI_API_KEY` (opcional), `SMTP_HOST`,
`SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`, `NEXT_PUBLIC_APP_URL`, `CRON_SECRET`.

### Configurações manuais
- Os preços R$ 49,99 / 79,99 / 139,99 são enviados como `price_data` pelo backend; não é preciso criar produtos no painel do Stripe.
- Registrar webhook `https://SEU_DOMINIO/api/billing/webhook` com os eventos de checkout, assinatura e falha de pagamento.
- No app Meta: domínio, URI de redirect, escopos `ads_read` e (se desejar execução) `ads_management`.
- Registrar webhook da Meta e token de verificação.
- Publicar o build de produção e apontar o domínio.

### Custos
- Stripe: taxa por transação (sem mensalidade obrigatória).
- Gemini: camada gratuita com cotas; pago acima dela.
- Meta Graph API: leitura gratuita dentro dos limites; políticas de uso se aplicam.
- Hospedagem, domínio e SMTP: conforme o fornecedor.

## 4. Flag `OPTIMIZATION_EXECUTION_ENABLED`
Definida em `src/lib/env.ts`, default `false`. Ela é um **interruptor de segurança**: mesmo com usuário
aprovando e plano Premium, `applyProposal` exige (1) flag `true`, (2) `allowAutoExecution` do plano,
(3) conexão Meta ativa com escopo `ads_management`. Mantida `false` porque não há app Meta configurado
nem consentimento `ads_management` — ativar agora faria chamadas de escrita falharem e poderia violar
políticas da Meta. Para ativar com segurança: configurar o app Meta, obter `ads_management` aprovado no
Login Review, confirmar Premium ativo e só então trocar a flag para `true`.

## 5. O que pode ser feito sem custo
- Gemini grátis (com fallback), Meta Ads Library manual, geração de roteiros, upload de vídeo,
  analytics, cotas, auth e interface — tudo já implementado no código.
