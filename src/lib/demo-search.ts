import "server-only";
import { DEMO_PLACES } from "./data/demo-seed";
import { normalize } from "./places";
import type { SearchParams } from "./types";

/** Búsqueda simulada para el modo demo (sin clave de Google Places). */
export function demoSearch(params: SearchParams) {
  const k = params.keyword.toLowerCase();
  let pool = DEMO_PLACES.filter((p) => p.keywords.some((w) => k.includes(w) || w.includes(k)));
  if (!pool.length) pool = DEMO_PLACES;
  const center = { lat: 36.7213, lng: -4.4214 };
  const raw = pool.map((p) => ({
    id: p.placeId,
    displayName: { text: p.name },
    primaryTypeDisplayName: { text: p.category },
    formattedAddress: p.address,
    addressComponents: [{ longText: p.city, types: ["locality"] }],
    nationalPhoneNumber: p.phone ?? undefined,
    internationalPhoneNumber: p.phone ? `+34 ${p.phone}` : undefined,
    websiteUri: p.website ?? undefined,
    rating: p.rating ?? undefined,
    userRatingCount: p.reviewCount ?? undefined,
    regularOpeningHours: { weekdayDescriptions: ["lunes: 9:30–14:00, 17:00–20:30", "martes: 9:30–14:00, 17:00–20:30", "domingo: Cerrado"] },
    googleMapsUri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name + " " + p.address)}`,
    location: { latitude: p.lat, longitude: p.lng },
    businessStatus: "OPERATIONAL",
  }));
  return { center, results: normalize(raw, params, center) };
}
