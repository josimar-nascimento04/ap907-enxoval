const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const brlCompact = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

export function money(value: number | null | undefined, opts?: { compact?: boolean }) {
  if (value == null || Number.isNaN(value)) return "—";
  return opts?.compact ? brlCompact.format(value) : brl.format(value);
}

export function percent(value: number) {
  return `${Math.round(value * 100)}%`;
}

export function shortDate(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = iso.length === 10 ? new Date(`${iso}T12:00:00`) : new Date(iso);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Fortaleza" });
}

export function todayISO() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza" }).format(new Date());
  return parts; // YYYY-MM-DD
}

/** "1.234,56" | "1234.56" | "R$ 450" → 1234.56 */
export function parseMoney(input: FormDataEntryValue | string | null | undefined): number | null {
  if (input == null) return null;
  let s = String(input).trim().replace(/[R$\s]/g, "");
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}

export function hostname(url: string | null | undefined) {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}
