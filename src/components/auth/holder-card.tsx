"use client";

import { LockKeyhole } from "lucide-react";

export type HolderField = "cpf" | "cep" | "addressNumber" | "phone";
export type HolderValues = Record<HolderField, string>;

/** Helpers do checkout para a água seguir os campos dentro do painel. */
export type HolderFieldHelpers = {
  bind: (key: string) => (el: HTMLInputElement | null) => void;
  focus: (key: string) => void;
};

const CARD_CSS = `
.hcard{position:relative;box-sizing:border-box;overflow:hidden;padding:13px 14px;border-radius:16px;
  color:#F1F7FF;font-family:ui-sans-serif,-apple-system,"SF Pro Text","Segoe UI",system-ui,sans-serif;-webkit-font-smoothing:antialiased;
  background:linear-gradient(150deg,#1C3B6B,#0A1936 62%,#071126);
  box-shadow:inset 0 1px 1px rgba(255,255,255,.3),inset 0 0 0 1px rgba(255,255,255,.18),0 18px 40px -26px rgba(0,40,90,.7)}
.hcard::after{content:"";position:absolute;left:-30%;top:-70%;width:60%;height:240%;transform:rotate(14deg);pointer-events:none;
  background:linear-gradient(90deg,transparent,rgba(255,255,255,.13),transparent)}
.hcard-top{position:relative;z-index:1;display:flex;align-items:center;gap:9px}
.hcard-chip{position:relative;flex:none;width:24px;height:18px;border-radius:5px;overflow:hidden;
  background:linear-gradient(135deg,#F6E7B0,#D9B865 52%,#F3DE98);box-shadow:inset 0 0 0 1px rgba(120,90,20,.45)}
.hcard-chip::before{content:"";position:absolute;left:0;right:0;top:5px;bottom:5px;border-top:1px solid rgba(120,90,20,.42);border-bottom:1px solid rgba(120,90,20,.42)}
.hcard-chip::after{content:"";position:absolute;left:8px;top:0;bottom:0;border-left:1px solid rgba(120,90,20,.42)}
.hcard-brand{font-size:9px;font-weight:650;letter-spacing:.11em;text-transform:uppercase;color:rgba(241,247,255,.7)}
.hcard-lock{margin-left:auto;color:#6EE7D8;flex:none}
.hcard-number{position:relative;z-index:1;margin-top:12px;font-size:13px;font-weight:560;letter-spacing:.06em;font-variant-numeric:tabular-nums;white-space:nowrap}
.hcard-bottom{position:relative;z-index:1;display:flex;gap:14px;margin-top:8px}
.hcard-cell{display:flex;flex-direction:column;gap:2px;min-width:0}
.hcard-key{font-size:8px;font-weight:650;letter-spacing:.1em;text-transform:uppercase;color:rgba(241,247,255,.62)}
.hcard-val{font-size:10px;font-weight:560;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
`;

const FIELDS_CSS = `
.hf-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.hf-field{display:flex;flex-direction:column;gap:6px;min-width:0}
.hf-label{font-size:10px;font-weight:650;letter-spacing:.09em;text-transform:uppercase;color:var(--p-soft,rgba(241,247,255,.66))}
.hf-input{all:unset;box-sizing:border-box;width:100%;height:44px;padding:0 12px;border-radius:14px;
  background:rgba(255,255,255,.06);color:var(--p-fg,#F1F7FF);font-size:13px;font-weight:520;letter-spacing:.01em;font-variant-numeric:tabular-nums;
  caret-color:#00A2FF;box-shadow:inset 0 0 0 1px var(--p-line,rgba(241,247,255,.12)),inset 0 1px 2px rgba(0,40,90,.06);
  transition:box-shadow .22s,background .22s}
.hf-input::placeholder{color:var(--p-faint,rgba(241,247,255,.45));opacity:1}
.hf-input:focus{background:rgba(0,162,255,.09);box-shadow:inset 0 0 0 1.5px rgba(0,162,255,.85),0 0 0 4px rgba(0,162,255,.12)}
.hf-input:focus-visible{outline:none}
@media (prefers-reduced-motion:reduce){.hf-input{transition:none}}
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

/** Cartão visual do titular — mesmo tamanho e proporção do cartão de pagamento. */
export function HolderCard({ values, width }: { values: HolderValues; width: number }) {
  return (
    <div className="hcard" style={{ width, aspectRatio: "1.586" }} aria-label="Dados do titular">
      <style>{CARD_CSS}</style>
      <div className="hcard-top">
        <span className="hcard-chip" aria-hidden="true" />
        <span className="hcard-brand">Dados do titular</span>
        <LockKeyhole className="hcard-lock" size={15} strokeWidth={1.8} aria-hidden="true" />
      </div>
      <div className="hcard-number">{values.cpf || "000.000.000-00"}</div>
      <div className="hcard-bottom">
        <div className="hcard-cell">
          <span className="hcard-key">CEP</span>
          <span className="hcard-val">{values.cep || "00000-000"}</span>
        </div>
        <div className="hcard-cell">
          <span className="hcard-key">Telefone</span>
          <span className="hcard-val">{values.phone || "(00) 00000-0000"}</span>
        </div>
      </div>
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
    <div className="hf-grid">
      <style>{FIELDS_CSS}</style>
      {fields.map((field) => {
        const config = FIELDS[field];
        return (
          <label key={field} className="hf-field">
            <span className="hf-label">{config.label}</span>
            <input
              ref={helpers.bind(field)}
              className="hf-input"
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
