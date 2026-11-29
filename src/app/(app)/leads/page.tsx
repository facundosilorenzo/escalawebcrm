import Link from "next/link";
import { getStore } from "@/lib/data";
import { PageHeader, ScoreBadge, Stars, Tag } from "@/components/ui";
import { eur, relDay } from "@/lib/format";

export default async function LeadsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const store = getStore();
  const filters = {
    q: sp.q,
    stageId: sp.etapa || undefined,
    category: sp.categoria || undefined,
    area: sp.zona || undefined,
    tag: sp.etiqueta || undefined,
    minScore: sp.puntos ? Number(sp.puntos) : undefined,
  };
  const [stages, leads, facets] = await Promise.all([store.stages(), store.listLeads(filters), store.facets()]);
  const stageName = (id: string | null) => stages.find((s) => s.id === id);
  const sel = "rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm";

  return (
    <>
      <PageHeader title="Leads" subtitle={`${leads.length} resultados`} />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Buscar por nombre, email…" className={`${sel} min-w-48 flex-1`} />
        <select name="etapa" defaultValue={sp.etapa ?? ""} className={sel}>
          <option value="">Todas las etapas</option>
          {stages.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select name="categoria" defaultValue={sp.categoria ?? ""} className={sel}>
          <option value="">Todas las categorías</option>
          {facets.categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select name="zona" defaultValue={sp.zona ?? ""} className={sel}>
          <option value="">Todas las zonas</option>
          {facets.areas.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select name="etiqueta" defaultValue={sp.etiqueta ?? ""} className={sel}>
          <option value="">Todas las etiquetas</option>
          {facets.tags.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select name="puntos" defaultValue={sp.puntos ?? ""} className={sel}>
          <option value="">Cualquier puntuación</option>
          <option value="70">70 o más (alta)</option>
          <option value="40">40 o más</option>
        </select>
        <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white">Filtrar</button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500">
            <tr>
              <th className="px-4 py-2">Puntos</th>
              <th className="px-4 py-2">Negocio</th>
              <th className="px-4 py-2">Etapa</th>
              <th className="px-4 py-2">Valoración</th>
              <th className="px-4 py-2">Próxima acción</th>
              <th className="px-4 py-2 text-right">Valor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {leads.map((l) => {
              const st = stageName(l.stageId);
              const due = relDay(l.nextActionAt);
              return (
                <tr key={l.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <ScoreBadge score={l.score} size="sm" />
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/leads/${l.id}`} className="font-medium hover:text-brand-600">
                      {l.businessName}
                    </Link>
                    <div className="text-xs text-slate-500">
                      {l.category} · {l.area ?? l.city}
                    </div>
                    <div className="mt-1 flex gap-1">
                      {l.tags.map((t) => (
                        <Tag key={t}>{t}</Tag>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {st && (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full" style={{ background: st.color }} />
                        {st.name}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Stars rating={l.rating} reviews={l.reviewCount} />
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {l.nextAction ? (
                      <>
                        <span className={due?.overdue ? "font-medium text-rose-600" : due?.today ? "font-medium text-amber-700" : ""}>{due?.text}</span>
                        <div className="line-clamp-1 text-xs">{l.nextAction}</div>
                      </>
                    ) : (
                      "–"
                    )}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{eur(l.estimatedValue)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!leads.length && <div className="p-8 text-center text-sm text-slate-500">No hay leads con esos filtros.</div>}
      </div>
    </>
  );
}
