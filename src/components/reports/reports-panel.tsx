"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Circle, Clock3, Download, FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill, metaStatusTone } from "@/components/ui/status-pill";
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
  const router = useRouter();
  const [reports, setReports] = useState(initialReports);
  const [loading, setLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function refresh() {
    const response = await fetch("/api/reports");
    if (response.ok) setReports((await response.json()).reports);
    router.refresh();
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
      setMessage(`Relatório ${type === "WEEKLY" ? "semanal" : "mensal"} gerado com snapshot imutável.`);
      await refresh();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Não foi possível gerar o relatório.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="flex flex-col gap-6" aria-busy={loading !== null}>
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          {
            type: "WEEKLY" as const,
            title: "Relatório semanal",
            text: "Congela 7 dias de métricas e gera um PDF com o recorte completo.",
            primary: true,
          },
          {
            type: "MONTHLY" as const,
            title: "Relatório mensal",
            text: "Congela o mês inteiro para acompanhamento e comparação.",
            primary: false,
          },
        ].map((option, index) => (
          <Card key={option.type} className="atm-surface atm-lift relative overflow-hidden p-5" style={{ "--stagger-index": index } as React.CSSProperties}>
            <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-primary/60" />
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <FileText aria-hidden className="size-4" />
              </span>
              <div className="min-w-0">
                <h2 className="font-semibold">{option.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{option.text}</p>
              </div>
            </div>
            <Button
              className="mt-5 w-full sm:w-auto"
              variant={option.primary ? "default" : "outline"}
              onClick={() => generate(option.type)}
              loading={loading === option.type}
            >
              {loading !== option.type && <FileText aria-hidden />}
              Gerar {option.type === "WEEKLY" ? "semanal" : "mensal"}
            </Button>
          </Card>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Relatórios gerados", value: reports.length },
          { label: "Disponíveis em PDF", value: reports.filter((report) => report.status === "GENERATED").length },
          { label: "Aguardando", value: reports.filter((report) => report.status === "PENDING").length },
        ].map((item, index) => (
          <div key={item.label} className="flex items-center gap-3 rounded-lg border border-border bg-card/70 p-4" style={{ "--stagger-index": index } as React.CSSProperties}>
            <span className="min-w-0">
              <span className="block text-xs text-muted-foreground">{item.label}</span>
              <span className="mt-0.5 block text-xl font-semibold tabular-nums">{item.value}</span>
            </span>
          </div>
        ))}
      </div>

      {message && <Alert variant="info" role="status">{message}</Alert>}

      {reports.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Nenhum relatório gerado"
          description="Gere um relatório semanal ou mensal para congelar as métricas e exportar em PDF."
          action={
            <Button onClick={() => void generate("WEEKLY")} loading={loading === "WEEKLY"}>
              {loading !== "WEEKLY" && <FileText aria-hidden />}
              Gerar primeiro relatório
            </Button>
          }
        />
      ) : (
        <ol className="relative space-y-4 border-l border-border pl-6">
          {reports.map((report, index) => {
            const steps = [
              { label: "Solicitado", icon: Clock3, done: true },
              { label: "Snapshot congelado", icon: Circle, done: report.status !== "PENDING" },
              { label: "Disponível", icon: Check, done: report.status === "GENERATED" },
            ];
            return (
              <li key={report.id} className="atm-stagger relative" style={{ "--stagger-index": Math.min(index, 6) } as React.CSSProperties}>
                <span aria-hidden className="absolute -left-[31px] top-5 size-3 rounded-full border-2 border-primary bg-background" />
                <Card className="transition-shadow duration-200 ">
                  <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
                    <div>
                      <CardTitle>{report.type === "WEEKLY" ? "Relatório semanal" : "Relatório mensal"}</CardTitle>
                      <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                        {report.periodStart} a {report.periodEnd} · gerado em {new Date(report.createdAt).toLocaleString("pt-BR")}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <StatusPill label={report.status} tone={metaStatusTone(report.status)} />
                      {report.source === "demo" && <StatusPill label="DEMONSTRAÇÃO" tone="warning" />}
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <ol className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                      {steps.map((step) => (
                        <li key={step.label} className={cn("flex items-center gap-1.5", step.done && "text-foreground")}>
                          <step.icon aria-hidden className="size-3.5" /> {step.label}
                        </li>
                      ))}
                    </ol>
                    {report.status === "GENERATED" ? (
                      <a
                        href={`/api/reports/${report.id}/pdf`}
                        aria-label={`Baixar PDF do relatório de ${report.periodStart} a ${report.periodEnd}`}
                        onClick={() => setMessage("Download do PDF iniciado.")}
                        className="inline-flex h-9 shrink-0 items-center gap-2 rounded-sm border border-border-strong bg-card px-3 text-xs font-medium shadow-sm hover:-translate-y-px"
                      >
                        <Download aria-hidden className="size-4" /> Baixar PDF
                      </a>
                    ) : (
                      <span className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Loader2 aria-hidden className="size-3.5 animate-spin" /> Aguardando
                      </span>
                    )}
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ol>
      )}

      <p className="text-xs text-muted-foreground">
        Agendamento externo: <code>POST /api/cron/reports</code> com <code>Authorization: Bearer $CRON_SECRET</code>.
      </p>
    </div>
  );
}
