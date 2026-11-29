"use client";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import {
  DndContext, DragOverlay, PointerSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors,
  type DragEndEvent, type DragStartEvent,
} from "@dnd-kit/core";
import { Ban, CalendarClock, Globe, MailCheck, Phone } from "lucide-react";
import clsx from "clsx";
import type { Lead, Stage } from "@/lib/types";
import { ScoreBadge, Stars } from "@/components/ui";
import { eur, relDay } from "@/lib/format";
import { moveLeadAction } from "../actions";

export default function Board({ stages, leads }: { stages: Stage[]; leads: Lead[] }) {
  const [optimistic, move] = useOptimistic(leads, (state, m: { id: string; stageId: string }) =>
    state.map((l) => (l.id === m.id ? { ...l, stageId: m.stageId } : l)),
  );
  const [, startTransition] = useTransition();
  const [active, setActive] = useState<Lead | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  );

  function onStart(e: DragStartEvent) {
    setActive(optimistic.find((l) => l.id === e.active.id) ?? null);
  }

  function onEnd(e: DragEndEvent) {
    setActive(null);
    const id = String(e.active.id);
    const stageId = e.over ? String(e.over.id) : null;
    const lead = optimistic.find((l) => l.id === id);
    if (!stageId || !lead || lead.stageId === stageId) return;
    setError(null);
    startTransition(async () => {
      move({ id, stageId });
      const res = await moveLeadAction(id, stageId);
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <DndContext sensors={sensors} onDragStart={onStart} onDragEnd={onEnd} onDragCancel={() => setActive(null)}>
      {error && <div className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
      <div className="-mx-4 overflow-x-auto px-4 pb-4 md:-mx-6 md:px-6">
        <div className="flex gap-3">
          {stages.map((stage) => (
            <Column key={stage.id} stage={stage} leads={optimistic.filter((l) => l.stageId === stage.id)} />
          ))}
        </div>
      </div>
      <DragOverlay>{active ? <Card lead={active} overlay /> : null}</DragOverlay>
    </DndContext>
  );
}

function Column({ stage, leads }: { stage: Stage; leads: Lead[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.id });
  const total = leads.reduce((s, l) => s + (l.estimatedValue ?? 0), 0);
  return (
    <section
      ref={setNodeRef}
      className={clsx("flex w-72 shrink-0 flex-col rounded-xl p-2 transition", isOver ? "bg-brand-100/70 ring-2 ring-brand-500/40" : "bg-slate-100/80")}
    >
      <header className="mb-2 flex items-center gap-2 px-1.5 pt-1">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: stage.color }} />
        <h2 className="text-sm font-semibold">{stage.name}</h2>
        <span className="rounded-full bg-white px-1.5 text-xs text-slate-500">{leads.length}</span>
        <span className="ml-auto text-xs text-slate-500">{total ? eur(total) : ""}</span>
      </header>
      <div className="flex min-h-24 flex-col gap-2">
        {leads.map((l) => (
          <Draggable key={l.id} lead={l} />
        ))}
      </div>
    </section>
  );
}

function Draggable({ lead }: { lead: Lead }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: lead.id });
  return (
    <div ref={setNodeRef} {...listeners} {...attributes} className={clsx("touch-manipulation", isDragging && "opacity-30")}>
      <Card lead={lead} />
    </div>
  );
}

function Card({ lead: l, overlay }: { lead: Lead; overlay?: boolean }) {
  const due = relDay(l.nextActionAt);
  return (
    <Link
      href={`/leads/${l.id}`}
      draggable={false}
      className={clsx(
        "block rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:border-brand-500/50 hover:shadow",
        overlay && "rotate-2 shadow-lg",
        l.doNotContact && "opacity-60",
      )}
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
        {l.doNotContact && <Ban className="h-3.5 w-3.5 text-rose-600" aria-label="No contactar" />}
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
}
