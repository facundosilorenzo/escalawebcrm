"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Ban, Check, MailCheck, Plus, Save, Trash2, X } from "lucide-react";
import clsx from "clsx";
import type { Lead, Stage } from "@/lib/types";
import { isGenericEmail } from "@/lib/contact";
import {
  addInteractionAction, deleteLeadAction, doNotContactAction, markConsentAction, moveLeadAction, setTagsAction, updateLeadAction,
} from "../../actions";

const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";
const label = "mb-1 block text-xs font-medium text-slate-600";

function useAction() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();
  const exec = (fn: () => Promise<{ ok: boolean; error?: string }>, okText = "Guardado", after?: () => void) => {
    setMsg(null);
    start(async () => {
      const r = await fn();
      if (r.ok) {
        setMsg({ ok: true, text: okText });
        after?.();
        router.refresh();
      } else setMsg({ ok: false, text: r.error ?? "Error" });
    });
  };
  return { pending, msg, exec };
}

function Msg({ msg }: { msg: { ok: boolean; text: string } | null }) {
  if (!msg) return null;
  return <span className={clsx("text-sm", msg.ok ? "text-emerald-700" : "text-rose-600")}>{msg.text}</span>;
}

export function StageSelect({ lead, stages }: { lead: Lead; stages: Stage[] }) {
  const { pending, exec } = useAction();
  const st = stages.find((s) => s.id === lead.stageId);
  return (
    <label className="inline-flex items-center gap-1.5">
      <span className="h-2 w-2 rounded-full" style={{ background: st?.color ?? "#94a3b8" }} />
      <select
        disabled={pending}
        value={lead.stageId ?? ""}
        onChange={(e) => exec(() => moveLeadAction(lead.id, e.target.value), "Etapa cambiada")}
        className="rounded-md border border-transparent bg-transparent py-0.5 pr-6 text-sm hover:border-slate-300"
        aria-label="Etapa"
      >
        {stages.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function NextActionForm({ lead }: { lead: Lead }) {
  const [text, setText] = useState(lead.nextAction ?? "");
  const [at, setAt] = useState(toLocalInput(lead.nextActionAt));
  const { pending, msg, exec } = useAction();
  return (
    <div className="space-y-2">
      <input className={input} value={text} onChange={(e) => setText(e.target.value)} placeholder="ej. Llamar para pedir permiso" />
      <input type="datetime-local" className={input} value={at} onChange={(e) => setAt(e.target.value)} />
      <div className="flex items-center gap-2">
        <button
          disabled={pending}
          onClick={() => exec(() => updateLeadAction(lead.id, { nextAction: text, nextActionAt: at ? new Date(at).toISOString() : null }))}
          className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
        >
          Guardar
        </button>
        {lead.nextAction && (
          <button
            disabled={pending}
            onClick={() => exec(() => updateLeadAction(lead.id, { nextAction: "", nextActionAt: null }), "Hecho", () => { setText(""); setAt(""); })}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          >
            <Check className="h-4 w-4" /> Hecha
          </button>
        )}
        <Msg msg={msg} />
      </div>
    </div>
  );
}

export function DetailsForm({ lead, users }: { lead: Lead; users: { id: string; name: string }[] }) {
  const [f, setF] = useState({
    businessName: lead.businessName,
    contactName: lead.contactName ?? "",
    email: lead.email ?? "",
    phone: lead.phone ?? "",
    website: lead.website ?? "",
    category: lead.category ?? "",
    area: lead.area ?? "",
    address: lead.address ?? "",
    estimatedValue: lead.estimatedValue?.toString() ?? "",
    ownerId: lead.ownerId ?? "",
  });
  const { pending, msg, exec } = useAction();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const generic = isGenericEmail(f.email.trim() || null);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        exec(() =>
          updateLeadAction(lead.id, {
            ...f,
            estimatedValue: f.estimatedValue.trim() === "" ? null : Number(f.estimatedValue.replace(",", ".")),
            ownerId: f.ownerId || null,
          }),
        );
      }}
      className="space-y-3"
    >
      <label className="block">
        <span className={label}>Nombre del negocio</span>
        <input className={input} value={f.businessName} onChange={set("businessName")} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className={label}>Persona de contacto</span>
          <input className={input} value={f.contactName} onChange={set("contactName")} />
        </label>
        <label className="block">
          <span className={label}>Teléfono</span>
          <input className={input} value={f.phone} onChange={set("phone")} inputMode="tel" />
        </label>
      </div>
      <label className="block">
        <span className={label}>Email</span>
        <input className={input} value={f.email} onChange={set("email")} inputMode="email" placeholder="Mejor el genérico de su web: info@, hola@…" />
        {generic === false && (
          <span className="mt-1 flex items-start gap-1 text-xs text-amber-700">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Parece un email personal. Prioriza el email genérico que publica el negocio (info@, hola@).
          </span>
        )}
      </label>
      <label className="block">
        <span className={label}>Web</span>
        <input className={input} value={f.website} onChange={set("website")} inputMode="url" />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className={label}>Categoría</span>
          <input className={input} value={f.category} onChange={set("category")} />
        </label>
        <label className="block">
          <span className={label}>Zona</span>
          <input className={input} value={f.area} onChange={set("area")} />
        </label>
      </div>
      <label className="block">
        <span className={label}>Dirección</span>
        <input className={input} value={f.address} onChange={set("address")} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className={label}>Valor estimado (€)</span>
          <input className={input} value={f.estimatedValue} onChange={set("estimatedValue")} inputMode="decimal" />
        </label>
        <label className="block">
          <span className={label}>Responsable</span>
          <select className={input} value={f.ownerId} onChange={set("ownerId")}>
            <option value="">Sin asignar</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex items-center gap-2">
        <button disabled={pending} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60">
          <Save className="h-4 w-4" /> Guardar
        </button>
        <Msg msg={msg} />
      </div>
    </form>
  );
}

export function TagsEditor({ lead, suggestions }: { lead: Lead; suggestions: string[] }) {
  const [tags, setTags] = useState(lead.tags);
  const [text, setText] = useState("");
  const { pending, msg, exec } = useAction();
  const save = (next: string[]) => {
    setTags(next);
    exec(() => setTagsAction(lead.id, next), "Etiquetas guardadas");
  };
  const add = (t: string) => {
    const v = t.trim().toLowerCase();
    if (v && !tags.includes(v)) save([...tags, v]);
    setText("");
  };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {tags.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
            {t}
            <button disabled={pending} onClick={() => save(tags.filter((x) => x !== t))} aria-label={`Quitar ${t}`}>
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        {!tags.length && <span className="text-xs text-slate-400">Sin etiquetas</span>}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          add(text);
        }}
        className="flex gap-2"
      >
        <input list="tag-suggestions" className={input} value={text} onChange={(e) => setText(e.target.value)} placeholder="Añadir etiqueta" />
        <datalist id="tag-suggestions">
          {suggestions.filter((s) => !tags.includes(s)).map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <button className="rounded-lg border border-slate-300 px-2.5" aria-label="Añadir etiqueta">
          <Plus className="h-4 w-4" />
        </button>
      </form>
      <Msg msg={msg} />
    </div>
  );
}

const KINDS = [
  { v: "nota", l: "Nota" },
  { v: "llamada", l: "Llamada" },
  { v: "whatsapp", l: "WhatsApp" },
  { v: "formulario", l: "Formulario de su web" },
  { v: "reunion", l: "Reunión" },
  { v: "email_enviado", l: "Email enviado (manual)" },
  { v: "email_recibido", l: "Email recibido" },
];

export function InteractionComposer({ leadId }: { leadId: string }) {
  const [type, setType] = useState("nota");
  const [body, setBody] = useState("");
  const { pending, msg, exec } = useAction();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        exec(() => addInteractionAction(leadId, type, body), "Añadido al historial", () => setBody(""));
      }}
      className="mb-5 space-y-2"
    >
      <div className="flex gap-2">
        <select value={type} onChange={(e) => setType(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm">
          {KINDS.map((k) => (
            <option key={k.v} value={k.v}>
              {k.l}
            </option>
          ))}
        </select>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={1}
          placeholder="¿Qué ha pasado? ej. Llamé, me dijo que le escriba el lunes"
          className={clsx(input, "min-h-10 flex-1 resize-y")}
        />
      </div>
      <div className="flex items-center gap-2">
        <button disabled={pending || !body.trim()} className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-40">
          Añadir al historial
        </button>
        <Msg msg={msg} />
      </div>
    </form>
  );
}

export function CompliancePanel({ lead }: { lead: Lead }) {
  const [mode, setMode] = useState<"none" | "consent" | "dnc" | "delete">("none");
  const [via, setVia] = useState("llamada");
  const [note, setNote] = useState("");
  const [basis, setBasis] = useState(lead.legalBasis ?? "");
  const [source, setSource] = useState(lead.dataSource ?? "");
  const { pending, msg, exec } = useAction();
  const router = useRouter();

  return (
    <div className="space-y-3 text-sm">
      <div className="grid gap-2">
        <label className="block">
          <span className={label}>Base legal</span>
          <select className={input} value={basis} onChange={(e) => setBasis(e.target.value)}>
            <option value="">Sin indicar</option>
            <option value="interes_legitimo">Interés legítimo (primer contacto)</option>
            <option value="consentimiento">Consentimiento</option>
            <option value="relacion_previa">Relación previa</option>
          </select>
        </label>
        <label className="block">
          <span className={label}>Origen del dato</span>
          <input className={input} value={source} onChange={(e) => setSource(e.target.value)} />
        </label>
        <button
          disabled={pending}
          onClick={() => exec(() => updateLeadAction(lead.id, { legalBasis: basis || null, dataSource: source }))}
          className="justify-self-start rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
        >
          Guardar
        </button>
      </div>

      {!lead.doNotContact && !lead.emailConsent && mode !== "consent" && (
        <button onClick={() => setMode("consent")} className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 font-medium text-white hover:bg-emerald-700">
          <MailCheck className="h-4 w-4" /> Ha aceptado recibir emails
        </button>
      )}
      {mode === "consent" && (
        <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
          <p className="text-xs text-emerald-900">
            Regístralo solo si el negocio ha dicho que sí. A partir de aquí podrá entrar en secuencias de email automáticas.
          </p>
          <select className={input} value={via} onChange={(e) => setVia(e.target.value)}>
            <option value="llamada">Por teléfono</option>
            <option value="whatsapp">Por WhatsApp</option>
            <option value="formulario">Respondiendo al formulario</option>
            <option value="email">Nos escribió por email</option>
            <option value="en persona">En persona</option>
          </select>
          <input className={input} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Detalle (opcional): ej. Javi, al email info@" />
          <div className="flex gap-2">
            <button
              disabled={pending}
              onClick={() => exec(() => markConsentAction(lead.id, via, note), "Consentimiento registrado", () => setMode("none"))}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 font-medium text-white"
            >
              Confirmar
            </button>
            <button onClick={() => setMode("none")} className="rounded-lg px-3 py-1.5 text-slate-600">
              Cancelar
            </button>
          </div>
        </div>
      )}

      {!lead.doNotContact &&
        (mode === "dnc" ? (
          <div className="space-y-2 rounded-lg border border-rose-200 bg-rose-50 p-3">
            <p className="text-xs text-rose-900">Se bloqueará cualquier envío a este negocio y se añadirá a la lista de exclusión.</p>
            <input className={input} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Motivo (opcional)" />
            <div className="flex gap-2">
              <button
                disabled={pending}
                onClick={() => exec(() => doNotContactAction(lead.id, note), "Marcado como no contactar", () => setMode("none"))}
                className="rounded-lg bg-rose-600 px-3 py-1.5 font-medium text-white"
              >
                Confirmar
              </button>
              <button onClick={() => setMode("none")} className="rounded-lg px-3 py-1.5 text-slate-600">
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <button onClick={() => setMode("dnc")} className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 font-medium text-rose-700 hover:bg-rose-50">
            <Ban className="h-4 w-4" /> No contactar
          </button>
        ))}

      {mode === "delete" ? (
        <div className="flex items-center gap-2 rounded-lg bg-slate-100 p-2">
          <span className="flex-1 text-xs">¿Borrar el lead y todo su historial?</span>
          <button
            disabled={pending}
            onClick={() =>
              exec(
                () => deleteLeadAction(lead.id),
                "Borrado",
                () => router.push("/leads"),
              )
            }
            className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white"
          >
            Borrar
          </button>
          <button onClick={() => setMode("none")} className="text-xs text-slate-600">
            No
          </button>
        </div>
      ) : (
        <button onClick={() => setMode("delete")} className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600">
          <Trash2 className="h-3.5 w-3.5" /> Borrar lead
        </button>
      )}
      <Msg msg={msg} />
    </div>
  );
}
