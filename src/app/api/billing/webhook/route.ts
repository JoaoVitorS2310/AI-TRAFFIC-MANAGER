import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { getStripe } from "@/server/billing/stripe";
import { handleStripeEvent } from "@/server/billing/stripe-webhook";

/** Rota de webhook do Stripe: recebe o corpo bruto e verifica a assinatura. */
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Assinatura ausente" }, { status: 400 });
  }

  const env = getServerEnv();
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Stripe não configurado" }, { status: 503 });
  }

  const body = await request.text();
  let event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return NextResponse.json({ error: "Assinatura inválida" }, { status: 400 });
  }

  try {
    const result = await handleStripeEvent(event);
    return NextResponse.json({ received: true, ...result });
  } catch (error) {
    console.error("Falha ao processar webhook do Stripe:", error);
    return NextResponse.json({ error: "Falha ao processar evento" }, { status: 500 });
  }
}
