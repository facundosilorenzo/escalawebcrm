import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft, Ban, CalendarClock, ExternalLink, FileText, Globe, Mail, MailCheck, MapPin, MessageCircle,
  Phone, PhoneCall, ShieldCheck, StickyNote, UserRound,
} from "lucide-react";
import clsx from "clsx";
import { getStore } from "@/lib/data";
import { ScoreBadge, Stars, Tag, webLabel } from "@/components/ui";
import { eur, fmtDate, relDay } from "@/lib/format";
import { permissionMessage, waLink, whatsappNumber } from "@/lib/contact";

const TYPE: Record<string, { label: string; icon: typeof Mail; color: string }> = {
  nota: { label: "Nota", icon: StickyNote, color: "bg-slate-100 text-slate-600" },
  llamada: { label: "Llamada", icon: PhoneCall, color: "bg-sky-100 text-sky-700" },
  whatsapp: { label: "WhatsApp", icon: MessageCircle, color: "bg-emerald-100 text-emerald-700" },
  formulario: { label: "Formulario de su web", icon: FileText, color: "bg-violet-100 text-violet-700" },
  consentimiento: { label: "Consentimiento registrado", icon: ShieldCheck, color: "bg-emerald-100 text-emerald-700" },
  email_enviado: { label: "Email enviado", icon: Mail, color: "bg-brand-100 text-brand-700" },
  email_recibido: { label: "Email recibido", icon: Mail, color: "bg-amber-100 text-amber-800" },
  reunion: { label: "Reunión", icon: CalendarClock, color: "bg-orange-100 text-orange-700" },
  cambio_etapa: { label: "Cambio de etapa", icon: CalendarClock, color: "bg-slate-100 text-slate-600" },
};

const BASIS: Record<string, string> = {
  consentimiento: "Consentimiento",
  interes_legitimo: "Interés legítimo",
  relacion_previa: "Relación previa",
};

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const store = getStore();
  const [data, stages] = await Promise.all([store.getLead(id), store.stages()]);
  if (!data) notFound();
  const { lead: l, interactions } = data;
  const stage = stages.find((s) => s.id === l.stageId);
  const wa = whatsappNumber(l.phone);
  const msg = permissionMessage(l);
  const due = relDay(l.nextActionAt);

  return (
    <div className="space-y-5">
      <Link href="/pipeline" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> Pipeline
      </Link>

      <header className="flex flex-wrap items-start gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <ScoreBadge score={l.score} />
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold tracking-tight md:text-2xl">{l.businessName}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
            <span>{l.category}</span>
            <Stars rating={l.rating} reviews={l.reviewCount} />
            {stage && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: stage.color }} />
                {stage.name}
              </span>
            )}
            <span>Valor estimado: {eur(l.estimatedValue)}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {l.tags.map((t) => (
              <Tag key={t} color="blue">
                {t}
              </Tag>
            ))}
          </div>
        </div>
        <div className="flex w-full flex-wrap gap-2 md:w-auto">
          {l.phone && (
            <a href={`tel:${l.phone.replace(/\s/g, "")}`} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 md:flex-none">
              <Phone className="h-4 w-4" /> Llamar
            </a>
          )}
          {wa && !l.doNotContact && (
            <a href={waLink(wa, msg)} target="_blank" rel="noreferrer" className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700 md:flex-none">
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </a>
          )}
          {l.mapsUrl && (
            <a href={l.mapsUrl} target="_blank" rel="noreferrer" className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 md:flex-none">
              <MapPin className="h-4 w-4" /> Maps
            </a>
          )}
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-sm font-semibold">Problemas detectados</h2>
            {l.issues.length ? (
              <ul className="space-y-2">
                {l.issues.map((i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                    {i}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">Sin problemas detectados todavía. La auditoría de la web llega en la fase C.</p>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Primer contacto (pide permiso)</h2>
              <span className="text-xs text-slate-500">La IA lo personalizará más en la fase D</span>
            </div>
            <p className="rounded-lg bg-slate-50 p-3 text-sm leading-relaxed text-slate-700">{msg}</p>
            <p className="mt-2 text-xs text-slate-500">
              Envíalo por WhatsApp, por el formulario de su web o úsalo de guion para llamar. Los emails automáticos solo se activan cuando el negocio acepta.
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold">Historial</h2>
            {interactions.length ? (
              <ol className="relative space-y-4 border-l border-slate-200 pl-5">
                {interactions.map((i) => {
                  const t = TYPE[i.type] ?? TYPE.nota;
                  const Icon = t.icon;
                  return (
                    <li key={i.id} className="relative">
                      <span className={clsx("absolute -left-[31px] grid h-5 w-5 place-items-center rounded-full ring-4 ring-white", t.color)}>
                        <Icon className="h-3 w-3" />
                      </span>
                      <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-slate-500">
                        <span className="font-medium text-slate-800">{t.label}</span>
                        <span>{fmtDate(i.createdAt)}</span>
                        {i.userName && <span>· {i.userName}</span>}
                      </div>
                      {i.subject && <div className="mt-0.5 text-sm font-medium">{i.subject}</div>}
                      {i.body && <p className="mt-0.5 text-sm text-slate-700">{i.body}</p>}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-sm text-slate-500">Todavía no hay interacciones.</p>
            )}
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-sm font-semibold">Próxima acción</h2>
            {l.nextAction ? (
              <div className={clsx("rounded-lg p-3 text-sm", due?.overdue ? "bg-rose-50 text-rose-800" : due?.today ? "bg-amber-50 text-amber-900" : "bg-slate-50")}>
                <div className="font-medium">{due?.text}</div>
                <div>{l.nextAction}</div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Sin próxima acción.</p>
            )}
          </section>

          <section className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-5 text-sm shadow-sm">
            <h2 className="mb-1 text-sm font-semibold">Datos del negocio</h2>
            <Row icon={UserRound} label="Contacto" value={l.contactName} />
            <Row icon={Mail} label="Email" value={l.email} />
            <Row icon={Phone} label="Teléfono" value={l.phone} />
            <Row icon={MapPin} label="Dirección" value={l.address} />
            <div className="flex gap-2">
              <Globe className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <div className="text-xs text-slate-500">Web</div>
                {l.website ? (
                  <a href={l.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 break-all text-brand-600 hover:underline">
                    {webLabel(l.website)} <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="font-medium text-rose-600">No tiene</span>
                )}
              </div>
            </div>
          </section>

          <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-5 text-sm shadow-sm">
            <h2 className="mb-1 text-sm font-semibold">Cumplimiento (RGPD y LSSI)</h2>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Acepta emails comerciales</span>
              {l.emailConsent ? (
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                  <MailCheck className="h-4 w-4" /> Sí
                </span>
              ) : (
                <span className="font-medium text-slate-700">Todavía no</span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Base legal</span>
              <span>{l.legalBasis ? BASIS[l.legalBasis] : "–"}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-slate-500">Origen del dato</span>
              <span className="text-right">{l.dataSource ?? "–"}</span>
            </div>
            {l.doNotContact && (
              <div className="mt-2 flex items-center gap-2 rounded-lg bg-rose-50 p-2 font-medium text-rose-700">
                <Ban className="h-4 w-4" /> No contactar
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

function Row({ icon: Icon, label, value }: { icon: typeof Mail; label: string; value: string | null }) {
  return (
    <div className="flex gap-2">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
      <div className="min-w-0">
        <div className="text-xs text-slate-500">{label}</div>
        <div className={clsx("break-words", !value && "text-slate-400")}>{value ?? "Sin completar"}</div>
      </div>
    </div>
  );
}
