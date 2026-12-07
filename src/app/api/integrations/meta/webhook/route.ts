import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { metaConfig } from "@/server/integrations/meta/config";
import { verifyWebhookSignature } from "@/server/integrations/meta/crypto";

type WebhookPayload = {
  entry?: Array<{
    id?: string;
    changes?: Array<{ field?: string; value?: unknown }>;
  }>;
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  const config = metaConfig();

  if (mode === "subscribe" && token && token === config.webhookVerifyToken && challenge) {
    return new Response(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Verificação inválida" }, { status: 403 });
}

export async function POST(request: Request) {
  const config = metaConfig();
  if (!config.appSecret || !config.webhookVerifyToken) {
    return NextResponse.json({ error: "Webhook não configurado" }, { status: 503 });
  }

  const rawBody = await request.text();
  if (!verifyWebhookSignature(rawBody, request.headers.get("x-hub-signature"), config.appSecret)) {
    return NextResponse.json({ error: "Assinatura inválida" }, { status: 401 });
  }

  let payload: WebhookPayload;
  try {
    payload = JSON.parse(rawBody) as WebhookPayload;
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  for (const entry of payload.entry ?? []) {
    const revoked = (entry.changes ?? []).some((change) => {
      const field = change.field ?? "";
      return field.includes("permission") || field.includes("revok");
    });
    if (!revoked) continue;

    const metaAccountId = entry.id;
    const accounts = metaAccountId
      ? await prisma.adAccount.findMany({ where: { metaAccountId }, select: { organizationId: true } })
      : [];
    const organizationIds = [...new Set(accounts.map((account) => account.organizationId))];

    for (const organizationId of organizationIds) {
      await prisma.metaConnection.updateMany({
        where: { organizationId, status: "ACTIVE" },
        data: { status: "REVOKED", lastError: "Permissão revogada pela Meta" },
      });
      await prisma.auditLog.create({
        data: {
          organizationId,
          action: "META_ACCESS_REVOKED",
          entityType: "MetaConnection",
          success: true,
          afterJson: { metaAccountId: metaAccountId ?? null },
        },
      });
    }
  }

  return NextResponse.json({ received: true });
}
