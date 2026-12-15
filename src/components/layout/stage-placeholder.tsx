import { Construction } from "lucide-react";

type StagePlaceholderProps = {
  title: string;
  stage: string;
  description: string;
};

/** Aviso honesto de etapa não implementada. Nunca exibe dados simulados como reais. */
export function StagePlaceholder({ title, stage, description }: StagePlaceholderProps) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-10 text-center">
      <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
        <Construction aria-hidden className="size-6" />
      </div>
      <h1 tabIndex={-1} className="rounded-sm text-2xl font-semibold tracking-[-0.02em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{title}</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">{description}</p>
      <span className="mt-6 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
        {stage}
      </span>
    </div>
  );
}
