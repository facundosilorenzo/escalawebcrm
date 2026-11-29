export type Role = "admin" | "comercial";

/** Resultado normalizado de Google Places (Text Search, API nueva). */
export interface PlaceResult {
  placeId: string;
  name: string;
  primaryType: string | null;
  category: string | null;
  types: string[];
  address: string | null;
  city: string | null;
  phone: string | null;
  phoneInternational: string | null;
  website: string | null;
  rating: number | null;
  reviewCount: number | null;
  openingHours: string[] | null;
  mapsUrl: string | null;
  lat: number | null;
  lng: number | null;
  businessStatus: string | null;
  distanceKm: number | null;
  /** Señales calculadas solo con los datos de Google (antes de auditar la web). */
  signals: Signal[];
  preScore: number;
  likelyChain: boolean;
  inCrm: boolean;
}

export interface Signal {
  key: string;
  label: string;
  points: number;
}

export interface SearchParams {
  keyword: string;
  area: string;
  radiusKm: number;
  minRating: number | null;
  minReviews: number | null;
  maxReviews: number | null;
  onlyWithoutWebsite: boolean;
  hideChains: boolean;
}

export interface Stage {
  id: string;
  name: string;
  position: number;
  color: string;
  isWon: boolean;
  isLost: boolean;
}

export interface Lead {
  id: string;
  placeId: string | null;
  businessName: string;
  category: string | null;
  area: string | null;
  city: string | null;
  address: string | null;
  phone: string | null;
  website: string | null;
  email: string | null;
  contactName: string | null;
  rating: number | null;
  reviewCount: number | null;
  mapsUrl: string | null;
  lat: number | null;
  lng: number | null;
  stageId: string | null;
  ownerId: string | null;
  score: number | null;
  issues: string[];
  scoreBreakdown: Signal[];
  estimatedValue: number | null;
  nextAction: string | null;
  nextActionAt: string | null;
  legalBasis: string | null;
  dataSource: string | null;
  emailConsent: boolean;
  doNotContact: boolean;
  lastContactedAt?: string | null;
  tags: string[];
  createdAt: string;
}

export interface Interaction {
  id: string;
  leadId: string;
  type: string;
  subject: string | null;
  body: string | null;
  createdAt: string;
  userName: string | null;
}

export interface LeadFilters {
  q?: string;
  stageId?: string;
  category?: string;
  area?: string;
  minScore?: number;
  tag?: string;
}

export interface LeadPatch {
  businessName?: string;
  category?: string | null;
  area?: string | null;
  address?: string | null;
  phone?: string | null;
  website?: string | null;
  email?: string | null;
  contactName?: string | null;
  estimatedValue?: number | null;
  nextAction?: string | null;
  nextActionAt?: string | null;
  legalBasis?: string | null;
  dataSource?: string | null;
  ownerId?: string | null;
}

export interface StageInput {
  id?: string;
  name: string;
  color: string;
  isWon: boolean;
  isLost: boolean;
}

/** Fila normalizada de un CSV/Excel importado. */
export interface ImportRow {
  businessName: string;
  category: string | null;
  area: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  contactName: string | null;
  stageName: string | null;
  estimatedValue: number | null;
  nextAction: string | null;
  notes: string | null;
  tags: string[];
  doNotContact: boolean;
  placeId: string | null;
  rating: number | null;
  reviewCount: number | null;
}

export interface ImportResult {
  added: number;
  updated: number;
  skipped: number;
}
