import Link from "next/link";
import { Settings2 } from "lucide-react";
import { getStore } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { eur } from "@/lib/format";
import Board from "./Board";

export default async function PipelinePage() {
  const store = getStore();
  const [stages, leads, user] = await Promise.all([store.stages(), store.listLeads(), store.currentUser()]);
  const openValue = leads
    .filter((l) => {
      const s = stages.find((x) => x.id === l.stageId);
      return !s?.isLost && !s?.isWon;
    })
    .reduce((s, l) => s + (l.estimatedValue ?? 0), 0);

  return (
    <>
      <PageHeader title="Pipeline" subtitle={`${leads.length} leads · ${eur(openValue)} en juego · arrastra las tarjetas para cambiar de etapa`}>
        <div className="flex gap-2">
          {user?.role === "admin" && (
            <Link href="/pipeline/etapas" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-50">
              <Settings2 className="h-4 w-4" /> Etapas
            </Link>
          )}
          <Link href="/buscar" className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700">
            Buscar más negocios
          </Link>
        </div>
      </PageHeader>
      <Board stages={stages} leads={leads} />
    </>
  );
}
