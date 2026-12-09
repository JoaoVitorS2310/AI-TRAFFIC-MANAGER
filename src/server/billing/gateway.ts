import { getServerEnv } from "@/lib/env";
import { getPlan } from "@/lib/plans/catalog";
import type { PlanCode } from "@/lib/plans/limits";
import { getStripe } from "./stripe";

export type CheckoutInput = {
  organizationId: string;
  userId: string;
  planCode: PlanCode;
  /** Mensal cobra o valor do mês; anual cobra 12 meses de uma vez com desconto. */
  cycle: "monthly" | "annual";
  successUrl: string;
  cancelUrl: string;
  customerEmail?: string;
};

export interface PaymentGateway {
  readonly configured: boolean;
  createCheckoutSession(input: CheckoutInput): Promise<{ url: string }>;
  createEmbeddedCheckout(input: CheckoutInput): Promise<{ clientSecret: string }>;
}

/** Usado quando não há chave Stripe: falha de forma explícita, nunca finge cobrança. */
export class NotConfiguredGateway implements PaymentGateway {
  readonly configured = false;

  async createCheckoutSession(_input: CheckoutInput): Promise<{ url: string }> {
    throw new Error("Gateway de pagamento não configurado");
  }

  async createEmbeddedCheckout(_input: CheckoutInput): Promise<{ clientSecret: string }> {
    throw new Error("Gateway de pagamento não configurado");
  }
}

export class StripeGateway implements PaymentGateway {
  readonly configured = true;

  async createCheckoutSession(input: CheckoutInput): Promise<{ url: string }> {
    const plan = getPlan(input.planCode);
    if (!plan) throw new Error("Plano inválido");

    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      locale: "pt-BR",
      client_reference_id: input.organizationId,
      customer_email: input.customerEmail || undefined,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "brl",
            unit_amount: input.cycle === "annual" ? plan.yearlyPriceCents : plan.priceCents,
            recurring: { interval: input.cycle === "annual" ? "year" : "month" },
            product_data: {
              name: `AI Traffic Manager — ${plan.name}`,
              description: plan.description,
            },
          },
        },
      ],
      metadata: {
        organizationId: input.organizationId,
        userId: input.userId,
        planCode: input.planCode,
      },
      subscription_data: {
        metadata: {
          organizationId: input.organizationId,
          userId: input.userId,
          planCode: input.planCode,
        },
      },
      allow_promotion_codes: true,
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
    });

    if (!session.url) throw new Error("Stripe não retornou a URL do checkout");
    return { url: session.url };
  }

  /** Checkout incorporado: o formulário aparece dentro da nossa página. */
  async createEmbeddedCheckout(input: CheckoutInput): Promise<{ clientSecret: string }> {
    const plan = getPlan(input.planCode);
    if (!plan) throw new Error("Plano inválido");

    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      ui_mode: "embedded_page",
      locale: "pt-BR",
      client_reference_id: input.organizationId,
      customer_email: input.customerEmail || undefined,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "brl",
            unit_amount: input.cycle === "annual" ? plan.yearlyPriceCents : plan.priceCents,
            recurring: { interval: input.cycle === "annual" ? "year" : "month" },
            product_data: {
              name: `AI Traffic Manager — ${plan.name}`,
              description: plan.description,
            },
          },
        },
      ],
      metadata: {
        organizationId: input.organizationId,
        userId: input.userId,
        planCode: input.planCode,
      },
      subscription_data: {
        metadata: {
          organizationId: input.organizationId,
          userId: input.userId,
          planCode: input.planCode,
        },
      },
      allow_promotion_codes: true,
      return_url: `${input.successUrl}&session_id={CHECKOUT_SESSION_ID}`,
    });

    if (!session.client_secret) throw new Error("Stripe não retornou o client_secret do checkout");
    return { clientSecret: session.client_secret };
  }
}

export function getPaymentGateway(): PaymentGateway {
  return getServerEnv().STRIPE_SECRET_KEY ? new StripeGateway() : new NotConfiguredGateway();
}

export const paymentGateway: PaymentGateway = {
  get configured() {
    return getPaymentGateway().configured;
  },
  createCheckoutSession(input) {
    return getPaymentGateway().createCheckoutSession(input);
  },
  createEmbeddedCheckout(input) {
    return getPaymentGateway().createEmbeddedCheckout(input);
  },
};
