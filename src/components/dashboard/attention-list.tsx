import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { CircleCheck } from "lucide-react";

export type AttentionItem = {
  id: string;
  title: string;
  reason: string;
  action: string;
  href: string;
  icon: LucideIcon;
};

const actionLink =
  "inline-flex min-h-11 shrink-0 items-center rounded-sm text-sm font-medium text-primary underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/**
 * Até três pendências reais do cliente, em linguagem simples. Sem grade de
 * cartões: uma lista com fios, ícone e uma ação por linha.
 */
export function AttentionList({ items }: { items: AttentionItem[] }) {
  return (
    <section aria-labelledby="atencao-title" className="flex flex-col gap-4">
      <h2 id="atencao-title" className="text-xl font-semibold tracking-[-0.01em]">
        O que merece sua atenção
      </h2>

      {items.length === 0 ? (
        <div className="flex items-start gap-3">
          <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-success" />
          <div>
            <p className="text-base font-medium leading-snug">Nada precisa de você agora.</p>
            <p className="mt-1 max-w-[64ch] text-base leading-relaxed text-muted-foreground">
              Perfil completo, conta Meta conectada e nenhuma proposta aguardando decisão.
            </p>
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-3 py-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span
                  aria-hidden
                  className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xs bg-secondary text-primary"
                >
                  <item.icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-base font-medium leading-snug text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-1 max-w-[62ch] text-base leading-relaxed text-muted-foreground">
                    {item.reason}
                  </p>
                </div>
              </div>
              <Link href={item.href} className={`${actionLink} sm:mt-1`}>
                {item.action}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
