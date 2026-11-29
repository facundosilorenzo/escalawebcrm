import "server-only";
import { isDemo } from "../env";
import type { Interaction, Lead, LeadFilters, PlaceResult, SearchParams, Stage } from "../types";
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
