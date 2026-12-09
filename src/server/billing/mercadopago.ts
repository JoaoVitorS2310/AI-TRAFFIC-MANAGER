import { getServerEnv } from "@/lib/env";

const BASE = "https://api.mercadopago.com";

export function mpConfigured() {
  const env = getServerEnv();
  return env.PAYMENT_PROVIDER === "mercadopago" && Boolean(env.MP_ACCESS_TOKEN);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getServerEnv().MP_ACCESS_TOKEN;
  if (!token) throw new Error("MP_ACCESS_TOKEN não configurada");
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(init.headers ?? {}) },
    cache: "no-store",
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      (payload as { message?: string }).message ??
      (payload as { error?: string }).error ??
      `Mercado Pago HTTP ${response.status}`;
    throw new Error(message);
  }
  return payload as T;
}

export type MpSubscription = {
  id: string;
  status: string;
  payer_email?: string;
  external_reference?: string;
  auto_recurring?: { frequency?: number; frequency_type?: string; transaction_amount?: number | string };
  next_payment_date?: string | null;
};

export const mercadopago = {
  createSubscription(input: {
    reason: string;
    externalReference: string;
    payerEmail: string;
    cardTokenId: string;
    amountCents: number;
    frequency: number;
  }) {
    return request<MpSubscription>("/preapproval", {
      method: "POST",
      body: JSON.stringify({
        reason: input.reason.slice(0, 120),
        external_reference: input.externalReference.slice(0, 120),
        payer_email: input.payerEmail,
        card_token_id: input.cardTokenId,
        auto_recurring: {
          frequency: input.frequency,
          frequency_type: "months",
          transaction_amount: input.amountCents / 100,
          currency_id: "BRL",
        },
      }),
    });
  },
  getSubscription(id: string) {
    return request<MpSubscription>(`/preapproval/${id}`);
  },
  cancelSubscription(id: string) {
    return request<MpSubscription>(`/preapproval/${id}`, {
      method: "PUT",
      body: JSON.stringify({ status: "cancelled" }),
    });
  },
};
