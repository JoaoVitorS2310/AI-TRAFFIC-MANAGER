"use client";

import { LockKeyhole } from "lucide-react";

export type HolderField = "cpf" | "cep" | "addressNumber" | "phone";

export type HolderValues = Record<HolderField, string>;

const HOLDER_CSS = `
.hcard{width:100%;color:var(--p-fg,#F1F7FF);font-family:inherit}
.hcard-head{display:flex;align-items:center;gap:11px;margin-bottom:14px}
.hcard-chip{position:relative;flex:none;width:27px;height:20px;border-radius:5px;overflow:hidden;
  background:linear-gradient(135deg,#F6E7B0,#D9B865 52%,#F3DE98);box-shadow:inset 0 0 0 1px rgba(120,90,20,.45),0 2px 6px rgba(0,0,0,.3)}
.hcard-chip::before{content:"";position:absolute;left:0;right:0;top:6px;bottom:6px;border-top:1px solid rgba(120,90,20,.42);border-bottom:1px solid rgba(120,90,20,.42)}
.hcard-chip::after{content:"";position:absolute;left:9px;top:0;bottom:0;border-left:1px solid rgba(120,90,20,.42)}
.hcard-heading{display:flex;flex-direction:column;gap:2px;min-width:0}
.hcard-title{font-size:13px;font-weight:650;letter-spacing:-.01em;line-height:1.2}
.hcard-sub{font-size:11px;line-height:1.2;color:var(--p-soft,rgba(241,247,255,.66))}
.hcard-lock{margin-left:auto;color:#6EE7D8;flex:none}
.hcard-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.hcard-field{display:flex;flex-direction:column;gap:6px;min-width:0}
.hcard-field[data-wide="true"]{grid-column:1/-1}
.hcard-label{font-size:10px;font-weight:650;letter-spacing:.09em;text-transform:uppercase;color:var(--p-soft,rgba(241,247,255,.66))}
.hcard-input{all:unset;box-sizing:border-box;width:100%;height:46px;padding:0 14px;border-radius:14px;
  background:rgba(255,255,255,.06);color:var(--p-fg,#F1F7FF);font-size:14px;font-weight:520;letter-spacing:.01em;font-variant-numeric:tabular-nums;
  caret-color:#00A2FF;box-shadow:inset 0 0 0 1px var(--p-line,rgba(241,247,255,.12)),inset 0 1px 2px rgba(0,40,90,.06);
  transition:box-shadow .22s,background .22s}
.hcard-input::placeholder{color:var(--p-faint,rgba(241,247,255,.45));opacity:1}
.hcard-input:focus{background:rgba(0,162,255,.09);box-shadow:inset 0 0 0 1.5px rgba(0,162,255,.85),0 0 0 4px rgba(0,162,255,.12)}
.hcard-input:focus-visible{outline:none}
.hcard-foot{display:flex;align-items:center;gap:6px;margin-top:12px;font-size:11px;line-height:1.35;color:var(--p-faint,rgba(241,247,255,.45))}
@media (prefers-reduced-motion:reduce){.hcard-input{transition:none}}
`;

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

export function HolderCard({
  fields,
  values,
  onChange,
}: {
  fields: HolderField[];
  values: HolderValues;
  onChange: (field: HolderField, value: string) => void;
}) {
  if (!fields.length) return null;

  return (
    <div className="hcard">
      <style>{HOLDER_CSS}</style>
      <div className="hcard-head">
        <span className="hcard-chip" aria-hidden="true" />
        <span className="hcard-heading">
          <span className="hcard-title">Dados do titular</span>
          <span className="hcard-sub">Como aparecem no cartão</span>
        </span>
        <LockKeyhole className="hcard-lock" size={17} strokeWidth={1.8} aria-hidden="true" />
      </div>
      <div className="hcard-grid">
        {fields.map((field) => {
          const config = FIELDS[field];
          return (
            <label key={field} className="hcard-field" data-wide={fields.length === 1}>
              <span className="hcard-label">{config.label}</span>
              <input
                className="hcard-input"
                value={values[field]}
                onChange={(event) => onChange(field, config.format(event.target.value))}
                placeholder={config.placeholder}
                inputMode={config.inputMode}
                maxLength={config.maxLength}
              />
            </label>
          );
        })}
      </div>
      <p className="hcard-foot">
        Usados apenas para tokenizar o cartão. Nenhum dado do cartão é salvo.
      </p>
    </div>
  );
}
