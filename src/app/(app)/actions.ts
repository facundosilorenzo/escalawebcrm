"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getStore } from "@/lib/data";
import type { LeadPatch, StageInput } from "@/lib/types";

type Result = { ok: true } | { ok: false; error: string };

async function run(fn: () => Promise<void>, paths: string[]): Promise<Result> {
  const store = getStore();
  if (!(await store.currentUser())) return { ok: false, error: "No autorizado" };
  try {
    await fn();
    paths.forEach((p) => revalidatePath(p));
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

const leadPaths = (id: string) => ["/pipeline", "/leads", `/leads/${id}`];

export async function moveLeadAction(id: string, stageId: string) {
  return run(() => getStore().moveLead(id, stageId), leadPaths(id));
}

const nullable = (s: z.ZodString) => s.trim().transform((v) => (v === "" ? null : v)).nullable().optional();
const patchSchema = z.object({
  businessName: z.string().trim().min(1, "El nombre no puede estar vacío").optional(),
  category: nullable(z.string()),
  area: nullable(z.string()),
  address: nullable(z.string()),
  phone: nullable(z.string()),
  website: nullable(z.string()),
  email: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v.toLowerCase()))
    .refine((v) => v == null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Email no válido")
    .nullable()
    .optional(),
  contactName: nullable(z.string()),
  estimatedValue: z.number().min(0).nullable().optional(),
  nextAction: nullable(z.string()),
  nextActionAt: z.string().nullable().optional(),
  legalBasis: z.enum(["consentimiento", "interes_legitimo", "relacion_previa"]).nullable().optional(),
  dataSource: nullable(z.string()),
  ownerId: z.string().nullable().optional(),
});

export async function updateLeadAction(id: string, patch: LeadPatch): Promise<Result> {
  const parsed = patchSchema.safeParse(patch);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  return run(() => getStore().updateLead(id, parsed.data as LeadPatch), leadPaths(id));
}

const TYPES = ["nota", "llamada", "whatsapp", "formulario", "reunion", "email_enviado", "email_recibido"] as const;
export async function addInteractionAction(leadId: string, type: string, body: string, subject?: string) {
  if (!TYPES.includes(type as (typeof TYPES)[number])) return { ok: false, error: "Tipo no válido" } as Result;
  if (!body.trim()) return { ok: false, error: "Escribe algo" } as Result;
  return run(() => getStore().addInteraction(leadId, { type, body: body.trim(), subject: subject?.trim() || null }), leadPaths(leadId));
}

export async function setTagsAction(leadId: string, tags: string[]) {
  return run(() => getStore().setTags(leadId, tags.slice(0, 20)), leadPaths(leadId));
}

export async function markConsentAction(leadId: string, via: string, note: string) {
  return run(() => getStore().markConsent(leadId, via, note), leadPaths(leadId));
}

export async function doNotContactAction(leadId: string, reason: string) {
  return run(() => getStore().setDoNotContact(leadId, reason), leadPaths(leadId));
}

export async function deleteLeadAction(leadId: string) {
  const user = await getStore().currentUser();
  if (user?.role !== "admin") return { ok: false, error: "Solo el administrador puede borrar leads" } as Result;
  return run(() => getStore().deleteLead(leadId), ["/pipeline", "/leads"]);
}

const stagesSchema = z
  .array(
    z.object({
      id: z.string().optional(),
      name: z.string().trim().min(1, "Cada etapa necesita un nombre").max(40),
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      isWon: z.boolean(),
      isLost: z.boolean(),
    }),
  )
  .min(2, "Necesitas al menos 2 etapas")
  .max(15);

export async function saveStagesAction(stages: StageInput[]): Promise<Result> {
  const user = await getStore().currentUser();
  if (user?.role !== "admin") return { ok: false, error: "Solo el administrador puede editar las etapas" };
  const parsed = stagesSchema.safeParse(stages);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  return run(() => getStore().saveStages(parsed.data), ["/pipeline", "/leads"]);
}
