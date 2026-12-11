import { cn } from "@/lib/utils";

/**
 * Tubarão estilizado em uma única silhueta. Usa currentColor, então acompanha
 * o token de marca nos temas claro e escuro sem duplicar cores.
 */
export function SharkMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={cn("size-5", className)}
    >
      <path d="M22.1 11.7c-2.9-.1-5.7-1.2-8-3.2l-1.4-2.4c-.2-.4-.8-.4-1 0L10.3 8.4C7.8 7.9 5.2 8.5 3.1 10.2L1.6 11.4l1.9.5c1.6.4 3.3.5 4.9.3l1.6 2.8c.2.4.8.4 1 0l1.4-2.3c2.3-.4 4.5-1.3 6.3-2.6l1.6-.6c.4-.2.4-.7 0-.9l-1.2-.9Z" />
      <path d="M8.5 7.8 7.2 4.5q-.3-.8.5-1L11.6 6.8Z" />
    </svg>
  );
}
