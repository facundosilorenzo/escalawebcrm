import clsx from "clsx";
import { scoreBand } from "@/lib/scoring";

export function ScoreBadge({ score, size = "md" }: { score: number | null; size?: "sm" | "md" }) {
  const band = scoreBand(score);
  const cls =
    band === "alta"
      ? "bg-emerald-100 text-emerald-800 ring-emerald-200"
      : band === "media"
        ? "bg-amber-100 text-amber-800 ring-amber-200"
        : band === "baja"
          ? "bg-slate-100 text-slate-600 ring-slate-200"
          : "bg-slate-50 text-slate-400 ring-slate-200";
  return (
    <span
      title={band ? `Oportunidad ${band}` : "Sin puntuar"}
      className={clsx(
        "inline-flex items-center justify-center rounded-full font-semibold tabular-nums ring-1",
        size === "sm" ? "h-6 min-w-9 px-1.5 text-xs" : "h-8 min-w-11 px-2 text-sm",
        cls,
      )}
    >
      {score ?? "–"}
    </span>
  );
}

export function Stars({ rating, reviews }: { rating: number | null; reviews: number | null }) {
  if (rating == null) return <span className="text-slate-400">Sin reseñas</span>;
  return (
    <span className="whitespace-nowrap">
      <span className="text-amber-500">★</span> {rating.toFixed(1).replace(".", ",")}{" "}
      <span className="text-slate-500">({reviews ?? 0})</span>
    </span>
  );
}

export function Tag({ children, color = "slate" }: { children: React.ReactNode; color?: "slate" | "red" | "blue" | "green" }) {
  const map = {
    slate: "bg-slate-100 text-slate-700",
    red: "bg-rose-50 text-rose-700",
    blue: "bg-brand-50 text-brand-700",
    green: "bg-emerald-50 text-emerald-700",
  };
  return <span className={clsx("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium", map[color])}>{children}</span>;
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function webLabel(url: string | null) {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
