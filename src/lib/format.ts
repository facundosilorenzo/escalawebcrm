export const eur = (n: number | null) =>
  n == null ? "–" : new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

export function relDay(iso: string | null): { text: string; overdue: boolean; today: boolean } | null {
  if (!iso) return null;
  const d = new Date(iso);
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(d) - start(new Date())) / 86400000);
  const text =
    diff === 0 ? "Hoy" : diff === 1 ? "Mañana" : diff === -1 ? "Ayer" : diff < 0 ? `Hace ${-diff} días` : d.toLocaleDateString("es-ES", { day: "numeric", month: "short" });
  return { text, overdue: diff < 0, today: diff === 0 };
}

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
