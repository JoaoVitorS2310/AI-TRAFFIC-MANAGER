import { NextResponse } from "next/server";

/** Liveness básico. Não verifica banco nem serviços externos (Etapa 10 adicionará readiness). */
export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "ai-traffic-manager",
    timestamp: new Date().toISOString(),
  });
}
