import "server-only";
import type { DataStore } from "./index";
import { filterLeads, placeToLeadFields } from "./index";
import { createClient } from "../supabase/server";
import type { Interaction, Lead, Stage } from "../types";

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
};
