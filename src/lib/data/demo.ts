import "server-only";
import type { DataStore } from "./index";
import { filterLeads, placeToLeadFields } from "./index";
import { DEMO_INTERACTIONS, DEMO_LEADS, DEMO_STAGES } from "./demo-seed";
import type { Lead } from "../types";

// Estado en memoria del proceso (se reinicia al reiniciar el servidor).
const g = globalThis as unknown as { __demo?: { leads: Lead[] } };
g.__demo ??= { leads: structuredClone(DEMO_LEADS) };
const state = g.__demo;

export const demoStore: DataStore = {
  async currentUser() {
    return { id: "demo-user", name: "Facundo (demo)", email: null, role: "admin" };
  },
  async stages() {
    return DEMO_STAGES;
  },
  async listLeads(filters) {
    return filterLeads(state.leads, filters);
  },
  async getLead(id) {
    const lead = state.leads.find((l) => l.id === id);
    if (!lead) return null;
    const interactions = DEMO_INTERACTIONS.filter((i) => i.leadId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { lead, interactions };
  },
  async existingPlaceIds(ids) {
    const set = new Set(state.leads.map((l) => l.placeId));
    return new Set(ids.filter((id) => set.has(id)));
  },
  async recordSearch() {},
  async addPlaces(places, source) {
    let added = 0;
    let skipped = 0;
    for (const p of places) {
      if (state.leads.some((l) => l.placeId === p.placeId)) {
        skipped++;
        continue;
      }
      state.leads.push({
        id: `l${Date.now()}${added}`,
        area: p.city,
        email: null,
        contactName: null,
        stageId: "s1",
        ownerId: "demo-user",
        estimatedValue: p.website ? 100 : 150,
        nextAction: "Investigar y preparar primer contacto",
        nextActionAt: new Date().toISOString(),
        legalBasis: "interes_legitimo",
        dataSource: source,
        emailConsent: false,
        doNotContact: false,
        tags: [],
        createdAt: new Date().toISOString(),
        ...placeToLeadFields(p),
      });
      added++;
    }
    return { added, skipped };
  },
  async facets() {
    const uniq = (xs: (string | null)[]) => [...new Set(xs.filter(Boolean) as string[])].sort();
    return {
      categories: uniq(state.leads.map((l) => l.category)),
      areas: uniq(state.leads.map((l) => l.area)),
      tags: uniq(state.leads.flatMap((l) => l.tags)),
    };
  },
};
