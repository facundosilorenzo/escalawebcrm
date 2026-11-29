import Link from "next/link";
import { CalendarClock, Globe, MailCheck, Phone } from "lucide-react";
import clsx from "clsx";
import { getStore } from "@/lib/data";
import { PageHeader, ScoreBadge, Stars } from "@/components/ui";
import { eur, relDay } from "@/lib/format";

export default async function PipelinePage() {
  const store = getStore();
  const [stages, leads] = await Promise.all([store.stages(), store.listLeads()]);
  const open = leads.filter((l) => !stages.find((s) => s.id === l.stageId)?.isLost);
  const pipelineValue = open.filter((l) => !stages.find((s) => s.id === l.stageId)?.isWon).reduce((s, l) => s + (l.estimatedValue ?? 0), 0);

  return (
    <>
      <PageHeader title="Pipeline" subtitle={`${leads.length} leads · ${eur(pipelineValue)} en juego`}>
        <Link href="/buscar" className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700">
          Buscar más negocios
        </Link>
      </PageHeader>
      <div className="-mx-4 overflow-x-auto px-4 pb-4 md:-mx-6 md:px-6">
        <div className="flex gap-3">
          {stages.map((stage) => {
            const items = leads.filter((l) => l.stageId === stage.id);
            const total = items.reduce((s, l) => s + (l.estimatedValue ?? 0), 0);
            return (
              <section key={stage.id} className="flex w-72 shrink-0 flex-col rounded-xl bg-slate-100/80 p-2">
                <header className="mb-2 flex items-center gap-2 px-1.5 pt-1">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: stage.color }} />
                  <h2 className="text-sm font-semibold">{stage.name}</h2>
                  <span className="rounded-full bg-white px-1.5 text-xs text-slate-500">{items.length}</span>
                  <span className="ml-auto text-xs text-slate-500">{total ? eur(total) : ""}</span>
                </header>
                <div className="flex min-h-24 flex-col gap-2">
                  {items.map((l) => {
                    const due = relDay(l.nextActionAt);
                    return (
                      <Link
                        key={l.id}
                        href={`/leads/${l.id}`}
                        className="block rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:border-brand-500/50 hover:shadow"
                      >
                        <div className="flex items-start gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-medium">{l.businessName}</div>
                            <div className="truncate text-xs text-slate-500">{l.category}</div>
                          </div>
                          <ScoreBadge score={l.score} size="sm" />
                        </div>
                        <div className="mt-2 flex items-center gap-3 text-xs text-slate-600">
                          <Stars rating={l.rating} reviews={l.reviewCount} />
                          {l.website ? <Globe className="h-3.5 w-3.5 text-slate-400" /> : <span className="font-medium text-rose-600">Sin web</span>}
                          {l.phone && <Phone className="h-3.5 w-3.5 text-slate-400" />}
                          {l.emailConsent && <MailCheck className="h-3.5 w-3.5 text-emerald-600" aria-label="Acepta emails" />}
                        </div>
                        {l.nextAction && (
                          <div
                            className={clsx(
                              "mt-2 flex items-start gap-1.5 rounded-md px-2 py-1 text-xs",
                              due?.overdue ? "bg-rose-50 text-rose-700" : due?.today ? "bg-amber-50 text-amber-800" : "bg-slate-50 text-slate-600",
                            )}
                          >
                            <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span className="line-clamp-2">
                              {due && <b>{due.text}: </b>}
                              {l.nextAction}
                            </span>
                          </div>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-500">Arrastrar tarjetas entre etapas y editar etapas llega en la fase B.</p>
    </>
  );
}
