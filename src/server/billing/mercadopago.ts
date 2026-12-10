import { createHmac } from "node:crypto";
import { getServerEnv } from "@/lib/env";
import { safeEqual } from "./asaas";

const BASE = "https://api.mercadopago.com";

export function mpConfigured() {
  const env = getServerEnv();
  return env.PAYMENT_PROVIDER === "mercadopago" && Boolean(env.MP_ACCESS_TOKEN);
}

/**
 * x-signature: `ts=<epoch>,v1=<hmac>`. O manifesto do Mercado Pago é
 * `id:<data.id>;request-id:<x-request-id>;ts:<ts>;` (HMAC-SHA256 em hex).
 */
export function verifyMercadoPagoManifest(params: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string;
  secret: string;
}) {
  if (!params.xSignature || !params.dataId || !params.secret) return false;
  const parts = new Map(
    params.xSignature
      .split(",")
      .map((part) => part.split("=").map((value) => value.trim()))
      .filter((pair) => pair.length === 2)
      .map(([key, value]) => [key!, value!]),
  );
  const ts = parts.get("ts");
  const v1 = parts.get("v1");
  if (!ts || !v1) return false;

  const manifest = `id:${params.dataId};request-id:${params.xRequestId ?? ""};ts:${ts};`;
  const expected = createHmac("sha256", params.secret).update(manifest).digest("hex");
  return safeEqual(expected, v1);
}

export function verifyMercadoPagoWebhook(request: Request, dataId: string) {
  return verifyMercadoPagoManifest({
    xSignature: request.headers.get("x-signature"),
    xRequestId: request.headers.get("x-request-id"),
    dataId,
    secret: getServerEnv().MP_WEBHOOK_SECRET,
  });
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
