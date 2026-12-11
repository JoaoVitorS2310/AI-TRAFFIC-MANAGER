import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { metaConfig } from "@/server/integrations/meta/config";
import { verifyWebhookSignature } from "@/server/integrations/meta/crypto";
import { revokeActiveConnections } from "@/server/integrations/meta/oauth";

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
  const signature =
    request.headers.get("x-hub-signature-256") ?? request.headers.get("x-hub-signature");
  if (!verifyWebhookSignature(rawBody, signature, config.appSecret)) {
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
      const revocation = await revokeActiveConnections(organizationId, "Permissão revogada pela Meta");
      // Reentrega do webhook (Meta repete até 200): sem conexão ativa não há o que auditar de novo.
      if (revocation.count === 0) continue;
      await prisma.auditLog.create({
        data: {
          organizationId,
          action: "META_ACCESS_REVOKED",
          entityType: "MetaConnection",
          success: true,
          afterJson: { metaAccountId: metaAccountId ?? null, revokedConnections: revocation.count },
        },
      });
    }
  }

  return NextResponse.json({ received: true });
}
