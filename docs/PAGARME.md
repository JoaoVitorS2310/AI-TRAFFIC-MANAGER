# Pagar.me — gateway de pagamento

O projeto suporta **dois gateways**. O seletor é `PAYMENT_PROVIDER` no `.env`:

```env
PAYMENT_PROVIDER="pagarme"   # ou "stripe"
PAGARME_SECRET_KEY="sk_..."  # somente no servidor
PAGARME_PUBLIC_KEY="pk_..."  # usada no navegador para tokenizar o cartão
PAGARME_WEBHOOK_SECRET="..."  # opcional; o webhook também consulta a API para validar
```

## Configuração na conta Pagar.me
1. Crie conta em `dashboard.pagar.me` e pegue as chaves no modo **teste**.
2. Configure o webhook para `https://SEU_DOMINIO/api/billing/pagarme/webhook` com os eventos:
   - `subscription.created`, `subscription.updated`, `subscription.canceled`
   - `invoice.paid`, `invoice.payment_failed`
   - `charge.paid`, `charge.payment_failed`
3. O webhook não confia apenas no corpo: ele busca a assinatura na API com a chave secreta antes de atualizar o banco.

## Como funciona no checkout líquido
- Os campos do cartão continuam sendo os nossos (visual líquido).
- O cartão é enviado diretamente para `POST https://api.pagar.me/core/v5/tokens?appId=PK` com a **chave pública** — a secret key nunca vai ao navegador.
- O token gerado vai para `/api/billing/pagarme/subscribe`, que cria cliente, plano e assinatura recorrente em BRL.
- Mensal: `interval: month`. Anual: `interval: year` com o valor com desconto cobrado de uma vez.
- O status local da assinatura é sincronizado pelo webhook e pela resposta da criação.

## Atenção de conformidade
Como os dados do cartão passam pelo nosso frontend antes da tokenização, a conformidade é **SAQ A-EP**. Não armazene número, CVC ou validade em banco, log ou auditoria — apenas o token e os últimos dígitos retornados pelo gateway.
