import { getServerEnv } from "@/lib/env";

function baseUrl() {
  return getServerEnv().ASAAS_ENV === "production"
    ? "https://api.asaas.com/v3"
    : "https://api-sandbox.asaas.com/v3";
}

export function asaasConfigured() {
  const env = getServerEnv();
  return env.PAYMENT_PROVIDER === "asaas" && Boolean(env.ASAAS_API_KEY);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const key = getServerEnv().ASAAS_API_KEY;
  if (!key) throw new Error("ASAAS_API_KEY não configurada");
  const response = await fetch(`${baseUrl()}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", access_token: key, ...(init.headers ?? {}) },
    cache: "no-store",
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errors = (payload as { errors?: Array<{ description?: string }> }).errors;
    throw new Error(errors?.map((item) => item.description).filter(Boolean).join("; ") ?? `Asaas HTTP ${response.status}`);
  }
  return payload as T;
}

export type AsaasSubscription = {
  id: string;
  status?: string;
  customer?: string;
  externalReference?: string | null;
  nextDueDate?: string | null;
  value?: number;
};

export type AsaasHolder = {
  name: string;
  email: string;
  cpfCnpj: string;
  postalCode: string;
  addressNumber: string;
  phone: string;
};

export const asaas = {
  createCustomer(input: { name: string; email: string; cpfCnpj?: string }) {
    return request<{ id: string }>("/customers", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  tokenizeCard(input: {
    customer: string;
    creditCard: { holderName: string; number: string; expiryMonth: string; expiryYear: string; ccv: string };
    creditCardHolderInfo: AsaasHolder;
    remoteIp: string;
  }) {
    return request<{ creditCardToken: string; creditCardNumber?: string; creditCardBrand?: string }>(
      "/creditCard/tokenizeCreditCard",
      { method: "POST", body: JSON.stringify(input) },
    );
  },
  createSubscription(input: {
    customer: string;
    value: number;
    nextDueDate: string;
    cycle: "MONTHLY" | "YEARLY";
    creditCardToken: string;
    externalReference: string;
    description: string;
    remoteIp: string;
  }) {
    return request<AsaasSubscription>("/subscriptions/", {
      method: "POST",
      body: JSON.stringify({ billingType: "CREDIT_CARD", ...input }),
    });
  },
  getSubscription(id: string) {
    return request<AsaasSubscription>(`/subscriptions/${id}`);
  },
  cancelSubscription(id: string) {
    return request<{ id: string; deleted?: boolean }>(`/subscriptions/${id}`, { method: "DELETE" });
  },
};
