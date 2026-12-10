"use client";

import { WaterCard } from "@/components/ui/liquid-glass-checkout";

export type HolderField = "cpf" | "cep" | "addressNumber" | "phone";
export type HolderValues = Record<HolderField, string>;

/** Helpers do checkout para a água seguir os campos dentro do painel. */
export type HolderFieldHelpers = {
  bind: (key: string) => (el: HTMLInputElement | null) => void;
  focus: (key: string) => void;
};

const digits = (value: string) => value.replace(/\D/g, "");

function formatCpf(value: string) {
  const d = digits(value).slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

function formatCep(value: string) {
  const d = digits(value).slice(0, 8);
  return d.length <= 5 ? d : `${d.slice(0, 5)}-${d.slice(5)}`;
}

function formatPhone(value: string) {
  const d = digits(value).slice(0, 11);
  if (!d) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

const FIELDS: Record<HolderField, { label: string; placeholder: string; inputMode: "numeric" | "tel" | "text"; maxLength: number; format: (v: string) => string }> = {
  cpf: { label: "CPF do titular", placeholder: "000.000.000-00", inputMode: "numeric", maxLength: 14, format: formatCpf },
  cep: { label: "CEP", placeholder: "00000-000", inputMode: "numeric", maxLength: 9, format: formatCep },
  addressNumber: { label: "Número do endereço", placeholder: "123", inputMode: "text", maxLength: 20, format: (v) => v.slice(0, 20) },
  phone: { label: "Telefone com DDD", placeholder: "(62) 99999-0000", inputMode: "tel", maxLength: 15, format: formatPhone },
};

/** Mesmo cartão líquido do pagamento, com os dados do titular em destaque. */
export function HolderCard({ values, width }: { values: HolderValues; width: number }) {
  return (
    <div role="group" aria-label="Dados do titular">
      <WaterCard
        theme="sky"
        number={formatCpf(values.cpf) || "000.000.000-00"}
        name={formatPhone(values.phone) || "(00) 00000-0000"}
        expiry={formatCep(values.cep) || "00000-000"}
        cvc={values.addressNumber || "000"}
        brand="TITULAR"
        level={0.42}
        bubbles
        interactive
        live
        width={width}
        labels={{ holder: "Telefone", expires: "CEP", fine: "Dados usados para tokenizar o cartão" }}
      />
    </div>
  );
}

/** Campos do titular, renderizados dentro do painel de pagamento. */
export function HolderFields({
  fields,
  values,
  onChange,
  helpers,
}: {
  fields: HolderField[];
  values: HolderValues;
  onChange: (field: HolderField, value: string) => void;
  helpers: HolderFieldHelpers;
}) {
  if (!fields.length) return null;
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {fields.map((field) => {
        const config = FIELDS[field];
        return (
          <label key={field} className="flex min-w-0 flex-col gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--p-soft)]">
              {config.label}
            </span>
            <input
              ref={helpers.bind(field)}
              className="hf-input h-11 w-full rounded-xl bg-white/5 px-3 text-[13px] tabular-nums text-[var(--p-fg)] caret-[#00A2FF] shadow-[inset_0_0_0_1px_var(--p-line)] outline-none transition focus:shadow-[inset_0_0_0_1.5px_#00A2FF,0_0_0_4px_rgba(0,162,255,.12)] placeholder:text-[var(--p-faint)]"
              value={values[field]}
              onChange={(event) => onChange(field, config.format(event.target.value))}
              onFocus={() => helpers.focus(field)}
              placeholder={config.placeholder}
              inputMode={config.inputMode}
              maxLength={config.maxLength}
            />
          </label>
        );
      })}
    </div>
  );
}
