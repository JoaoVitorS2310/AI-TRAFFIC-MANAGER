import { cn } from "@/lib/utils";

export function SectionTitle({
  title,
  description,
  action,
  index,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  index?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        <div className="atm-section-heading">
          {index && (
            <span aria-hidden className="font-mono text-[11px] font-semibold tracking-widest text-primary">
              {index}
            </span>
          )}
          <h2 className="text-lg font-semibold tracking-tight sm:text-xl">{title}</h2>
        </div>
        {description && <p className="mt-2 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}
