"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type TabItem = { value: string; label: string; content: ReactNode };

/** Tabs acessíveis (setas do teclado) sem dependências extras. */
export function Tabs({
  items,
  defaultValue,
  className,
}: {
  items: TabItem[];
  defaultValue?: string;
  className?: string;
}) {
  const [active, setActive] = useState(defaultValue ?? items[0]?.value);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  function onKeyDown(event: KeyboardEvent, index: number) {
    const handled = ["ArrowRight", "ArrowLeft", "Home", "End"];
    if (!handled.includes(event.key)) return;
    event.preventDefault();
    const next =
      event.key === "ArrowRight"
        ? (index + 1) % items.length
        : event.key === "ArrowLeft"
          ? (index - 1 + items.length) % items.length
          : event.key === "Home"
            ? 0
            : items.length - 1;
    setActive(items[next].value);
    refs.current[next]?.focus();
  }

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div role="tablist" aria-orientation="horizontal" className="flex gap-1 rounded-xl bg-muted p-1">
        {items.map((item, index) => (
          <button
            key={item.value}
            type="button"
            ref={(node) => { refs.current[index] = node; }}
            role="tab"
            id={`tab-${item.value}`}
            aria-selected={active === item.value}
            aria-controls={`panel-${item.value}`}
            tabIndex={active === item.value ? 0 : -1}
            onClick={() => setActive(item.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              "flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active === item.value
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item) => (
        <div
          key={item.value}
          role="tabpanel"
          id={`panel-${item.value}`}
          aria-labelledby={`tab-${item.value}`}
          hidden={active !== item.value}
          tabIndex={0}
          className="atm-animate-in rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
