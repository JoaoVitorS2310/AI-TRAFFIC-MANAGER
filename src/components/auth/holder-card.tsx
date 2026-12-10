"use client";

import * as React from "react";
import { LockKeyhole } from "lucide-react";
import { useWater } from "@/components/ui/liquid-glass-checkout";

export type HolderField = "cpf" | "cep" | "addressNumber" | "phone";

export type HolderValues = Record<HolderField, string>;

/** Largura do cartão de titular alinhada à do cartão de pagamento. */
export type HolderWaterHelpers = { width: number };

const HOLDER_CSS = `
.hcard{position:relative;isolation:isolate;box-sizing:border-box;padding:16px;border-radius:20px;
  color:var(--p-fg,#F1F7FF);font-family:inherit}
.hcard::before{content:"";position:absolute;inset:0;z-index:-2;border-radius:inherit;
  background:var(--p-tint,rgba(10,18,40,.3));
  -webkit-backdrop-filter:blur(14px) saturate(1.2) brightness(1.06);backdrop-filter:blur(14px) saturate(1.2) brightness(1.06);
  box-shadow:inset 0 1px 1px var(--p-rim,rgba(255,255,255,.3)),inset 0 0 0 1px rgba(255,255,255,.18),0 18px 40px -26px rgba(0,40,90,.55)}
.hcard-water{position:absolute;left:-14px;top:-14px;z-index:-1;pointer-events:none}
.hcard[data-gl="off"] .hcard-water{display:none}
.hcard-face{position:relative;overflow:hidden;margin-bottom:16px;padding:13px 14px;border-radius:14px;
  background:linear-gradient(145deg,rgba(88,150,235,.24),rgba(8,22,50,.62));
  box-shadow:inset 0 1px 1px rgba(255,255,255,.28),inset 0 0 0 1px rgba(255,255,255,.16)}
.hcard-face::after{content:"";position:absolute;left:-20%;top:-60%;width:60%;height:220%;transform:rotate(14deg);pointer-events:none;
  background:linear-gradient(90deg,transparent,rgba(255,255,255,.12),transparent)}
.hcard-face-top{position:relative;z-index:1;display:flex;align-items:center;gap:9px}
.hcard-chip{position:relative;flex:none;width:27px;height:20px;border-radius:5px;overflow:hidden;
  background:linear-gradient(135deg,#F6E7B0,#D9B865 52%,#F3DE98);box-shadow:inset 0 0 0 1px rgba(120,90,20,.45),0 2px 6px rgba(0,0,0,.3)}
.hcard-chip::before{content:"";position:absolute;left:0;right:0;top:6px;bottom:6px;border-top:1px solid rgba(120,90,20,.42);border-bottom:1px solid rgba(120,90,20,.42)}
.hcard-chip::after{content:"";position:absolute;left:9px;top:0;bottom:0;border-left:1px solid rgba(120,90,20,.42)}
.hcard-brand{font-size:10px;font-weight:650;letter-spacing:.12em;text-transform:uppercase;color:var(--p-soft,rgba(241,247,255,.66))}
.hcard-lock{margin-left:auto;color:#6EE7D8;flex:none}
.hcard-face-number{position:relative;z-index:1;margin-top:14px;font-size:15px;font-weight:560;letter-spacing:.08em;font-variant-numeric:tabular-nums;white-space:nowrap}
.hcard-face-bottom{position:relative;z-index:1;display:flex;gap:16px;margin-top:9px}
.hcard-face-cell{display:flex;flex-direction:column;gap:2px;min-width:0}
.hcard-face-key{font-size:8px;font-weight:650;letter-spacing:.1em;text-transform:uppercase;color:var(--p-soft,rgba(241,247,255,.66))}
.hcard-face-val{font-size:11px;font-weight:560;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hcard-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.hcard[data-compact="true"] .hcard-grid{grid-template-columns:1fr}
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
  helpers,
}: {
  fields: HolderField[];
  values: HolderValues;
  onChange: (field: HolderField, value: string) => void;
  helpers: HolderWaterHelpers;
}) {
  const panelRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const fieldRefs = React.useRef<Record<string, HTMLInputElement | null>>({});
  const [focused, setFocused] = React.useState<HolderField | null>(null);
  const water = useWater(panelRef, canvasRef, () => {
    const panel = panelRef.current;
    const el = focused ? fieldRefs.current[focused] : null;
    if (!panel || !el) return null;
    const pr = panel.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    return {
      x: 14 + b.left - pr.left + b.width / 2,
      y: 14 + b.top - pr.top + b.height / 2,
      w: Math.max(10, b.width / 2 - 3),
      h: Math.max(10, b.height / 2 - 3),
      r: 11,
    };
  }, "dark");

  const previous = React.useRef<HolderField | null>(null);
  React.useEffect(() => {
    if (previous.current && previous.current !== focused) water.flow(90);
    previous.current = focused;
  }, [focused, water]);
  React.useEffect(() => { water.loop() }, [values, water]);

  if (!fields.length) return null;

  return (
    <div
      ref={panelRef}
      className="hcard"
      data-compact={helpers.width < 300}
      data-gl={water.gl ? "on" : "off"}
      style={{ width: helpers.width }}
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse") return;
        const pr = panelRef.current?.getBoundingClientRect();
        if (pr) water.pointer(event.clientX - pr.left + 14, event.clientY - pr.top + 14, true);
      }}
      onPointerLeave={() => water.pointer(0, 0, false)}
      onPointerDown={(event) => {
        const pr = panelRef.current?.getBoundingClientRect();
        if (pr) water.ripple(event.clientX - pr.left + 14, event.clientY - pr.top + 14, 0.6);
      }}
    >
      <style>{HOLDER_CSS}</style>
      <span className="hcard-water" aria-hidden="true">
        <canvas ref={canvasRef} />
      </span>
      <div className="hcard-face" aria-hidden="true">
        <div className="hcard-face-top">
          <span className="hcard-chip" />
          <span className="hcard-brand">Dados do titular</span>
          <LockKeyhole className="hcard-lock" size={16} strokeWidth={1.8} />
        </div>
        <div className="hcard-face-number">{values.cpf || "000.000.000-00"}</div>
        <div className="hcard-face-bottom">
          <div className="hcard-face-cell">
            <span className="hcard-face-key">CEP</span>
            <span className="hcard-face-val">{values.cep || "00000-000"}</span>
          </div>
          <div className="hcard-face-cell">
            <span className="hcard-face-key">Telefone</span>
            <span className="hcard-face-val">{values.phone || "(00) 00000-0000"}</span>
          </div>
        </div>
      </div>
      <div className="hcard-grid">
        {fields.map((field) => {
          const config = FIELDS[field];
          return (
            <label
              key={field}
              className="hcard-field"
              data-wide={fields.length === 1}
            >
              <span className="hcard-label">{config.label}</span>
              <input
                ref={(el) => { fieldRefs.current[field] = el }}
                className="hcard-input"
                value={values[field]}
                onChange={(event) => onChange(field, config.format(event.target.value))}
                onFocus={() => setFocused(field)}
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
