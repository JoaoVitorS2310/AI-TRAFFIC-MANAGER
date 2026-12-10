# Asaas — gateway de pagamento

O Asaas aceita conta de **pessoa física (CPF)** e mantém o checkout líquido da plataforma.

## Configuração
1. Crie sua conta no Asaas (CPF é suficiente). Use o **Sandbox** para testar.
2. Em **Integrações → API**, gere uma chave de API (`$aact_...` ou similar) e copie.
3. No `.env`:
   ```env
   PAYMENT_PROVIDER="asaas"
   ASAAS_API_KEY="sua-chave-de-api"
   ASAAS_ENV="sandbox"   # use "production" só depois que a conta estiver aprovada
   ASAAS_WEBHOOK_TOKEN="token-opcional"
   ```
4. Cadastre o webhook em **Configurações → Webhooks**:
   ```
   https://SEU_DOMINIO/api/billing/asaas/webhook
   ```
   Eventos: `SUBSCRIPTION_CREATED`, `SUBSCRIPTION_UPDATED`, `SUBSCRIPTION_CANCELED`, `PAYMENT_CONFIRMED`, `PAYMENT_OVERDUE`.

## Fluxo do checkout líquido
- O cartão é tokenizado no **backend** via `POST /v3/creditCard/tokenizeCreditCard` com a chave de API (a tokenização em produção depende de habilitação da funcionalidade pela Asaas; no Sandbox funciona).
- O formulário pede CPF, CEP, número do endereço e telefone com DDD — dados obrigatórios pelo Asaas para tokenizar cartão.
- A assinatura é criada em `POST /v3/subscriptions/` com `billingType: CREDIT_CARD`, ciclo `MONTHLY` ou `YEARLY` (12 meses cobrados de uma vez no anual) e valor em BRL.
- Webhook consulta `GET /v3/subscriptions/{id}` antes de atualizar plano/status.
- Cancelamento usa `DELETE /v3/subscriptions/{id}`.

## Segurança
A chave de API fica só no servidor. Número, CVC e validade não são gravados em banco ou log — apenas o `creditCardToken`. Como os campos são nossos, a conformidade é **SAQ A-EP**.
