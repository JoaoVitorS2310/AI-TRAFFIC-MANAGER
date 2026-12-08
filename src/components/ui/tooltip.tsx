import * as React from "react";

/** Tooltip leve: usa title/aria-label nativos, sem biblioteca adicional. */
export function Tooltip({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={className} title={label} aria-label={label}>
      {children}
    </span>
  );
}
