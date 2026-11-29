import "server-only";
import type { DataStore } from "./index";
import { emailDomain, filterLeads, matchStage, placeToLeadFields } from "./index";
import { createClient } from "../supabase/server";
import type { Interaction, Lead, LeadPatch, Stage } from "../types";
import { isGenericEmail } from "../contact";

/* eslint-disable @typescript-eslint/no-explicit-any */

function toLead(r: any): Lead {
  return {
    id: r.id,
    placeId: r.place_id,
    businessName: r.business_name,
    category: r.category,
    area: r.area,
    city: r.city,
    address: r.address,
    phone: r.phone,
    website: r.website,
    email: r.email,
    contactName: r.contact_name,
    rating: r.rating == null ? null : Number(r.rating),
    reviewCount: r.review_count,
    mapsUrl: r.maps_url,
    lat: r.lat,
    lng: r.lng,
    stageId: r.stage_id,
    ownerId: r.owner_id,
    score: r.score,
    issues: r.issues ?? [],
    scoreBreakdown: r.score_breakdown ?? [],
    estimatedValue: r.estimated_value == null ? null : Number(r.estimated_value),
    nextAction: r.next_action,
    nextActionAt: r.next_action_at,
    legalBasis: r.legal_basis,
    dataSource: r.data_source,
    emailConsent: r.email_consent,
    doNotContact: r.do_not_contact,
    lastContactedAt: r.last_contacted_at,
    tags: (r.lead_tags ?? []).map((t: any) => t.tags?.name).filter(Boolean),
    createdAt: r.created_at,
  };
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export const supabaseStore: DataStore = {
  async currentUser() {
    const sb = await createClient();
    const { data } = await sb.auth.getUser();
    if (!data.user) return null;
    const { data: p } = await sb.from("profiles").select("*").eq("id", data.user.id).single();
    return {
      id: data.user.id,
      name: p?.full_name || data.user.email || "Usuario",
      email: data.user.email ?? null,
      role: p?.role ?? "comercial",
    };
  },

  async stages() {
    const sb = await createClient();
    const rows = check(await sb.from("pipeline_stages").select("*").order("position"));
    return (rows ?? []).map(
      (r: any): Stage => ({ id: r.id, name: r.name, position: r.position, color: r.color, isWon: r.is_won, isLost: r.is_lost }),
    );
  },

  async listLeads(filters) {
    const sb = await createClient();
    const rows = check(await sb.from("leads").select("*, lead_tags(tags(name))").order("score", { ascending: false, nullsFirst: false }).limit(2000));
    return filterLeads((rows ?? []).map(toLead), filters);
  },

  async getLead(id) {
    const sb = await createClient();
    const { data: r } = await sb.from("leads").select("*, lead_tags(tags(name))").eq("id", id).single();
    if (!r) return null;
    const rows = check(
      await sb.from("interactions").select("*, profiles(full_name)").eq("lead_id", id).order("created_at", { ascending: false }),
    );
    const interactions: Interaction[] = (rows ?? []).map((i: any) => ({
      id: i.id,
      leadId: i.lead_id,
      type: i.type,
      subject: i.subject,
      body: i.body,
      createdAt: i.created_at,
      userName: i.profiles?.full_name ?? null,
    }));
    return { lead: toLead(r), interactions };
  },

  async existingPlaceIds(ids) {
    if (!ids.length) return new Set();
    const sb = await createClient();
    const rows = check(await sb.from("leads").select("place_id").in("place_id", ids));
    return new Set((rows ?? []).map((r: any) => r.place_id));
  },

  async recordSearch(params, center, results) {
    const sb = await createClient();
    const { data: auth } = await sb.auth.getUser();
    const search = check(
      await sb
        .from("searches")
        .insert({
          user_id: auth.user?.id,
          keyword: params.keyword,
          area: params.area,
          lat: center?.lat,
          lng: center?.lng,
          radius_km: params.radiusKm,
          min_rating: params.minRating,
          min_reviews: params.minReviews,
          max_reviews: params.maxReviews,
          result_count: results.length,
        })
        .select("id")
        .single(),
    );
    if (!results.length) return;
    check(
      await sb.from("places").upsert(
        results.map((p) => ({
          place_id: p.placeId,
          name: p.name,
          primary_type: p.primaryType,
          primary_type_label: p.category,
          types: p.types,
          address: p.address,
          city: p.city,
          phone: p.phone,
          phone_international: p.phoneInternational,
          website: p.website,
          rating: p.rating,
          review_count: p.reviewCount,
          opening_hours: p.openingHours,
          maps_url: p.mapsUrl,
          lat: p.lat,
          lng: p.lng,
          business_status: p.businessStatus,
          refreshed_at: new Date().toISOString(),
        })),
      ),
    );
    check(
      await sb
        .from("search_results")
        .insert(results.map((p, i) => ({ search_id: (search as any).id, place_id: p.placeId, position: i + 1 }))),
    );
  },

  async addPlaces(places, source) {
    const sb = await createClient();
    const { data: auth } = await sb.auth.getUser();
    const existing = await this.existingPlaceIds(places.map((p) => p.placeId));
    const fresh = places.filter((p) => !existing.has(p.placeId));
    if (fresh.length) {
      const { data: first } = await sb.from("pipeline_stages").select("id").order("position").limit(1).single();
      check(
        await sb.from("leads").upsert(
          fresh.map((p) => {
            const f = placeToLeadFields(p);
            return {
              place_id: f.placeId,
              business_name: f.businessName,
              category: f.category,
              area: f.city,
              city: f.city,
              address: f.address,
              phone: f.phone,
              website: f.website,
              rating: f.rating,
              review_count: f.reviewCount,
              maps_url: f.mapsUrl,
              lat: f.lat,
              lng: f.lng,
              score: f.score,
              issues: f.issues,
              score_breakdown: f.scoreBreakdown,
              estimated_value: p.website ? 100 : 150,
              stage_id: first?.id,
              owner_id: auth.user?.id,
              created_by: auth.user?.id,
              legal_basis: "interes_legitimo",
              data_source: source,
              next_action: "Investigar y preparar primer contacto",
              next_action_at: new Date().toISOString(),
            };
          }),
          { onConflict: "place_id", ignoreDuplicates: true },
        ),
      );
    }
    return { added: fresh.length, skipped: places.length - fresh.length };
  },

  async facets() {
    const leads = await this.listLeads();
    const uniq = (xs: (string | null)[]) => [...new Set(xs.filter(Boolean) as string[])].sort();
    return {
      categories: uniq(leads.map((l) => l.category)),
      areas: uniq(leads.map((l) => l.area)),
      tags: uniq(leads.flatMap((l) => l.tags)),
    };
  },

  async users() {
    const sb = await createClient();
    const rows = check(await sb.from("profiles").select("id, full_name, email").eq("active", true).order("full_name"));
    return (rows ?? []).map((r: any) => ({ id: r.id, name: r.full_name || r.email || "Usuario" }));
  },

  async updateLead(id, patch) {
    const sb = await createClient();
    const map: Record<keyof LeadPatch, string> = {
      businessName: "business_name",
      category: "category",
      area: "area",
      address: "address",
      phone: "phone",
      website: "website",
      email: "email",
      contactName: "contact_name",
      estimatedValue: "estimated_value",
      nextAction: "next_action",
      nextActionAt: "next_action_at",
      legalBasis: "legal_basis",
      dataSource: "data_source",
      ownerId: "owner_id",
    };
    const row: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(patch)) row[map[k as keyof LeadPatch]] = v;
    if ("email" in patch) {
      row.email_is_generic = isGenericEmail(patch.email ?? null);
      if (patch.email) row.email_source = "manual";
    }
    check(await sb.from("leads").update(row).eq("id", id));
  },

  async moveLead(id, stageId) {
    const sb = await createClient();
    const { data: lead } = await sb.from("leads").select("stage_id").eq("id", id).single();
    if (!lead || lead.stage_id === stageId) return;
    const stages = await this.stages();
    const name = (sid: string | null) => stages.find((s) => s.id === sid)?.name ?? "–";
    check(await sb.from("leads").update({ stage_id: stageId }).eq("id", id));
    await this.addInteraction(id, { type: "cambio_etapa", body: `${name(lead.stage_id)} → ${name(stageId)}` });
  },

  async addInteraction(leadId, i) {
    const sb = await createClient();
    const { data: auth } = await sb.auth.getUser();
    check(
      await sb.from("interactions").insert({ lead_id: leadId, user_id: auth.user?.id, type: i.type, subject: i.subject ?? null, body: i.body }),
    );
    if (["llamada", "whatsapp", "formulario", "email_enviado", "reunion"].includes(i.type)) {
      await sb.from("leads").update({ last_contacted_at: new Date().toISOString() }).eq("id", leadId);
    }
  },

  async setTags(leadId, names) {
    const sb = await createClient();
    const clean = [...new Set(names.map((n) => n.trim()).filter(Boolean))];
    if (clean.length) check(await sb.from("tags").upsert(clean.map((name) => ({ name })), { onConflict: "name", ignoreDuplicates: true }));
    const tags = clean.length ? check(await sb.from("tags").select("id, name").in("name", clean)) : [];
    check(await sb.from("lead_tags").delete().eq("lead_id", leadId));
    if ((tags ?? []).length) check(await sb.from("lead_tags").insert((tags as any[]).map((t) => ({ lead_id: leadId, tag_id: t.id }))));
  },

  async markConsent(leadId, via, note) {
    const sb = await createClient();
    check(
      await sb
        .from("leads")
        .update({ email_consent: true, email_consent_at: new Date().toISOString(), email_consent_via: via, legal_basis: "consentimiento" })
        .eq("id", leadId),
    );
    await this.addInteraction(leadId, { type: "consentimiento", body: `Acepta recibir emails comerciales (vía ${via}).${note ? " " + note : ""}` });
  },

  async setDoNotContact(leadId, reason) {
    const sb = await createClient();
    const { data: l } = await sb.from("leads").select("email, phone, place_id").eq("id", leadId).single();
    check(await sb.from("leads").update({ do_not_contact: true, email_consent: false }).eq("id", leadId));
    check(
      await sb.from("suppression_list").insert({
        email: l?.email ?? null,
        domain: emailDomain(l?.email ?? null),
        phone: l?.phone ?? null,
        place_id: l?.place_id ?? null,
        reason,
        source: "manual",
      }),
    );
    // Cualquier secuencia activa se para.
    await sb.from("enrollments").update({ status: "parada_baja" }).eq("lead_id", leadId).eq("status", "activa");
    await this.addInteraction(leadId, { type: "nota", body: `Marcado como "no contactar". ${reason}`.trim() });
  },

  async saveStages(input) {
    const sb = await createClient();
    const current = await this.stages();
    const keep = new Set(input.filter((s) => s.id).map((s) => s.id));
    // Posiciones temporales para no chocar, luego las definitivas.
    for (const [i, s] of input.entries()) {
      const row = { name: s.name, color: s.color, is_won: s.isWon, is_lost: s.isLost, position: i + 1 };
      if (s.id) check(await sb.from("pipeline_stages").update(row).eq("id", s.id));
      else check(await sb.from("pipeline_stages").insert(row));
    }
    const removed = current.filter((s) => !keep.has(s.id));
    if (removed.length) {
      const first = (await this.stages()).find((s) => keep.has(s.id)) ?? (await this.stages())[0];
      const ids = removed.map((s) => s.id);
      check(await sb.from("leads").update({ stage_id: first?.id ?? null }).in("stage_id", ids));
      check(await sb.from("pipeline_stages").delete().in("id", ids));
    }
  },

  async importLeads(rows, source) {
    const sb = await createClient();
    const { data: auth } = await sb.auth.getUser();
    const stages = await this.stages();
    const existing = await this.listLeads();
    let added = 0;
    let updated = 0;
    let skipped = 0;
    for (const r of rows) {
      if (!r.businessName) {
        skipped++;
        continue;
      }
      const match = existing.find(
        (l) =>
          (r.placeId && l.placeId === r.placeId) ||
          (l.businessName.toLowerCase() === r.businessName.toLowerCase() && (l.phone ?? "") === (r.phone ?? "")),
      );
      if (match) {
        check(
          await sb
            .from("leads")
            .update({
              email: match.email ?? r.email,
              phone: match.phone ?? r.phone,
              website: match.website ?? r.website,
              contact_name: match.contactName ?? r.contactName,
              do_not_contact: match.doNotContact || r.doNotContact,
            })
            .eq("id", match.id),
        );
        if (r.tags.length) await this.setTags(match.id, [...match.tags, ...r.tags]);
        updated++;
        continue;
      }
      const stage = matchStage(stages, r.stageName) ?? stages[0];
      const inserted = check(
        await sb
          .from("leads")
          .insert({
            place_id: r.placeId,
            business_name: r.businessName,
            category: r.category,
            area: r.area,
            city: r.area,
            address: r.address,
            phone: r.phone,
            email: r.email,
            email_is_generic: isGenericEmail(r.email),
            email_source: r.email ? "importado" : null,
            website: r.website,
            contact_name: r.contactName,
            rating: r.rating,
            review_count: r.reviewCount,
            stage_id: stage?.id,
            estimated_value: r.estimatedValue,
            next_action: r.nextAction,
            do_not_contact: r.doNotContact,
            legal_basis: "interes_legitimo",
            data_source: source,
            owner_id: auth.user?.id,
            created_by: auth.user?.id,
          })
          .select("id")
          .single(),
      ) as any;
      if (r.tags.length) await this.setTags(inserted.id, r.tags);
      if (r.notes) await this.addInteraction(inserted.id, { type: "nota", body: r.notes });
      if (r.doNotContact) {
        await sb.from("suppression_list").insert({ email: r.email, domain: emailDomain(r.email), phone: r.phone, reason: "Importado como no contactar", source: "importacion" });
      }
      added++;
    }
    return { added, updated, skipped };
  },

  async deleteLead(id) {
    const sb = await createClient();
    check(await sb.from("leads").delete().eq("id", id));
  },
};
