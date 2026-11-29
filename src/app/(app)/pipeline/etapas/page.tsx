import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getStore } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import StagesEditor from "./StagesEditor";

export default async function EtapasPage() {
  const store = getStore();
  const user = await store.currentUser();
  if (user?.role !== "admin") redirect("/pipeline");
  const [stages, leads] = await Promise.all([store.stages(), store.listLeads()]);
  const counts: Record<string, number> = {};
  for (const l of leads) if (l.stageId) counts[l.stageId] = (counts[l.stageId] ?? 0) + 1;
  return (
    <>
      <Link href="/pipeline" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> Pipeline
      </Link>
      <PageHeader title="Etapas del pipeline" subtitle="Cambia nombres, colores y orden. Marca qué etapas cuentan como venta ganada o perdida." />
      <StagesEditor initial={stages} counts={counts} />
    </>
  );
}
