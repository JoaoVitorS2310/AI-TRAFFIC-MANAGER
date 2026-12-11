import * as React from "react";
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "info" | "success" | "warning" | "destructive";

const variants: Record<Variant, { wrap: string; icon: React.ElementType }> = {
  info: { wrap: "border-primary/25 bg-primary-soft text-foreground", icon: Info },
  success: { wrap: "border-success/25 bg-success-soft text-foreground", icon: CheckCircle2 },
  warning: { wrap: "border-warning/30 bg-warning-soft text-foreground", icon: TriangleAlert },
  destructive: { wrap: "border-destructive/30 bg-destructive/10 text-foreground", icon: AlertCircle },
};

export function Alert({
  variant = "info",
  title,
  children,
  className,
  role,
}: {
  variant?: Variant;
  title?: string;
  children?: React.ReactNode;
  className?: string;
  role?: React.AriaRole;
}) {
  const config = variants[variant];
  const Icon = config.icon;
  return (
    <div
      role={role}
      className={cn("atm-state-in flex items-start gap-3 rounded-xl border p-5 text-sm shadow-[var(--atm-shadow-sm)]", config.wrap, className)}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-muted-foreground">{children}</div>}
      </div>
    </div>
  );
}
