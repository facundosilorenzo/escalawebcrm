"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Check, ExternalLink, Globe, List, Loader2, Map as MapIcon, Phone, Plus, Search } from "lucide-react";
import clsx from "clsx";
import type { PlaceResult } from "@/lib/types";
import { ScoreBadge, Stars, Tag, webLabel } from "@/components/ui";

const ResultsMap = dynamic(() => import("@/components/ResultsMap"), {
  ssr: false,
  loading: () => <div className="grid h-[520px] place-items-center rounded-xl bg-slate-100 text-sm text-slate-500">Cargando mapa…</div>,
});

const SUGGESTIONS = ["peluquerías", "restaurantes", "clínicas dentales", "talleres mecánicos", "fisioterapeutas", "floristerías"];

interface Form {
  keyword: string;
  area: string;
  radiusKm: number;
  minRating: string;
  minReviews: string;
  maxReviews: string;
  onlyWithoutWebsite: boolean;
  hideChains: boolean;
}

export default function SearchView() {
  const [form, setForm] = useState<Form>({
    keyword: "peluquerías",
    area: "Málaga",
    radiusKm: 5,
    minRating: "4",
    minReviews: "10",
    maxReviews: "200",
    onlyWithoutWebsite: false,
    hideChains: true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<PlaceResult[] | null>(null);
  const [center, setCenter] = useState<{ lat: number; lng: number } | null>(null);
  const [demo, setDemo] = useState(false);
  const [view, setView] = useState<"lista" | "mapa">("lista");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const selectable = useMemo(() => (results ?? []).filter((r) => !r.inCrm), [results]);

  async function search(e?: React.FormEvent) {
    e?.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    setSelected(new Set());
    const num = (s: string) => (s.trim() === "" ? null : Number(s));
    const res = await fetch("/api/places/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        keyword: form.keyword,
        area: form.area,
        radiusKm: form.radiusKm,
        minRating: num(form.minRating),
        minReviews: num(form.minReviews),
        maxReviews: num(form.maxReviews),
        onlyWithoutWebsite: form.onlyWithoutWebsite,
        hideChains: form.hideChains,
      }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return setError(data.error ?? "Error en la búsqueda");
    setResults(data.results);
    setCenter(data.center);
    setDemo(data.demo);
  }

  async function add(ids: string[]) {
    const places = (results ?? []).filter((r) => ids.includes(r.placeId) && !r.inCrm);
    if (!places.length) return;
    setAdding(true);
    const res = await fetch("/api/leads/from-places", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ places, source: `Google Places · búsqueda "${form.keyword}" en ${form.area}` }),
    });
    const data = await res.json();
    setAdding(false);
    if (!res.ok) return setError(data.error ?? "No se pudo añadir");
    setResults((prev) => prev?.map((r) => (ids.includes(r.placeId) ? { ...r, inCrm: true } : r)) ?? null);
    setSelected(new Set());
    setNotice(
      `${data.added} ${data.added === 1 ? "negocio añadido" : "negocios añadidos"} al CRM` +
        (data.skipped ? ` (${data.skipped} ya estaban)` : ""),
    );
  }

  function toggle(id: string) {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

  return (
    <div className="space-y-5">
      <form onSubmit={search} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-12">
          <label className="md:col-span-4">
            <span className="mb-1 block text-xs font-medium text-slate-600">Categoría o palabra clave</span>
            <input className={input} value={form.keyword} onChange={(e) => set("keyword", e.target.value)} placeholder="ej. peluquerías" />
          </label>
          <label className="md:col-span-3">
            <span className="mb-1 block text-xs font-medium text-slate-600">Ciudad o zona</span>
            <input className={input} value={form.area} onChange={(e) => set("area", e.target.value)} placeholder="ej. Málaga, Torremolinos" />
          </label>
          <label className="md:col-span-2">
            <span className="mb-1 block text-xs font-medium text-slate-600">Radio: {form.radiusKm} km</span>
            <input type="range" min={1} max={30} value={form.radiusKm} onChange={(e) => set("radiusKm", Number(e.target.value))} className="mt-2 w-full accent-brand-600" />
          </label>
          <label className="md:col-span-1">
            <span className="mb-1 block text-xs font-medium text-slate-600">Nota mín.</span>
            <input className={input} inputMode="decimal" value={form.minRating} onChange={(e) => set("minRating", e.target.value)} />
          </label>
          <label className="md:col-span-1">
            <span className="mb-1 block text-xs font-medium text-slate-600">Reseñas mín.</span>
            <input className={input} inputMode="numeric" value={form.minReviews} onChange={(e) => set("minReviews", e.target.value)} />
          </label>
          <label className="md:col-span-1">
            <span className="mb-1 block text-xs font-medium text-slate-600">Reseñas máx.</span>
            <input className={input} inputMode="numeric" value={form.maxReviews} onChange={(e) => set("maxReviews", e.target.value)} />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={form.hideChains} onChange={(e) => set("hideChains", e.target.checked)} className="accent-brand-600" />
            Ocultar cadenas y franquicias
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={form.onlyWithoutWebsite} onChange={(e) => set("onlyWithoutWebsite", e.target.checked)} className="accent-brand-600" />
            Solo sin web (o solo redes sociales)
          </label>
          <div className="hidden flex-wrap gap-1.5 lg:flex">
            {SUGGESTIONS.map((s) => (
              <button type="button" key={s} onClick={() => set("keyword", s)} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-200">
                {s}
              </button>
            ))}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="ml-auto inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Buscar negocios
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Consejo: para pymes y negocios en crecimiento, deja las reseñas entre 10 y 200 y oculta las cadenas.
        </p>
      </form>

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {notice && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{notice}</span>
          <Link href="/pipeline" className="font-medium underline">
            Ver en el pipeline
          </Link>
        </div>
      )}

      {results && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="text-sm text-slate-600">
              <b className="text-slate-900">{results.length}</b> negocios encontrados
              {demo && <span className="ml-2 text-amber-700">(resultados de ejemplo: falta la clave de Google Places)</span>}
            </div>
            <div className="ml-auto flex items-center gap-2">
              <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
                {(["lista", "mapa"] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => setView(v)}
                    className={clsx("inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm capitalize", view === v ? "bg-slate-900 text-white" : "text-slate-600")}
                  >
                    {v === "lista" ? <List className="h-4 w-4" /> : <MapIcon className="h-4 w-4" />}
                    {v}
                  </button>
                ))}
              </div>
              <button
                disabled={!selected.size || adding}
                onClick={() => add([...selected])}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-40"
              >
                {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Añadir {selected.size || ""} al CRM
              </button>
            </div>
          </div>

          {view === "mapa" ? (
            <ResultsMap results={results} center={center} radiusKm={form.radiusKm} selected={selected} onToggle={toggle} />
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="hidden grid-cols-[32px_56px_1fr_150px_170px_150px_120px] items-center gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-500 lg:grid">
                <input
                  type="checkbox"
                  aria-label="Seleccionar todos"
                  className="accent-brand-600"
                  checked={selectable.length > 0 && selectable.every((r) => selected.has(r.placeId))}
                  onChange={(e) => setSelected(e.target.checked ? new Set(selectable.map((r) => r.placeId)) : new Set())}
                />
                <span>Puntos</span>
                <span>Negocio</span>
                <span>Valoración</span>
                <span>Web</span>
                <span>Teléfono</span>
                <span />
              </div>
              <ul className="divide-y divide-slate-100">
                {results.map((r) => (
                  <li key={r.placeId} className="grid grid-cols-[32px_1fr] gap-3 px-4 py-3 lg:grid-cols-[32px_56px_1fr_150px_170px_150px_120px] lg:items-center">
                    <input
                      type="checkbox"
                      disabled={r.inCrm}
                      checked={selected.has(r.placeId)}
                      onChange={() => toggle(r.placeId)}
                      className="mt-1 accent-brand-600 lg:mt-0"
                      aria-label={`Seleccionar ${r.name}`}
                    />
                    <div className="contents lg:contents">
                      <div className="hidden lg:block">
                        <ScoreBadge score={r.preScore} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="lg:hidden">
                            <ScoreBadge score={r.preScore} size="sm" />
                          </span>
                          <span className="truncate font-medium">{r.name}</span>
                          {r.likelyChain && <Tag>cadena</Tag>}
                        </div>
                        <div className="truncate text-xs text-slate-500">
                          {r.category} · {r.address}
                          {r.distanceKm != null && ` · ${r.distanceKm.toString().replace(".", ",")} km`}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {r.signals
                            .filter((s) => s.points > 0)
                            .map((s) => (
                              <Tag key={s.key} color={s.key === "no_website" || s.key === "social_only" ? "red" : "green"}>
                                {s.label}
                              </Tag>
                            ))}
                        </div>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm lg:hidden">
                          <Stars rating={r.rating} reviews={r.reviewCount} />
                          {r.phone && <span className="text-slate-600">{r.phone}</span>}
                        </div>
                      </div>
                      <div className="hidden text-sm lg:block">
                        <Stars rating={r.rating} reviews={r.reviewCount} />
                      </div>
                      <div className="hidden truncate text-sm lg:block">
                        {r.website ? (
                          <a href={r.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand-600 hover:underline">
                            <Globe className="h-3.5 w-3.5" />
                            {webLabel(r.website)}
                          </a>
                        ) : (
                          <span className="font-medium text-rose-600">Sin web</span>
                        )}
                      </div>
                      <div className="hidden text-sm text-slate-600 lg:block">
                        {r.phone ? (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3.5 w-3.5" />
                            {r.phone}
                          </span>
                        ) : (
                          "–"
                        )}
                      </div>
                      <div className="col-start-2 flex items-center gap-2 lg:col-start-auto lg:justify-end">
                        {r.mapsUrl && (
                          <a href={r.mapsUrl} target="_blank" rel="noreferrer" title="Ver en Google Maps" className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        )}
                        {r.inCrm ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                            <Check className="h-4 w-4" />
                            En el CRM
                          </span>
                        ) : (
                          <button
                            onClick={() => add([r.placeId])}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Añadir
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              {!results.length && <div className="p-8 text-center text-sm text-slate-500">Sin resultados con esos filtros. Prueba a ampliar el radio o las reseñas.</div>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
