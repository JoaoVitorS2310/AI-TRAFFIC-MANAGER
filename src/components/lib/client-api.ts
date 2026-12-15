/**
 * Utilitários pequenos para os painéis que consomem as APIs do painel.
 * Nada aqui conhece o banco ou o servidor: apenas normaliza respostas JSON
 * e produz texto seguro para exibir em pt-BR.
 */

export type JsonRecord = Record<string, unknown>;

export type ApiResult = {
  ok: boolean;
  status: number;
  data: JsonRecord;
  error: string | null;
  blocked: boolean;
};

export function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : {};
}

/** Aceita tanto um array quanto envelope { plans: [], assets: [], ... }. */
export function asArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  const record = asRecord(value);
  for (const key of [
    "plans",
    "assets",
    "creatives",
    "edits",
    "transactions",
    "proposals",
    "items",
    "results",
  ]) {
    if (Array.isArray(record[key])) return record[key] as unknown[];
  }
  return [];
}

export function pick(record: JsonRecord, keys: string[]): unknown {
  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return null;
}

export function asId(value: unknown): string | null {
  if (typeof value === "string" || typeof value === "number") {
    const text = String(value).trim();
    return text ? text : null;
  }
  const record = asRecord(value);
  return asId(pick(record, ["id", "assetId", "planId", "editId"]));
}

const labels: Record<string, string> = {
  id: "Identificador",
  title: "Título",
  name: "Nome",
  objective: "Objetivo",
  audience: "Público",
  niche: "Nicho ou público",
  city: "Cidade ou região",
  link: "Link",
  budget: "Orçamento",
  video: "Vídeo",
  placements: "Onde o anúncio aparece",
  placement: "Onde o anúncio aparece",
  needed: "O que será necessário",
  destination: "Destino",
  status: "Situação",
  createdAt: "Criado em",
  updatedAt: "Atualizado em",
  savedAt: "Salvo em",
  format: "Formato",
  notes: "Observações",
  assetId: "Criativo",
  plan: "Plano",
  preview: "Prévia",
  summary: "Resumo",
  details: "Detalhes",
  amountCents: "Valor",
  balanceCents: "Saldo",
  description: "Descrição",
  phone: "Telefone",
  verified: "Verificado",
  enabled: "Ativo",
  optedIn: "Notificações ativadas",
  reason: "Motivo",
  currentValueJson: "Antes",
  proposedValueJson: "Depois",
  expectedImpact: "Impacto esperado",
  actionType: "Alteração",
  targetMetaId: "Alvo",
  limitsCheckJson: "Limites verificados",
  decision: "Decisão",
  answersJson: "Respostas",
  previewJson: "Prévia",
  planJson: "Plano de edição",
  monthlyBudgetCents: "Orçamento mensal",
  dailyBudgetCents: "Orçamento diário",
  blockedReason: "Motivo do bloqueio",
  metaCampaignId: "Campanha na Meta",
  sendingEnabled: "Envio habilitado",
  note: "Observação",
  fileName: "Arquivo",
  originalName: "Arquivo",
  size: "Tamanho",
  created: "Criado",
};

export function labelize(key: string): string {
  if (labels[key]) return labels[key];
  const readable = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();
  return readable ? readable.charAt(0).toLocaleUpperCase("pt-BR") + readable.slice(1) : key;
}

/** Valores de enum que vazam da API e aparecem para o cliente. */
const valueLabels: Record<string, string> = {
  NONE: "Não configurado",
  PENDING: "Pendente",
  PENDING_VERIFICATION: "Aguardando verificação",
  VERIFIED: "Verificado",
  OPTED_IN: "Ativado",
  OPTED_OUT: "Desativado",
  ACTIVE: "Ativo",
  PAUSED: "Pausado",
  DRAFT: "Rascunho",
  APPROVED: "Aprovado",
  APPLIED: "Aplicado",
  REJECTED: "Rejeitado",
  FAILED: "Falhou",
  TRIALING: "Em teste",
  CANCELED: "Cancelado",
  PAST_DUE: "Pagamento pendente",
};

/** Converte qualquer valor recebido da API em texto seguro para React. */
export function display(value: unknown): string {
  if (value === null || value === undefined) return "-";
  if (typeof value === "string") {
    const text = value.trim();
    return valueLabels[text] ?? (text || "-");
  }
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "-";
  if (typeof value === "boolean") return value ? "Sim" : "Não";
  if (value instanceof Date) return dateLabel(value.toISOString()) ?? "-";
  if (Array.isArray(value)) {
    const items = value.map(display).filter((item) => item !== "-");
    return items.length > 0 ? items.join(", ") : "-";
  }
  const entries = Object.entries(asRecord(value))
    .filter(([key]) => !key.startsWith("_"))
    .map(([key, item]) => `${labelize(key)}: ${display(item)}`);
  return entries.length > 0 ? entries.join(" · ") : "-";
}

/** Achata envelope { answers, preview, summary } em linhas legíveis. */
export function flattenRows(
  record: JsonRecord,
  nestedKeys: string[] = [
    "answers",
    "answersJson",
    "preview",
    "previewJson",
    "plan",
    "planJson",
    "summary",
    "details",
  ],
): Array<{ label: string; value: unknown }> {
  const rows: Array<{ label: string; value: unknown }> = [];
  for (const [key, value] of Object.entries(record)) {
    if (key.startsWith("_") || value === null || value === undefined || value === "") continue;
    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      !(value instanceof Date) &&
      nestedKeys.includes(key)
    ) {
      rows.push(...flattenRows(asRecord(value), nestedKeys));
      continue;
    }
    rows.push({ label: labelize(key), value });
  }
  return rows;
}

export function dateLabel(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return null;
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export function centsFrom(value: unknown): number {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : 0;
}

/** Converte o valor digitado em reais para centavos, sem inventar valores. */
export function reaisToCents(input: string): number | null {
  const cleaned = input.trim().replace(/\s|R\$/gi, "");
  if (!cleaned) return null;
  let normalized = cleaned;
  if (cleaned.includes(",") && cleaned.includes(".")) {
    normalized = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (cleaned.includes(",")) {
    normalized = cleaned.replace(",", ".");
  } else if (/^\d+\.\d{3}$/.test(cleaned)) {
    normalized = cleaned.replace(".", "");
  }
  const number = Number(normalized);
  if (!Number.isFinite(number) || number <= 0) return null;
  return Math.round(number * 100);
}

export async function requestJson(url: string, init?: RequestInit): Promise<ApiResult> {
  try {
    const response = await fetch(url, { ...init, cache: "no-store" });
    const payload: unknown = await response.json().catch(() => null);
    const data = asRecord(payload);
    const blocked = data.blocked === true;
    const error =
      typeof data.error === "string" && data.error.trim()
        ? data.error
        : response.ok
          ? null
          : `Não foi possível concluir a solicitação (${response.status}).`;
    return { ok: response.ok, status: response.status, data, error, blocked };
  } catch {
    return {
      ok: false,
      status: 0,
      data: {},
      error: "Não foi possível conectar ao serviço. Tente novamente em instantes.",
      blocked: false,
    };
  }
}
