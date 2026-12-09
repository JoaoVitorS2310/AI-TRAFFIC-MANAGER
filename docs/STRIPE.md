# Stripe — assinaturas em BRL

## Preços (definidos no servidor)

| Plano | Código | Valor mensal |
|---|---|---|
| Básico | `BASIC` | R$ 49,99 |
| Profissional | `PRO` | R$ 79,99 |
| Premium | `PREMIUM` | R$ 139,99 |

Os valores vivem em `src/lib/plans/catalog.ts` (`priceCents`) e são enviados ao Stripe como
`price_data` com `currency: "brl"` e recorrência mensal. Nenhum preço é aceito do navegador.

## Configuração

1. Crie um projeto no Stripe e pegue as chaves de teste.
2. Preencha no `.env`:

```env
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

3. Registre o endpoint `http://localhost:3000/api/billing/webhook` (em produção, use HTTPS) com os eventos:

- `checkout.session.completed`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_failed`

4. Para testar localmente, use `stripe listen --forward-to localhost:3000/api/billing/webhook` e
   copie o `whsec_` mostrado no terminal.

## Fluxo

1. O usuário autorizado (`BILLING_MANAGE`, owner) chama `POST /api/billing/checkout` com
   `planCode` e `returnTo` (`/settings` ou `/boas-vindas`).
2. A API cria uma Checkout Session em modo `subscription` e devolve a URL do Stripe.
3. Após o pagamento, o Stripe envia o webhook assinado. A rota lê o corpo bruto, verifica a
   assinatura e atualiza `Subscription` (plano, status, customer, subscription e fim do período).
4. Eventos repetidos são ignorados via `AuditLog` com `action: "STRIPE_WEBHOOK"` e `entityId` igual
   ao ID do evento.
5. `POST /api/billing/portal` abre o portal do Stripe para cancelar ou trocar pagamento.

Enquanto `STRIPE_SECRET_KEY` estiver vazia, `GET /api/billing/config` devolve `configured: false`,
o checkout responde 503 e a seleção de plano funciona apenas como demonstração local.

## Recursos exclusivos do Premium

- Execução de otimizações aprovadas (além de `OPTIMIZATION_EXECUTION_ENABLED=true`, aprovação e permissão `ads_management`).
- Relatórios sem cota mensal (Básico: 4; Profissional: 20).
- Histórico de conversas ilimitado (Básico: 7 dias; Profissional: 30 dias).
