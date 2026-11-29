"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { Stage, StageInput } from "@/lib/types";
import { saveStagesAction } from "../../actions";

export default function StagesEditor({ initial, counts }: { initial: Stage[]; counts: Record<string, number> }) {
  const router = useRouter();
  const [stages, setStages] = useState<StageInput[]>(initial.map(({ id, name, color, isWon, isLost }) => ({ id, name, color, isWon, isLost })));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const update = (i: number, patch: Partial<StageInput>) => setStages((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const swap = (i: number, j: number) =>
    setStages((s) => {
      if (j < 0 || j >= s.length) return s;
      const n = [...s];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });

  function save() {
    setMsg(null);
    start(async () => {
      const res = await saveStagesAction(stages);
      if (res.ok) {
        setMsg({ ok: true, text: "Etapas guardadas." });
        router.refresh();
      } else setMsg({ ok: false, text: res.error });
    });
  }

  return (
    <div className="max-w-2xl space-y-3">
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-sm">
        {stages.map((s, i) => {
          const n = s.id ? counts[s.id] ?? 0 : 0;
          return (
            <li key={s.id ?? `new-${i}`} className="flex flex-wrap items-center gap-2 p-3">
              <input type="color" value={s.color} onChange={(e) => update(i, { color: e.target.value })} className="h-8 w-8 cursor-pointer rounded border-0 bg-transparent" aria-label="Color" />
              <input
                value={s.name}
                onChange={(e) => update(i, { name: e.target.value })}
                className="min-w-40 flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                aria-label="Nombre de la etapa"
              />
              <label className="flex items-center gap-1 text-xs text-slate-600">
                <input type="checkbox" checked={s.isWon} onChange={(e) => update(i, { isWon: e.target.checked, isLost: e.target.checked ? false : s.isLost })} className="accent-emerald-600" />
                Ganado
              </label>
              <label className="flex items-center gap-1 text-xs text-slate-600">
                <input type="checkbox" checked={s.isLost} onChange={(e) => update(i, { isLost: e.target.checked, isWon: e.target.checked ? false : s.isWon })} className="accent-rose-600" />
                Perdido
              </label>
              <span className="w-16 text-right text-xs text-slate-500">{n} leads</span>
              <button onClick={() => swap(i, i - 1)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Subir">
                <ArrowUp className="h-4 w-4" />
              </button>
              <button onClick={() => swap(i, i + 1)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Bajar">
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                onClick={() => setStages((x) => x.filter((_, j) => j !== i))}
                className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                aria-label="Borrar etapa"
                title={n ? `Sus ${n} leads pasarán a la primera etapa` : "Borrar"}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setStages((s) => [...s, { name: "Nueva etapa", color: "#64748b", isWon: false, isLost: false }])}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-50"
        >
          <Plus className="h-4 w-4" /> Añadir etapa
        </button>
        <button onClick={save} disabled={pending} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60">
          {pending ? "Guardando…" : "Guardar cambios"}
        </button>
        {msg && <span className={msg.ok ? "text-sm text-emerald-700" : "text-sm text-rose-600"}>{msg.text}</span>}
      </div>
      <p className="text-xs text-slate-500">Si borras una etapa con leads, esos leads pasan a la primera etapa de la lista.</p>
    </div>
  );
}
