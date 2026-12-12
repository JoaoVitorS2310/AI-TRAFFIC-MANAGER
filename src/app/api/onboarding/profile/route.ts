import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";

const schema = z.object({
  trafficProfile: z.enum(["manager", "beginner"]).default("manager"),
  industry: z.string().trim().min(2).max(120),
  objective: z.string().trim().min(2).max(120),
  cities: z.array(z.string().trim().min(1).max(80)).min(1).max(20),
  accountCount: z.string().trim().min(1).max(60),
  monthlyInvestment: z.string().trim().min(1).max(60),
  mainChallenge: z.string().trim().min(2).max(500),
  audience: z.string().trim().max(300).optional().nullable(),
  competitors: z.string().trim().max(300).optional().nullable(),
  whatsappFlow: z.string().trim().max(300).optional().nullable(),
  notes: z.string().trim().max(800).optional().nullable(),
});

export async function GET(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const profile = await prisma.companyProfile.findUnique({
    where: { organizationId: tenant.organizationId },
  });
  return NextResponse.json({ profile });
}

/** Troca rápida de experiência nas configurações, sem reenviar o questionário. */
export async function PATCH(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const parsed = z
    .object({ trafficProfile: z.enum(["manager", "beginner"]) })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Modo inválido" }, { status: 400 });

  const profile = await prisma.companyProfile.upsert({
    where: { organizationId: tenant.organizationId },
    create: {
      organizationId: tenant.organizationId,
      trafficProfile: parsed.data.trafficProfile,
      industry: "A definir",
      objective: "A definir",
      cities: [],
      accountCount: "A definir",
      monthlyInvestment: "A definir",
      mainChallenge: "A definir",
      completedAt: null,
    },
    update: { trafficProfile: parsed.data.trafficProfile },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: tenant.organizationId,
      actorUserId: tenant.userId,
      action: "EXPERIENCE_MODE_CHANGED",
      entityType: "CompanyProfile",
      entityId: profile.id,
      afterJson: { trafficProfile: parsed.data.trafficProfile },
      success: true,
    },
  });

  return NextResponse.json({ trafficProfile: parsed.data.trafficProfile });
}

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Revise as respostas obrigatórias antes de continuar." },
      { status: 400 },
    );
  }

  const profile = await prisma.companyProfile.upsert({
    where: { organizationId: tenant.organizationId },
    create: {
      organizationId: tenant.organizationId,
      ...parsed.data,
      completedAt: new Date(),
    },
    update: { ...parsed.data, completedAt: new Date() },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: tenant.organizationId,
      actorUserId: tenant.userId,
      action: "ONBOARDING_COMPLETED",
      entityType: "CompanyProfile",
      entityId: profile.id,
      success: true,
    },
  });

  return NextResponse.json({ profile });
}
