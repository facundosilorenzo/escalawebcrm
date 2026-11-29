import type { Signal } from "./types";

/**
 * Puntuación previa (0-100) calculada solo con datos de Google Places.
 * En la fase C se suman las señales de la auditoría de la web
 * (HTTPS, responsive, PageSpeed, formulario, WhatsApp, diseño antiguo).
 *
 * El segmento objetivo son negocios pequeños o en crecimiento: se premian
 * entre ~10 y 150 reseñas con buena nota y se penalizan cadenas y franquicias.
 */

const SOCIAL_OR_DIRECTORY = [
  "facebook.com", "fb.com", "instagram.com", "linktr.ee", "tiktok.com", "twitter.com", "x.com",
  "tripadvisor.", "eltenedor.", "thefork.", "booksy.com", "treatwell.", "doctoralia.", "wa.me",
  "whatsapp.com", "business.site", "sites.google.com", "paginasamarillas.", "justeat.", "glovoapp.",
  "ubereats.", "linkedin.com", "youtube.com",
];

const KNOWN_CHAINS = [
  "mercadona", "carrefour", "lidl", "aldi", "dia ", "supermercados dia", "eroski", "hipercor",
  "telepizza", "domino's", "dominos", "pizza hut", "mcdonald", "burger king", "kfc", "starbucks",
  "100 montaditos", "vips", "rodilla", "five guys", "goiko", "tgb", "tagliatella", "ginos",
  "foster's hollywood", "muerde la pasta", "llaollao", "pans & company", "taco bell", "popeyes",
  "vitaldent", "dentix", "sanitas", "adeslas", "clínica baviera", "clinica baviera", "multiópticas",
  "multiopticas", "general óptica", "general optica", "alain afflelou", "opticalia", "visionlab",
  "marco aldany", "llongueras", "jean louis david", "carglass", "norauto", "midas", "feu vert",
  "remax", "re/max", "tecnocasa", "century 21", "engel & völkers", "anytime fitness", "basic-fit",
  "basic fit", "mcfit", "vivagym", "holiday gym", "movistar", "vodafone", "orange", "primor",
  "druni", "zara", "mango", "decathlon", "kiko milano", "sprinter", "game stop", "mediamarkt",
];

export function isSocialOrDirectory(url: string | null): boolean {
  if (!url) return false;
  const u = url.toLowerCase();
  return SOCIAL_OR_DIRECTORY.some((d) => u.includes(d));
}

export function looksLikeChain(name: string, website: string | null): boolean {
  const n = ` ${name.toLowerCase()} `;
  if (KNOWN_CHAINS.some((c) => n.includes(` ${c.trim()}`))) return true;
  if (website && /\/(tiendas?|locales|centros|clinicas|stores?|restaurantes)\//i.test(website)) return true;
  return false;
}

export interface PreScoreInput {
  website: string | null;
  rating: number | null;
  reviewCount: number | null;
  businessStatus: string | null;
  likelyChain: boolean;
}

export function preScore(p: PreScoreInput): { score: number; signals: Signal[] } {
  const signals: Signal[] = [];
  const reviews = p.reviewCount ?? 0;
  const rating = p.rating ?? 0;

  if (p.businessStatus && p.businessStatus !== "OPERATIONAL") {
    return {
      score: 0,
      signals: [{ key: "closed", label: "Figura como cerrado en Google", points: 0 }],
    };
  }

  if (!p.website) {
    signals.push({ key: "no_website", label: "No tiene página web", points: 55 });
  } else if (isSocialOrDirectory(p.website)) {
    signals.push({
      key: "social_only",
      label: "Su web es solo una red social o un directorio",
      points: 45,
    });
  }

  if (rating >= 4.3 && reviews >= 20 && reviews <= 150) {
    signals.push({
      key: "small_strong",
      label: `Negocio pequeño con clientes contentos (${fmtRating(rating)}★, ${reviews} reseñas)`,
      points: 15,
    });
  } else if (rating >= 4.0 && reviews >= 10 && reviews <= 400) {
    signals.push({
      key: "traction",
      label: `Tiene clientela (${fmtRating(rating)}★, ${reviews} reseñas)`,
      points: 8,
    });
  }

  if (reviews < 5) {
    signals.push({ key: "few_reviews", label: "Menos de 5 reseñas: poca actividad visible", points: -10 });
  }
  if (reviews > 400) {
    signals.push({ key: "big", label: "Más de 400 reseñas: probablemente un negocio grande", points: -10 });
  }
  if (p.likelyChain) {
    signals.push({ key: "chain", label: "Parece una cadena o franquicia", points: -15 });
  }

  const raw = signals.reduce((s, x) => s + x.points, 0);
  return { score: Math.max(0, Math.min(100, raw)), signals };
}

export function scoreBand(score: number | null): "alta" | "media" | "baja" | null {
  if (score == null) return null;
  if (score >= 70) return "alta";
  if (score >= 40) return "media";
  return "baja";
}

function fmtRating(r: number) {
  return r.toFixed(1).replace(".", ",");
}
