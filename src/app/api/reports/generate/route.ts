import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest } from "@/server/auth/tenant";
import { generateReport, PlanLimitError } from "@/server/reports/service";

const schema = z.object({ type: z.enum(["WEEKLY", "MONTHLY"]) });

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Tipo inválido" }, { status: 400 });

  try {
    const report = await generateReport(tenant.organizationId, parsed.data.type);
    return NextResponse.json({ report });
  } catch (error) {
    if (error instanceof PlanLimitError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    console.error("Falha ao gerar relatório:", error);
    return NextResponse.json({ error: "Não foi possível gerar o relatório" }, { status: 500 });
  }
}
