const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const integer = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

/** Valores monetários são guardados em centavos em todo o sistema. */
export function formatCents(cents: number): string {
  return currency.format(cents / 100);
}

export function formatNumber(value: number): string {
  return integer.format(value);
}

export function formatPercent(ratio: number, digits = 2): string {
  return `${(ratio * 100).toFixed(digits).replace(".", ",")}%`;
}

export function formatDate(date: Date | string): string {
  const value = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(value);
}
