import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { PLANS, PREMIUM_FEATURES } from "@/lib/plans/catalog";

/** Configuração pública de cobrança: nunca expõe chaves do Stripe. */
export async function GET() {
  const configured = Boolean(getServerEnv().STRIPE_SECRET_KEY);
  return NextResponse.json({
    configured,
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
