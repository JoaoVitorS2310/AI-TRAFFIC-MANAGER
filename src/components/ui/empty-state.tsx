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
        "atm-surface-raised mx-auto flex min-h-52 w-full max-w-2xl flex-col items-center justify-center rounded-2xl border border-border px-6 py-10 text-center",
        className,
      )}
    >
      <div className="relative flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary shadow-[var(--atm-shadow-sm)]">
        <EmptyIllustration className="absolute -inset-x-4 -bottom-3 h-16 w-full opacity-20" />
        <Icon aria-hidden className="relative size-5" />
      </div>
      <p className="mt-4 text-lg font-semibold text-balance">{title}</p>
      <p className="mt-2 max-w-sm text-base leading-relaxed text-pretty text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
