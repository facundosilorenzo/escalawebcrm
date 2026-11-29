import "server-only";
import type { PlaceResult, SearchParams } from "./types";
import { looksLikeChain, preScore } from "./scoring";

/**
 * Cliente de Google Places API (New): Text Search.
 * Documentación: https://developers.google.com/maps/documentation/places/web-service/text-search
 * Pedimos solo los campos necesarios (field mask) para controlar el coste.
 */
const ENDPOINT = "https://places.googleapis.com/v1/places:searchText";

const FIELDS = [
  "places.id",
  "places.displayName",
  "places.primaryType",
  "places.primaryTypeDisplayName",
  "places.types",
  "places.formattedAddress",
  "places.addressComponents",
  "places.nationalPhoneNumber",
  "places.internationalPhoneNumber",
  "places.websiteUri",
  "places.rating",
  "places.userRatingCount",
  "places.regularOpeningHours.weekdayDescriptions",
  "places.googleMapsUri",
  "places.location",
  "places.businessStatus",
  "nextPageToken",
].join(",");

interface GPlace {
  id: string;
  displayName?: { text: string };
  primaryType?: string;
  primaryTypeDisplayName?: { text: string };
  types?: string[];
  formattedAddress?: string;
  addressComponents?: { longText: string; types: string[] }[];
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  rating?: number;
  userRatingCount?: number;
  regularOpeningHours?: { weekdayDescriptions?: string[] };
  googleMapsUri?: string;
  location?: { latitude: number; longitude: number };
  businessStatus?: string;
}

async function call(body: object, fieldMask: string) {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw new Error("Falta GOOGLE_PLACES_API_KEY en las variables de entorno.");
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": fieldMask,
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google Places respondió ${res.status}: ${text.slice(0, 300)}`);
  }
  return res.json() as Promise<{ places?: GPlace[]; nextPageToken?: string }>;
}

/** Localiza el centro de la zona (ej. "Málaga", "Torremolinos") con una búsqueda barata. */
export async function geocodeArea(area: string): Promise<{ lat: number; lng: number } | null> {
  const data = await call(
    { textQuery: area, languageCode: "es", regionCode: "ES", pageSize: 1 },
    "places.location",
  );
  const loc = data.places?.[0]?.location;
  return loc ? { lat: loc.latitude, lng: loc.longitude } : null;
}

export async function searchPlaces(
  params: SearchParams,
  maxResults = 60,
): Promise<{ center: { lat: number; lng: number } | null; results: Omit<PlaceResult, "inCrm">[] }> {
  const center = await geocodeArea(params.area);
  const radiusM = Math.min(Math.max(params.radiusKm, 0.5), 50) * 1000;

  const all: GPlace[] = [];
  let pageToken: string | undefined;
  do {
    const body: Record<string, unknown> = {
      textQuery: `${params.keyword} en ${params.area}`,
      languageCode: "es",
      regionCode: "ES",
      pageSize: 20,
    };
    if (center) body.locationBias = { circle: { center: { latitude: center.lat, longitude: center.lng }, radius: radiusM } };
    if (params.minRating) body.minRating = params.minRating;
    if (pageToken) body.pageToken = pageToken;
    const data = await call(body, FIELDS);
    all.push(...(data.places ?? []));
    pageToken = data.nextPageToken;
  } while (pageToken && all.length < maxResults);

  return { center, results: normalize(all, params, center) };
}

export function normalize(
  raw: GPlace[],
  params: SearchParams,
  center: { lat: number; lng: number } | null,
): Omit<PlaceResult, "inCrm">[] {
  const nameCount = new Map<string, number>();
  for (const p of raw) {
    const n = (p.displayName?.text ?? "").toLowerCase().trim();
    nameCount.set(n, (nameCount.get(n) ?? 0) + 1);
  }

  const out: Omit<PlaceResult, "inCrm">[] = [];
  const seen = new Set<string>();
  for (const p of raw) {
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    const name = p.displayName?.text ?? "(sin nombre)";
    const lat = p.location?.latitude ?? null;
    const lng = p.location?.longitude ?? null;
    const distanceKm = center && lat != null && lng != null ? haversineKm(center.lat, center.lng, lat, lng) : null;
    const website = p.websiteUri ?? null;
    const likelyChain = looksLikeChain(name, website) || (nameCount.get(name.toLowerCase().trim()) ?? 0) > 1;
    const { score, signals } = preScore({
      website,
      rating: p.rating ?? null,
      reviewCount: p.userRatingCount ?? null,
      businessStatus: p.businessStatus ?? null,
      likelyChain,
    });
    out.push({
      placeId: p.id,
      name,
      primaryType: p.primaryType ?? null,
      category: p.primaryTypeDisplayName?.text ?? null,
      types: p.types ?? [],
      address: p.formattedAddress ?? null,
      city: p.addressComponents?.find((c) => c.types.includes("locality"))?.longText ?? null,
      phone: p.nationalPhoneNumber ?? null,
      phoneInternational: p.internationalPhoneNumber ?? null,
      website,
      rating: p.rating ?? null,
      reviewCount: p.userRatingCount ?? null,
      openingHours: p.regularOpeningHours?.weekdayDescriptions ?? null,
      mapsUrl: p.googleMapsUri ?? null,
      lat,
      lng,
      businessStatus: p.businessStatus ?? null,
      distanceKm,
      signals,
      preScore: score,
      likelyChain,
    });
  }
  return applyFilters(out, params);
}

export function applyFilters<T extends Omit<PlaceResult, "inCrm">>(list: T[], params: SearchParams): T[] {
  return list
    .filter((p) => p.distanceKm == null || p.distanceKm <= params.radiusKm)
    .filter((p) => params.minRating == null || (p.rating ?? 0) >= params.minRating)
    .filter((p) => params.minReviews == null || (p.reviewCount ?? 0) >= params.minReviews)
    .filter((p) => params.maxReviews == null || (p.reviewCount ?? 0) <= params.maxReviews)
    .filter((p) => !params.onlyWithoutWebsite || !p.website || p.signals.some((s) => s.key === "social_only"))
    .filter((p) => !params.hideChains || !p.likelyChain)
    .sort((a, b) => b.preScore - a.preScore);
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}
