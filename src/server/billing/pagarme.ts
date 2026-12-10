import { createHmac } from "node:crypto";
import { getServerEnv } from "@/lib/env";
import { safeEqual } from "./asaas";

const BASE = "https://api.pagar.me/core/v5";

export function pagarmeConfigured() {
  const env = getServerEnv();
  return env.PAYMENT_PROVIDER === "pagarme" && Boolean(env.PAGARME_SECRET_KEY);
}

export function requirePagarme() {
  const env = getServerEnv();
  if (!env.PAGARME_SECRET_KEY) throw new Error("PAGARME_SECRET_KEY não configurada");
  return env.PAGARME_SECRET_KEY;
}

/** HMAC-SHA256 do corpo bruto, comparado em tempo constante com a assinatura do header. */
export function verifyPagarmeSignature(params: {
  rawBody: string;
  signature: string | null;
  secret: string;
}) {
  if (!params.signature || !params.secret) return false;
  const expected = createHmac("sha256", params.secret).update(params.rawBody).digest("hex");
  return safeEqual(expected, params.signature.trim().toLowerCase());
}

export function verifyPagarmeWebhook(request: Request, rawBody: string) {
  return verifyPagarmeSignature({
    rawBody,
    signature:
      request.headers.get("x-pagarme-signature") ??
      request.headers.get("x-pagarme-signature-sha256"),
    secret: getServerEnv().PAGARME_WEBHOOK_SECRET,
  });
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const key = requirePagarme();
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${key}:`).toString("base64")}`,
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = (payload as { message?: string }).message ?? `Pagar.me HTTP ${response.status}`;
    throw new Error(message);
  }
  return payload as T;
}

export type PagarmeSubscription = {
  id: string;
  status: string;
  customer?: { id?: string } | null;
  metadata?: Record<string, string> | null;
  next_billing_at?: string | null;
  current_cycle?: { end_at?: string | null } | null;
};

export const pagarme = {
  createCustomer(input: { name: string; email: string; code: string }) {
    return request<{ id: string }>("/customers", { method: "POST", body: JSON.stringify(input) });
  },
  createPlan(input: {
    name: string;
    description?: string;
    amount: number;
    interval: "month" | "year";
  }) {
    return request<{ id: string }>("/plans", {
      method: "POST",
      body: JSON.stringify({
        name: input.name.slice(0, 64),
        description: input.description?.slice(0, 120),
        currency: "BRL",
        interval: input.interval,
        interval_count: 1,
        billing_type: "prepaid",
        payment_methods: ["credit_card"],
        installments: [1],
        quantity: 1,
        pricing_scheme: { scheme_type: "unit", price: input.amount },
        minimum_price: input.amount,
        metadata: { product: "ai-traffic-manager" },
      }),
    });
  },
  createSubscription(input: {
    planId: string;
    customerId: string;
    cardToken: string;
    holderName: string;
    metadata: Record<string, string>;
  }) {
    return request<PagarmeSubscription>("/subscriptions", {
      method: "POST",
      body: JSON.stringify({
        plan_id: input.planId,
        customer_id: input.customerId,
        payment_method: "credit_card",
        card: { card_token: input.cardToken, holder_name: input.holderName.slice(0, 64) },
        metadata: input.metadata,
      }),
    });
  },
  getSubscription(id: string) {
    return request<PagarmeSubscription>(`/subscriptions/${id}`);
  },
  cancelSubscription(id: string) {
    return request<{ id: string; status: string }>(`/subscriptions/${id}`, { method: "DELETE" });
  },
};
