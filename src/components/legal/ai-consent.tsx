"use client";

import { useId, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

export type AiConsentProps = {
  /** Controlado: quando informado, o componente não mantém estado próprio. */
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  className?: string;
};

/**
 * Aviso LGPD: as conversas são enviadas a um provedor externo de IA.
 * O consentimento deve ser explícito — sem marcar, o chamador deve bloquear o envio.
 */
export function AiConsent({
  checked,
  defaultChecked = false,
  onCheckedChange,
  className,
}: AiConsentProps) {
  const id = useId();
  const [internal, setInternal] = useState(defaultChecked);
  const isChecked = checked ?? internal;

  function change(next: boolean) {
    if (checked === undefined) setInternal(next);
    onCheckedChange?.(next);
  }

  return (
    <Alert variant="warning" title="Privacidade e uso de IA" className={cn("flex-col", className)}>
      <p>
        Ao usar o assistente, o texto das suas mensagens e o contexto de campanhas são enviados ao
        provedor de IA contratado (Gemini ou OpenAI) para gerar respostas e diagnósticos. Não envie
        dados pessoais de pacientes ou informações confidenciais que não possam ser compartilhados.
      </p>
      <label htmlFor={id} className="mt-3 flex cursor-pointer items-start gap-3 text-sm font-medium text-foreground">
        <input
          id={id}
          type="checkbox"
          checked={isChecked}
          onChange={(event) => change(event.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-primary"
        />
        <span>
          Li o aviso e autorizo expressamente o envio das mensagens desta conversa ao provedor de IA.
        </span>
      </label>
      {!isChecked && (
        <p className="text-xs text-muted-foreground">
          É necessário marcar a autorização antes de enviar mensagens ao assistente.
        </p>
      )}
    </Alert>
  );
}
