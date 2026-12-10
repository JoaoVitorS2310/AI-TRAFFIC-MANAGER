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
   ASAAS_WEBHOOK_TOKEN="token-obrigatorio-cadastre-o-mesmo-no-painel"
   ```
4. Cadastre o webhook em **Configurações → Webhooks**:
   ```
   https://SEU_DOMINIO/api/billing/asaas/webhook
   ```
   Eventos: `SUBSCRIPTION_CREATED`, `SUBSCRIPTION_UPDATED`, `SUBSCRIPTION_CANCELED`, `PAYMENT_CONFIRMED`, `PAYMENT_OVERDUE`.
   No campo **Token**, informe exatamente o mesmo valor de `ASAAS_WEBHOOK_TOKEN` — o endpoint responde 401 sem ele.

## Fluxo do checkout líquido
- O cartão é tokenizado no **backend** via `POST /v3/creditCard/tokenizeCreditCard` com a chave de API (a tokenização em produção depende de habilitação da funcionalidade pela Asaas; no Sandbox funciona).
- O formulário pede CPF, CEP, número do endereço e telefone com DDD — dados obrigatórios pelo Asaas para tokenizar cartão.
- A assinatura é criada em `POST /v3/subscriptions/` com `billingType: CREDIT_CARD` e ciclo `MONTHLY`. No plano anual, o valor com desconto é dividido em 12 parcelas mensais e há fidelidade de 12 meses.
- Webhook consulta `GET /v3/subscriptions/{id}` antes de atualizar plano/status.
- Cancelamento usa `DELETE /v3/subscriptions/{id}`.

## Como testar no Sandbox

1. Acesse `http://localhost:3000`, entre (demo: `demo@atm.local` / `Demo@12345`) e vá em **Escolher plano** → `/pagamento?plano=BASIC`.
2. Preencha os dados do titular com informações **fictícias**:
   - Nome: `Cliente Teste`
   - CPF válido de teste: `123.456.789-09`
   - CEP: `01310-100` (o Asaas valida o CEP na base dos Correios; `74000-000` é recusado)
   - Número: `123`
   - Telefone: `(62) 99999-0000`
3. Use um dos cartões de teste oficiais do Asaas (documentação: *Testando pagamento com cartão de crédito*):

   | Cenário | Bandeira | Número |
   | --- | --- | --- |
   | Aprovação | Visa | `4539 6560 4839 2220` |
   | Aprovação | Mastercard | `5263 8372 5327 8275` |
   | Aprovação | Amex | `3471 756966 23141` |
   | Aprovação | Discover | `6011 6650 7493 0565` |
   | Recusa | Mastercard | `5184019740373151` |
   | Recusa | Visa | `4916561358240741` |

   Validade: qualquer data futura (ex.: `12/2030`). CVC: fictício (3 dígitos para Visa/Mastercard/Discover, 4 para Amex).
4. Confirme o pagamento. O plano é liberado no site; no painel Sandbox do Asaas aparece a assinatura em **Assinaturas**.
5. Para testar a recusa, repita com um dos cartões de recusa — o checkout deve exibir a mensagem de erro e **não** liberar o plano.

> Em ambiente local o webhook não é entregue pelo Asaas (localhost não é público). Isso é esperado: a liberação acontece na criação da assinatura e o webhook só sincroniza o status depois.

Se a tokenização falhar, habilite o recurso no Sandbox em **Menu do usuário → Minha conta → Configurações** (*tokenização de cartão* / *cobranças recorrentes*). Recursos habilitados no Sandbox **não** são ativados automaticamente em Produção.

## Segurança
A chave de API fica só no servidor. Número, CVC e validade não são gravados em banco ou log — apenas o `creditCardToken`. Como os campos são nossos, a conformidade é **SAQ A-EP**.
