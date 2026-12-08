/**
 * Abstração de gateway. Nenhum provedor real está conectado ainda: o SaaS
 * funciona por assinatura mensal, mas a cobrança física depende de credenciais
 * e decisão comercial do usuário.
 */
export type CheckoutInput = {
  organizationId: string;
  planCode: "BASIC" | "PRO" | "PREMIUM";
  successUrl: string;
  cancelUrl: string;
};

export interface PaymentGateway {
  readonly configured: boolean;
  createCheckoutSession(input: CheckoutInput): Promise<{ url: string }>;
}

export class NotConfiguredGateway implements PaymentGateway {
  readonly configured = false;

  async createCheckoutSession(_input: CheckoutInput): Promise<{ url: string }> {
    throw new Error("Gateway de pagamento não configurado");
  }
}

export const paymentGateway: PaymentGateway = new NotConfiguredGateway();
