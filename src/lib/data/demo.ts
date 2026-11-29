import "server-only";
import type { DataStore } from "./index";
import { filterLeads, matchStage, placeToLeadFields } from "./index";
import { DEMO_INTERACTIONS, DEMO_LEADS, DEMO_STAGES } from "./demo-seed";
import type { Interaction, Lead, Stage } from "../types";

// Estado en memoria del proceso (se reinicia al reiniciar el servidor).
const g = globalThis as unknown as {
  __demo?: { leads: Lead[]; stages: Stage[]; interactions: Interaction[]; suppressed: string[] };
};
g.__demo ??= {
  leads: structuredClone(DEMO_LEADS),
  stages: structuredClone(DEMO_STAGES),
  interactions: structuredClone(DEMO_INTERACTIONS),
  suppressed: [],
};
const state = g.__demo;
const USER = "Facundo (demo)";
const uid = () => Math.random().toString(36).slice(2, 10);

function find(id: string) {
  const l = state.leads.find((x) => x.id === id);
  if (!l) throw new Error("Lead no encontrado");
  return l;
}

function log(leadId: string, type: string, body: string, subject: string | null = null) {
  state.interactions.push({ id: uid(), leadId, type, subject, body, createdAt: new Date().toISOString(), userName: USER });
}

export const demoStore: DataStore = {
  async currentUser() {
    return { id: "demo-user", name: USER, email: null, role: "admin" };
  },
  async stages() {
    return [...state.stages].sort((a, b) => a.position - b.position);
  },
  async listLeads(filters) {
    return filterLeads(state.leads, filters);
  },
  async getLead(id) {
    const lead = state.leads.find((l) => l.id === id);
    if (!lead) return null;
    const interactions = state.interactions.filter((i) => i.leadId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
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
    const first = (await this.stages())[0];
    for (const p of places) {
      if (state.leads.some((l) => l.placeId === p.placeId)) {
        skipped++;
        continue;
      }
      state.leads.push({
        id: `l${uid()}`,
        area: p.city,
        email: null,
        contactName: null,
        stageId: first?.id ?? null,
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

  async users() {
    return [{ id: "demo-user", name: USER }];
  },
  async updateLead(id, patch) {
    Object.assign(find(id), patch);
  },
  async moveLead(id, stageId) {
    const l = find(id);
    if (l.stageId === stageId) return;
    const from = state.stages.find((s) => s.id === l.stageId)?.name ?? "–";
    const to = state.stages.find((s) => s.id === stageId)?.name ?? "–";
    l.stageId = stageId;
    log(id, "cambio_etapa", `${from} → ${to}`);
  },
  async addInteraction(leadId, i) {
    find(leadId);
    log(leadId, i.type, i.body, i.subject ?? null);
    if (["llamada", "whatsapp", "formulario", "email_enviado", "reunion"].includes(i.type)) {
      find(leadId).lastContactedAt = new Date().toISOString();
    }
  },
  async setTags(leadId, names) {
    find(leadId).tags = [...new Set(names.map((n) => n.trim()).filter(Boolean))];
  },
  async markConsent(leadId, via, note) {
    const l = find(leadId);
    l.emailConsent = true;
    l.legalBasis = "consentimiento";
    log(leadId, "consentimiento", `Acepta recibir emails comerciales (vía ${via}).${note ? " " + note : ""}`);
  },
  async setDoNotContact(leadId, reason) {
    const l = find(leadId);
    l.doNotContact = true;
    l.emailConsent = false;
    if (l.email) state.suppressed.push(l.email.toLowerCase());
    log(leadId, "nota", `Marcado como "no contactar". ${reason}`.trim());
  },
  async saveStages(input) {
    const kept = new Set(input.filter((s) => s.id).map((s) => s.id));
    const next: Stage[] = input.map((s, i) => ({
      id: s.id ?? `s${uid()}`,
      name: s.name,
      color: s.color,
      isWon: s.isWon,
      isLost: s.isLost,
      position: i + 1,
    }));
    const fallback = next[0]?.id ?? null;
    for (const l of state.leads) if (l.stageId && !kept.has(l.stageId)) l.stageId = fallback;
    state.stages = next;
  },
  async importLeads(rows, source) {
    let added = 0;
    let updated = 0;
    let skipped = 0;
    const stages = await this.stages();
    for (const r of rows) {
      if (!r.businessName) {
        skipped++;
        continue;
      }
      const existing = state.leads.find(
        (l) =>
          (r.placeId && l.placeId === r.placeId) ||
          (l.businessName.toLowerCase() === r.businessName.toLowerCase() && (l.phone ?? "") === (r.phone ?? "")),
      );
      const stage = matchStage(stages, r.stageName);
      if (existing) {
        Object.assign(existing, {
          email: existing.email ?? r.email,
          phone: existing.phone ?? r.phone,
          website: existing.website ?? r.website,
          contactName: existing.contactName ?? r.contactName,
          doNotContact: existing.doNotContact || r.doNotContact,
          tags: [...new Set([...existing.tags, ...r.tags])],
        });
        updated++;
        continue;
      }
      const id = `l${uid()}`;
      state.leads.push({
        id,
        placeId: r.placeId,
        businessName: r.businessName,
        category: r.category,
        area: r.area,
        city: r.area,
        address: r.address,
        phone: r.phone,
        website: r.website,
        email: r.email,
        contactName: r.contactName,
        rating: r.rating,
        reviewCount: r.reviewCount,
        mapsUrl: null,
        lat: null,
        lng: null,
        stageId: stage?.id ?? stages[0]?.id ?? null,
        ownerId: "demo-user",
        score: null,
        issues: [],
        scoreBreakdown: [],
        estimatedValue: r.estimatedValue,
        nextAction: r.nextAction,
        nextActionAt: null,
        legalBasis: "interes_legitimo",
        dataSource: source,
        emailConsent: false,
        doNotContact: r.doNotContact,
        tags: r.tags,
        createdAt: new Date().toISOString(),
      });
      if (r.notes) log(id, "nota", r.notes);
      added++;
    }
    return { added, updated, skipped };
  },
  async deleteLead(id) {
    state.leads = state.leads.filter((l) => l.id !== id);
  },
};
