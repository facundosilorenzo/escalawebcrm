import "server-only";
import { isDemo } from "../env";
import type {
  ImportResult, ImportRow, Interaction, Lead, LeadFilters, LeadPatch, PlaceResult, SearchParams, Stage, StageInput,
} from "../types";
import { demoStore } from "./demo";
import { supabaseStore } from "./supabase";

export interface CurrentUser {
  id: string;
  name: string;
  email: string | null;
  role: "admin" | "comercial";
}

export interface DataStore {
  currentUser(): Promise<CurrentUser | null>;
  stages(): Promise<Stage[]>;
  listLeads(filters?: LeadFilters): Promise<Lead[]>;
  getLead(id: string): Promise<{ lead: Lead; interactions: Interaction[] } | null>;
  existingPlaceIds(placeIds: string[]): Promise<Set<string>>;
  recordSearch(params: SearchParams, center: { lat: number; lng: number } | null, results: Omit<PlaceResult, "inCrm">[]): Promise<void>;
  addPlaces(places: Omit<PlaceResult, "inCrm">[], source: string): Promise<{ added: number; skipped: number }>;
  /** Para los filtros: categorías, zonas y etiquetas existentes. */
  facets(): Promise<{ categories: string[]; areas: string[]; tags: string[] }>;

  // Fase B: edición del CRM
  users(): Promise<{ id: string; name: string }[]>;
  updateLead(id: string, patch: LeadPatch): Promise<void>;
  moveLead(id: string, stageId: string): Promise<void>;
  addInteraction(leadId: string, i: { type: string; subject?: string | null; body: string }): Promise<void>;
  setTags(leadId: string, names: string[]): Promise<void>;
  /** Registra que el negocio acepta recibir emails comerciales (LSSI art. 21). */
  markConsent(leadId: string, via: string, note: string): Promise<void>;
  /** "No contactar": marca el lead y lo añade a la lista de exclusión. */
  setDoNotContact(leadId: string, reason: string): Promise<void>;
  saveStages(stages: StageInput[]): Promise<void>;
  importLeads(rows: ImportRow[], source: string): Promise<ImportResult>;
  deleteLead(id: string): Promise<void>;
}

export function getStore(): DataStore {
  return isDemo ? demoStore : supabaseStore;
}

export function filterLeads(list: Lead[], f: LeadFilters = {}): Lead[] {
  const q = f.q?.toLowerCase().trim();
  return list
    .filter((l) => !q || [l.businessName, l.category, l.address, l.contactName, l.email].some((v) => v?.toLowerCase().includes(q)))
    .filter((l) => !f.stageId || l.stageId === f.stageId)
    .filter((l) => !f.category || l.category === f.category)
    .filter((l) => !f.area || l.area === f.area || l.city === f.area)
    .filter((l) => f.minScore == null || (l.score ?? 0) >= f.minScore)
    .filter((l) => !f.tag || l.tags.includes(f.tag))
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
}

/** Señales que son problemas de presencia digital (no las de tracción del negocio). */
const PROBLEM_KEYS = new Set(["no_website", "social_only"]);

export function placeToLeadFields(p: Omit<PlaceResult, "inCrm">) {
  return {
    placeId: p.placeId,
    businessName: p.name,
    category: p.category,
    city: p.city,
    address: p.address,
    phone: p.phoneInternational ?? p.phone,
    website: p.website,
    rating: p.rating,
    reviewCount: p.reviewCount,
    mapsUrl: p.mapsUrl,
    lat: p.lat,
    lng: p.lng,
    score: p.preScore,
    issues: p.signals.filter((s) => PROBLEM_KEYS.has(s.key)).map((s) => s.label),
    scoreBreakdown: p.signals,
  };
}

/** Busca la etapa por nombre (sin tildes ni mayúsculas) o por los estados del CRM anterior. */
const OLD_STATUS: Record<string, string> = {
  nuevo: "nuevo",
  contactado: "contactado",
  respondio: "respondio",
  interesado: "reunion agendada",
  cerrado: "ganado",
  descartado: "perdido",
};

export function norm(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function matchStage(stages: Stage[], name: string | null): Stage | undefined {
  if (!name) return undefined;
  const n = norm(name);
  const target = OLD_STATUS[n] ?? n;
  return stages.find((s) => norm(s.name) === target);
}

export function emailDomain(email: string | null) {
  return email?.split("@")[1]?.toLowerCase() ?? null;
}
