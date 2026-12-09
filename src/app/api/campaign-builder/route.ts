import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest } from "@/server/auth/tenant";
import { checkAiQuota, recordUsage } from "@/server/billing/usage";
import { analyzeAdReferences, campaignConversation, generateVideoScripts, type ChatTurn } from "@/server/ai/campaign-builder";

const schema = z.object({
  action: z.enum(["chat", "references", "scripts"]),
  turns: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })).max(30).optional(),
  segment: z.string().trim().max(160).optional(),
  business: z.string().trim().max(160).optional(),
  material: z.string().trim().max(6000).optional(),
});

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });

  const quota = await checkAiQuota(tenant.organizationId);
  if (!quota.allowed) {
    return NextResponse.json(
      { error: `Limite do plano atingido: ${quota.limit} usos de IA por mês. Faça upgrade para continuar.` },
      { status: 403 },
    );
  }

  try {
    const { action } = parsed.data;
    let result: { mode: string; text: string };
    if (action === "chat") {
      result = await campaignConversation((parsed.data.turns ?? []) as ChatTurn[]);
    } else if (action === "references") {
      result = await analyzeAdReferences(parsed.data.segment ?? "", parsed.data.material ?? "");
    } else {
      result = await generateVideoScripts(parsed.data.business ?? "", parsed.data.segment ?? "");
    }
    await recordUsage({
      organizationId: tenant.organizationId,
      actorUserId: tenant.userId,
      action: "AI_CHAT_MESSAGE",
      entityId: `campaign-builder:${action}:${Date.now()}`,
    });
    return NextResponse.json(result);
  } catch (cause) {
    return NextResponse.json({ error: cause instanceof Error ? cause.message : "Não foi possível responder agora." }, { status: 500 });
  }
}
