"use client";

import { useState } from "react";
import { Download, FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ReportView = {
  id: string;
  type: string;
  status: string;
  periodStart: string;
  periodEnd: string;
  createdAt: string;
  source: string | null;
};

export function ReportsPanel({ initialReports }: { initialReports: ReportView[] }) {
  const [reports, setReports] = useState(initialReports);
  const [loading, setLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function refresh() {
    const response = await fetch("/api/reports");
    if (response.ok) {
      const payload = await response.json();
      setReports(
        payload.reports.map((report: Record<string, string>) => ({
          ...report,
          periodStart: String(report.periodStart).slice(0, 10),
          periodEnd: String(report.periodEnd).slice(0, 10),
          createdAt: String(report.createdAt),
          source: (report as { source?: string }).source ?? null,
        })),
      );
    }
  }

  async function generate(type: "WEEKLY" | "MONTHLY") {
    setLoading(type);
    setMessage(null);
    try {
      const response = await fetch("/api/reports/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Falha ao gerar relatório");
      setMessage(`Relatório ${type === "WEEKLY" ? "semanal" : "mensal"} gerado e salvo com snapshot imutável.`);
      await refresh();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Não foi possível gerar o relatório.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Relatórios</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Relatórios congelam as métricas no momento da geração e podem ser exportados em PDF.
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => generate("WEEKLY")} disabled={loading !== null}>
            {loading === "WEEKLY" ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />}
            Gerar semanal
          </Button>
          <Button variant="outline" onClick={() => generate("MONTHLY")} disabled={loading !== null}>
            {loading === "MONTHLY" ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />}
            Gerar mensal
          </Button>
        </div>
      </header>

      {message && <p className="rounded-lg bg-accent px-4 py-3 text-sm">{message}</p>}

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-5 py-3 font-medium">Tipo</th>
              <th className="px-5 py-3 font-medium">Período</th>
              <th className="px-5 py-3 font-medium">Origem</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 text-right font-medium">PDF</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {reports.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-muted-foreground">
                  Nenhum relatório gerado ainda.
                </td>
              </tr>
            )}
            {reports.map((report) => (
              <tr key={report.id}>
                <td className="px-5 py-3 font-medium">
                  {report.type === "WEEKLY" ? "Semanal" : "Mensal"}
                </td>
                <td className="px-5 py-3 tabular-nums">
                  {report.periodStart} a {report.periodEnd}
                </td>
                <td className="px-5 py-3">
                  {report.source === "demo" ? (
                    <span className="rounded-full bg-warning/15 px-2.5 py-1 text-xs font-medium text-warning">
                      DEMONSTRAÇÃO
                    </span>
                  ) : (
                    <span className="text-muted-foreground">Meta Ads</span>
                  )}
                </td>
                <td className="px-5 py-3">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-xs font-medium",
                      report.status === "GENERATED" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {report.status}
                  </span>
                </td>
                <td className="px-5 py-3 text-right">
                  <Button variant="ghost" size="sm" asChild>
                    <a href={`/api/reports/${report.id}/pdf`}>
                      <Download className="size-4" /> Baixar
                    </a>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="pb-4 text-xs text-muted-foreground">
        Agendamento externo: chame <code>GET /api/cron/reports</code> com{" "}
        <code>Authorization: Bearer $CRON_SECRET</code> (Vercel Cron ou n8n).
      </p>
    </div>
  );
}
