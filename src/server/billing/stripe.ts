import Stripe from "stripe";
import { getServerEnv } from "@/lib/env";

/** Cliente Stripe apenas no servidor; a chave nunca chega ao navegador. */
export function getStripe(): Stripe {
  const key = getServerEnv().STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY não configurada");
  return new Stripe(key);
}
