import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { apiError } from "@/server/api-errors";
import { rejectForeignOrigin } from "@/server/api/guards";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { checkRateLimit } from "@/server/lib/rate-limit";

const MAX_BYTES = 25 * 1024 * 1024;
const MAX_TOTAL_BYTES = 200 * 1024 * 1024;
const STORAGE_ROOT = path.join(process.cwd(), "storage", "creatives");

type VideoKind = {
  extension: string;
  mime: string;
  matches: (buffer: Buffer) => boolean;
};

/** Whitelist: extensão + MIME declarado + magic bytes reais precisam coincidir. */
export const VIDEO_KINDS: readonly VideoKind[] = [
  {
    extension: ".mp4",
    mime: "video/mp4",
    matches: (b) => b.length > 12 && b.subarray(4, 8).toString("ascii") === "ftyp",
  },
  {
    extension: ".mov",
    mime: "video/quicktime",
    matches: (b) => b.length > 12 && b.subarray(4, 8).toString("ascii") === "ftyp",
  },
  {
    extension: ".webm",
    mime: "video/webm",
    matches: (b) =>
      b.length > 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3,
  },
];

/** Retorna o tipo permitido ou null. Nunca confia apenas em `file.type`. */
export function allowedVideoKind(input: { name: string; type: string; buffer: Buffer }) {
  const extension = path.extname(input.name).toLowerCase();
  return (
    VIDEO_KINDS.find(
      (kind) => kind.extension === extension && kind.mime === input.type.toLowerCase() && kind.matches(input.buffer),
    ) ?? null
  );
}

export async function POST(request: Request) {
  const foreign = rejectForeignOrigin(request);
  if (foreign) return foreign;

  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "CREATIVE_UPLOAD");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  const rate = await checkRateLimit(`upload:${tenant.organizationId}`, 20, 60 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Muitos envios. Tente novamente mais tarde." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  try {
    const form = await request.formData().catch(() => null);
    const file = form?.get("video");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Envie um arquivo de vídeo" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "Limite de 25 MB por vídeo" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const kind = allowedVideoKind({ name: file.name, type: file.type, buffer });
    if (!kind) {
      return NextResponse.json({ error: "Formato de vídeo não suportado" }, { status: 400 });
    }

    // Cota da organização, calculada no banco antes de gravar em disco.
    const used = await prisma.creativeAsset.aggregate({
      where: { organizationId: tenant.organizationId },
      _sum: { size: true },
    });
    if ((used._sum.size ?? 0) + buffer.length > MAX_TOTAL_BYTES) {
      return NextResponse.json({ error: "Limite de armazenamento da organização atingido" }, { status: 400 });
    }

    // Nome aleatório, fora de public/. storageKey nunca é derivado do nome do usuário.
    const storageKey = `${tenant.organizationId}/${randomUUID()}${kind.extension}`;
    const target = path.join(STORAGE_ROOT, storageKey);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, buffer);

    const asset = await prisma.creativeAsset.create({
      data: {
        organizationId: tenant.organizationId,
        storageKey,
        originalName: file.name.slice(0, 120),
        mimeType: kind.mime,
        size: buffer.length,
      },
    });

    await prisma.auditLog.create({
      data: {
        organizationId: tenant.organizationId,
        actorUserId: tenant.userId,
        action: "CREATIVE_UPLOADED",
        entityType: "Creative",
        entityId: asset.id,
        afterJson: { storageKey, size: buffer.length, mimeType: kind.mime, originalName: asset.originalName },
        success: true,
      },
    });

    return NextResponse.json({
      ok: true,
      id: asset.id,
      url: `/api/creatives/${asset.id}`,
      fileName: asset.originalName,
      size: asset.size,
    });
  } catch (cause) {
    return apiError(cause, "Não foi possível enviar o vídeo. Tente novamente.", "CREATIVE_UPLOAD_FAILED");
  }
}
