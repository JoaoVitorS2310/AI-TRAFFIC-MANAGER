import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyIllustration } from "@/components/ui/premium";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "atm-surface-raised flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 py-12 text-center",
        className,
      )}
    >
      <div className="relative flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary shadow-[var(--atm-shadow-sm)]">
        <EmptyIllustration className="absolute -inset-x-4 -bottom-3 h-16 w-full opacity-30" />
        <Icon aria-hidden className="relative size-5" />
      </div>
      <p className="mt-4 text-base font-semibold text-balance">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-pretty text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
