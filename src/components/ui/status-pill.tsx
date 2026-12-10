import { Badge } from "./badge";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "success" | "warning" | "destructive" | "primary";

const tones: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  destructive: "bg-destructive/10 text-destructive",
  primary: "bg-primary-soft text-primary",
};

/** Padrão único para estados: ATIVO, PAUSADO, APROVADO, etc. */
export function StatusPill({
  label,
  tone = "neutral",
  dot = true,
  className,
}: {
  label: string;
  tone?: Tone;
  dot?: boolean;
  className?: string;
}) {
  return (
    <Badge variant="outline" className={cn(tones[tone], "border-transparent", className)}>
      {dot && <span aria-hidden className="atm-dot size-1.5 rounded-full bg-current" />}
      {label}
    </Badge>
  );
}

export function metaStatusTone(status: string): Tone {
  return status === "ACTIVE" || status === "GENERATED" || status === "APPLIED"
    ? "success"
    : status === "PAUSED" || status === "PENDING" || status === "APPROVED"
      ? "warning"
      : status === "FAILED" || status === "REJECTED" || status === "ERROR"
        ? "destructive"
        : "neutral";
}
