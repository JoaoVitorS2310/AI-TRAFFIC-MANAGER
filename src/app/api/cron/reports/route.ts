import { NextResponse } from "next/server";
import { authorizedCronRequest, runDueReports } from "@/server/reports/service";

/** Agendar via Vercel Cron, n8n ou outro scheduler externo: POST com Authorization: Bearer $CRON_SECRET. */
export async function POST(request: Request) {
  if (!authorizedCronRequest(request)) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const summary = await runDueReports();
    return NextResponse.json({ ok: true, ...summary });
  } catch (error) {
    console.error("Falha no cron de relatórios:", error);
    return NextResponse.json({ error: "Não foi possível executar o cron" }, { status: 500 });
  }
}
