import type Stripe from "stripe";
import { isPlanCode } from "@/lib/plans/catalog";
import { prisma } from "@/server/db/prisma";
import { getStripe } from "./stripe";
import { syncStripeSubscription, type StripeSubscriptionState } from "./subscriptions";

type SubscriptionStatus = StripeSubscriptionState["status"];

function metaString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function idOf(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

function statusFromStripe(status: Stripe.Subscription.Status): SubscriptionStatus {
  if (status === "active") return "ACTIVE";
  if (status === "trialing") return "TRIALING";
  if (status === "canceled" || status === "incomplete_expired") return "CANCELED";
  return "PAST_DUE";
}

function periodEndOf(subscription: Stripe.Subscription): Date | null {
  const seconds = subscription.items?.data?.[0]?.current_period_end;
  return seconds ? new Date(seconds * 1000) : null;
}

async function findLocalByExternalId(externalId: string) {
  return prisma.subscription.findFirst({ where: { externalSubscriptionId: externalId } });
}

async function resolveSubscription(stripeSubscription: Stripe.Subscription) {
  const metadataOrganizationId = metaString(stripeSubscription.metadata?.organizationId);
  const metadataPlanCode = metaString(stripeSubscription.metadata?.planCode);
  const local = await findLocalByExternalId(stripeSubscription.id);
  const organizationId = metadataOrganizationId ?? local?.organizationId ?? null;
  const planCode = metadataPlanCode ?? local?.planCode ?? null;
  if (!organizationId || !planCode || !isPlanCode(planCode)) return null;
  return { organizationId, planCode };
}

/** Processa somente eventos verificados pelo webhook do Stripe. */
export async function handleStripeEvent(event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const organizationId = metaString(session.metadata?.organizationId);
      const planCode = metaString(session.metadata?.planCode);
      if (!organizationId || !planCode || !isPlanCode(planCode)) return { ignored: true } as const;

      const subscriptionId = idOf(session.subscription);
      const remote = subscriptionId
        ? await getStripe().subscriptions.retrieve(subscriptionId)
        : null;

      return syncStripeSubscription({
        organizationId,
        planCode,
        status: remote
          ? statusFromStripe(remote.status)
          : session.payment_status === "paid"
            ? "ACTIVE"
            : "TRIALING",
        customerId: idOf(session.customer),
        subscriptionId,
        currentPeriodEnd: remote ? periodEndOf(remote) : null,
        eventId: event.id,
      });
    }

    case "customer.subscription.updated": {
      const remote = event.data.object as Stripe.Subscription;
      const resolved = await resolveSubscription(remote);
      if (!resolved) return { ignored: true } as const;

      return syncStripeSubscription({
        ...resolved,
        status: statusFromStripe(remote.status),
        customerId: idOf(remote.customer),
        subscriptionId: remote.id,
        currentPeriodEnd: periodEndOf(remote),
        eventId: event.id,
      });
    }

    case "customer.subscription.deleted": {
      const remote = event.data.object as Stripe.Subscription;
      const resolved = await resolveSubscription(remote);
      if (!resolved) return { ignored: true } as const;

      return syncStripeSubscription({
        ...resolved,
        status: "CANCELED",
        customerId: idOf(remote.customer),
        subscriptionId: remote.id,
        currentPeriodEnd: periodEndOf(remote),
        eventId: event.id,
      });
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const subscriptionRef = invoice.parent?.subscription_details?.subscription;
      const subscriptionId = idOf(subscriptionRef);
      const local = subscriptionId
        ? await findLocalByExternalId(subscriptionId)
        : await prisma.subscription.findFirst({
            where: { externalCustomerId: idOf(invoice.customer) ?? "" },
          });
      if (!local) return { ignored: true } as const;

      return syncStripeSubscription({
        organizationId: local.organizationId,
        planCode: local.planCode,
        status: "PAST_DUE",
        customerId: idOf(invoice.customer),
        subscriptionId,
        eventId: event.id,
      });
    }

    default:
      return { ignored: true } as const;
  }
}
