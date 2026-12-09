# Mercado Pago — gateway de pagamento

O Mercado Pago aceita conta de **pessoa física (CPF)**, diferente do Pagar.me/Stone.

## Configuração
1. Crie sua conta em `mercadopago.com.br` (CPF é suficiente).
2. Acesse `developers.mercadopago.com.br` → **Suas integrações** → crie uma aplicação.
3. Em **Credenciais**, copie as de **teste**:
   - `Access Token` → `MP_ACCESS_TOKEN`
   - `Public Key` → `MP_PUBLIC_KEY`
4. No `.env`:
   ```env
   PAYMENT_PROVIDER="mercadopago"
   MP_ACCESS_TOKEN="TEST-..."
   MP_PUBLIC_KEY="TEST-..."
   ```
5. Cadastre o webhook em Suas integrações → Webhooks:
   ```
   https://SEU_DOMINIO/api/billing/mercadopago/webhook
   ```
   Evento: `subscription_preapproval` (e, se disponível, `subscription_preapproval_updated`).

## Fluxo do checkout líquido
- O cartão é tokenizado no navegador com o SDK `https://sdk.mercadopago.com/js/v2` e a **Public Key**; o Access Token fica só no servidor.
- O formulário pede **CPF do titular** — exigência do Mercado Pago para tokenizar cartão no Brasil.
- O backend cria a assinatura em `POST /preapproval` com recorrência mensal ou anual (12 meses, cobrado uma vez) em BRL.
- O webhook consulta `GET /preapproval/{id}` antes de atualizar plano/status — não confia apenas no corpo da notificação.
- Cancelamento usa `PUT /preapproval/{id}` com status `cancelled`.

## Segurança
Número, CVC e validade não são gravados em banco nem log — apenas o token. Como os campos são nossos, a conformidade é **SAQ A-EP**.
