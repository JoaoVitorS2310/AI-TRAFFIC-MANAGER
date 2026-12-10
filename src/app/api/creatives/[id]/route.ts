import { readFile } from "node:fs/promises";
import path from "node:path";
import { apiError } from "@/server/api-errors";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { checkRateLimit } from "@/server/lib/rate-limit";

const STORAGE_ROOT = path.join(process.cwd(), "storage", "creatives");

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return new Response("Não autenticado", { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "CREATIVE_READ");
  } catch {
    return new Response("Permissão insuficiente", { status: 403 });
  }

  const rate = await checkRateLimit(`creative-read:${tenant.organizationId}`, 120, 60 * 1000);
  if (!rate.allowed) {
    return new Response("Muitas requisições", {
      status: 429,
      headers: { "Retry-After": String(rate.retryAfterSeconds) },
    });
  }

  const { id } = await params;
  try {
    const asset = await prisma.creativeAsset.findFirst({
      where: { id, organizationId: tenant.organizationId },
      select: { storageKey: true, mimeType: true, originalName: true },
    });
    if (!asset) return new Response("Não encontrado", { status: 404 });

    // storageKey é gerado pelo servidor; ainda assim garantimos que permaneça sob STORAGE_ROOT.
    const target = path.resolve(STORAGE_ROOT, asset.storageKey);
    if (!target.startsWith(`${path.resolve(STORAGE_ROOT)}${path.sep}`)) {
      return new Response("Não encontrado", { status: 404 });
    }

    const bytes = await readFile(target);
    const safeName = asset.originalName.replace(/[^\w.-]/g, "_").slice(0, 80) || "video";
    return new Response(bytes, {
      headers: {
        // mimeType vem da whitelist do upload, nunca do cabeçalho do cliente.
        "Content-Type": asset.mimeType,
        "Content-Disposition": `attachment; filename="${safeName}"`,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (cause) {
    return apiError(cause, "Não foi possível abrir o vídeo.", "CREATIVE_READ_FAILED");
  }
}
