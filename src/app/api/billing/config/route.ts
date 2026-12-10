import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { PLANS, PREMIUM_FEATURES } from "@/lib/plans/catalog";

/** Configuração pública de cobrança: nunca expõe chaves do Stripe. */
export async function GET() {
  const env = getServerEnv();
  const provider = env.PAYMENT_PROVIDER;
  const configured = provider === "pagarme"
    ? Boolean(env.PAGARME_SECRET_KEY && env.PAGARME_PUBLIC_KEY)
    : provider === "mercadopago"
      ? Boolean(env.MP_ACCESS_TOKEN && env.MP_PUBLIC_KEY)
      : provider === "asaas"
        ? Boolean(env.ASAAS_API_KEY)
        : Boolean(env.STRIPE_SECRET_KEY);
  return NextResponse.json({
    configured,
    provider,
    publicKey: provider === "pagarme" ? env.PAGARME_PUBLIC_KEY : provider === "mercadopago" ? env.MP_PUBLIC_KEY : env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
    currency: "BRL",
    plans: PLANS.map((plan) => ({
      code: plan.code,
      name: plan.name,
      priceCents: plan.priceCents,
      priceLabel: plan.priceLabel,
      premium: plan.code === "PREMIUM",
    })),
    premiumFeatures: PREMIUM_FEATURES,
  });
}
