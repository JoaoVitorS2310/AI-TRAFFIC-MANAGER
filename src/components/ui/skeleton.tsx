import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("atm-shimmer rounded-md bg-muted/80", className)}
    />
  );
}

export function CardSkeleton() {
  return (
    <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-[var(--atm-shadow-sm)]">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="mt-4 h-8 w-2/3" />
      <Skeleton className="mt-4 h-3 w-1/2" />
    </div>
  );
}
