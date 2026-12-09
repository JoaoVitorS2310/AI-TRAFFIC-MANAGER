import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";

const MAX_BYTES = 25 * 1024 * 1024;

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "CAMPAIGN_READ");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("video");
  if (!(file instanceof File)) return NextResponse.json({ error: "Envie um arquivo de vídeo" }, { status: 400 });
  if (!file.type.startsWith("video/")) return NextResponse.json({ error: "O arquivo precisa ser um vídeo" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Limite de 25 MB por vídeo" }, { status: 400 });

  const extension = path.extname(file.name).toLowerCase().slice(0, 6) || ".mp4";
  const folder = path.join(process.cwd(), "public", "uploads", tenant.organizationId);
  await mkdir(folder, { recursive: true });
  const name = `${randomUUID()}${extension}`;
  await writeFile(path.join(folder, name), Buffer.from(await file.arrayBuffer()));

  const url = `/uploads/${tenant.organizationId}/${name}`;
  await prisma.auditLog.create({
    data: {
      organizationId: tenant.organizationId,
      actorUserId: tenant.userId,
      action: "CREATIVE_UPLOADED",
      entityType: "Creative",
      entityId: name,
      afterJson: { url, fileName: file.name.slice(0, 120), size: file.size, type: file.type },
      success: true,
    },
  });

  return NextResponse.json({ ok: true, url, fileName: file.name.slice(0, 120), size: file.size });
}
