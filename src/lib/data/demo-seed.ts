import type { Interaction, Lead, Stage } from "../types";

/** Datos ficticios para el modo demo. Ningún negocio es real. */

export const DEMO_STAGES: Stage[] = [
  { id: "s1", name: "Nuevo", position: 1, color: "#64748b", isWon: false, isLost: false },
  { id: "s2", name: "Investigado", position: 2, color: "#0ea5e9", isWon: false, isLost: false },
  { id: "s3", name: "Contactado", position: 3, color: "#6366f1", isWon: false, isLost: false },
  { id: "s4", name: "Respondió", position: 4, color: "#a855f7", isWon: false, isLost: false },
  { id: "s5", name: "Reunión agendada", position: 5, color: "#f59e0b", isWon: false, isLost: false },
  { id: "s6", name: "Propuesta enviada", position: 6, color: "#f97316", isWon: false, isLost: false },
  { id: "s7", name: "Ganado", position: 7, color: "#16a34a", isWon: true, isLost: false },
  { id: "s8", name: "Perdido", position: 8, color: "#dc2626", isWon: false, isLost: true },
];

export interface DemoPlace {
  placeId: string;
  name: string;
  category: string;
  keywords: string[];
  address: string;
  city: string;
  phone: string | null;
  website: string | null;
  rating: number | null;
  reviewCount: number | null;
  lat: number;
  lng: number;
}

const C = { lat: 36.7213, lng: -4.4214 };
const at = (dLat: number, dLng: number) => ({ lat: C.lat + dLat, lng: C.lng + dLng });

export const DEMO_PLACES: DemoPlace[] = [
  { placeId: "demo-01", name: "Peluquería Rizos de Lagunillas", category: "Peluquería", keywords: ["peluquer", "salon", "belleza"], address: "Calle Lagunillas 14, Málaga", city: "Málaga", phone: "611 00 01 01", website: null, rating: 4.7, reviewCount: 86, ...at(0.004, 0.006) },
  { placeId: "demo-02", name: "Barbería El Perchel", category: "Barbería", keywords: ["peluquer", "barber"], address: "Calle Cerrojo 3, Málaga", city: "Málaga", phone: "622 00 01 02", website: "https://instagram.com/barberiaelperchel.demo", rating: 4.8, reviewCount: 132, ...at(-0.006, -0.008) },
  { placeId: "demo-03", name: "Estilo Nerea Peluqueros", category: "Peluquería", keywords: ["peluquer", "salon"], address: "Av. de Andalucía 22, Málaga", city: "Málaga", phone: "952 00 01 03", website: "http://estilonerea-demo.es", rating: 4.4, reviewCount: 54, ...at(-0.003, -0.012) },
  { placeId: "demo-04", name: "Salón Carmen Teatinos", category: "Peluquería", keywords: ["peluquer", "belleza"], address: "Calle Navarro Ledesma 8, Málaga", city: "Málaga", phone: "952 00 01 04", website: null, rating: 4.2, reviewCount: 23, ...at(-0.004, -0.045) },
  { placeId: "demo-05", name: "Marco Aldany Larios", category: "Peluquería", keywords: ["peluquer"], address: "Calle Larios 5, Málaga", city: "Málaga", phone: "952 00 01 05", website: "https://www.marcoaldany.com/centros/malaga-demo", rating: 4.1, reviewCount: 640, ...at(0.0, 0.002) },
  { placeId: "demo-06", name: "Bar Casa Paco El Palo", category: "Restaurante", keywords: ["restaur", "bar", "tapas", "comida"], address: "Av. Salvador Allende 40, Málaga", city: "Málaga", phone: "600 00 02 01", website: null, rating: 4.6, reviewCount: 118, ...at(-0.002, 0.06) },
  { placeId: "demo-07", name: "Taberna La Trinidad", category: "Restaurante", keywords: ["restaur", "bar", "tapas", "comida"], address: "Calle Trinidad 30, Málaga", city: "Málaga", phone: "952 00 02 02", website: "https://facebook.com/tabernalatrinidad.demo", rating: 4.5, reviewCount: 97, ...at(0.009, -0.01) },
  { placeId: "demo-08", name: "Pizzería Nonna Lucía", category: "Pizzería", keywords: ["restaur", "pizz", "comida"], address: "Calle Victoria 61, Málaga", city: "Málaga", phone: "952 00 02 03", website: "http://nonnalucia-demo.com", rating: 4.3, reviewCount: 64, ...at(0.007, 0.004) },
  { placeId: "demo-09", name: "Freiduría Las Delicias", category: "Restaurante", keywords: ["restaur", "pescado", "comida"], address: "Paseo Marítimo Pedregalejo 12, Málaga", city: "Málaga", phone: "952 00 02 04", website: null, rating: 3.9, reviewCount: 41, ...at(-0.004, 0.045) },
  { placeId: "demo-10", name: "Clínica Dental Sonríe Cruz de Humilladero", category: "Clínica dental", keywords: ["dental", "dentist", "clínic", "clinic"], address: "Calle Fernández Fermina 9, Málaga", city: "Málaga", phone: "952 00 03 01", website: "http://sonrie-demo.es", rating: 4.6, reviewCount: 71, ...at(0.01, -0.02) },
  { placeId: "demo-11", name: "Dentista Dra. Ortega", category: "Dentista", keywords: ["dental", "dentist", "clínic", "clinic"], address: "Calle Cuarteles 50, Málaga", city: "Málaga", phone: "952 00 03 02", website: null, rating: 4.9, reviewCount: 38, ...at(-0.008, -0.01) },
  { placeId: "demo-12", name: "Fisioterapia Movimiento Libre", category: "Fisioterapeuta", keywords: ["fisio", "clínic", "clinic", "salud"], address: "Calle Héroe de Sostoa 101, Málaga", city: "Málaga", phone: "952 00 03 03", website: "https://booksy.com/es-es/movimientolibre-demo", rating: 5.0, reviewCount: 29, ...at(-0.014, -0.02) },
  { placeId: "demo-13", name: "Taller Mecánico Hermanos Ruiz", category: "Taller mecánico", keywords: ["taller", "mecánic", "coche"], address: "Polígono Guadalhorce, Calle Diderot 4, Málaga", city: "Málaga", phone: "952 00 04 01", website: null, rating: 4.7, reviewCount: 102, ...at(-0.03, -0.04) },
  { placeId: "demo-14", name: "Floristería Jardín de Lola", category: "Floristería", keywords: ["tienda", "flor", "comercio"], address: "Calle Mármoles 18, Málaga", city: "Málaga", phone: "952 00 05 01", website: null, rating: 4.8, reviewCount: 47, ...at(0.008, -0.006) },
  { placeId: "demo-15", name: "Zapatería Artesana Soho", category: "Zapatería", keywords: ["tienda", "zapat", "comercio"], address: "Calle Tomás Heredia 7, Málaga", city: "Málaga", phone: "952 00 05 02", website: "http://zapateriasoho-demo.es", rating: 4.5, reviewCount: 19, ...at(-0.005, -0.003) },
  { placeId: "demo-16", name: "Academia de Inglés Bright Kids", category: "Academia", keywords: ["academia", "inglés", "clases"], address: "Calle Pacífico 33, Málaga", city: "Málaga", phone: "952 00 06 01", website: "https://linktr.ee/brightkids.demo", rating: 4.9, reviewCount: 61, ...at(-0.012, -0.03) },
  { placeId: "demo-17", name: "Centro de Estética Aloe", category: "Centro de estética", keywords: ["estétic", "belleza", "uñas"], address: "Calle Ollerías 25, Málaga", city: "Málaga", phone: "952 00 01 06", website: null, rating: 4.6, reviewCount: 74, ...at(0.006, -0.004) },
  { placeId: "demo-18", name: "Gimnasio Barrio Fit", category: "Gimnasio", keywords: ["gimnas", "gym", "deporte"], address: "Calle Tejares 11, Málaga", city: "Málaga", phone: null, website: null, rating: 4.4, reviewCount: 3, ...at(0.012, -0.012) },
];

const now = Date.now();
const daysAgo = (d: number) => new Date(now - d * 86400000).toISOString();
const inDays = (d: number) => new Date(now + d * 86400000).toISOString();

function lead(p: Partial<Lead> & Pick<Lead, "id" | "businessName">): Lead {
  return {
    placeId: null, category: null, area: "Málaga", city: "Málaga", address: null, phone: null,
    website: null, email: null, contactName: null, rating: null, reviewCount: null, mapsUrl: null,
    lat: null, lng: null, stageId: "s1", ownerId: "demo-user", score: null, issues: [],
    scoreBreakdown: [], estimatedValue: null, nextAction: null, nextActionAt: null,
    legalBasis: "interes_legitimo", dataSource: "Google Places", emailConsent: false,
    doNotContact: false, tags: [], createdAt: daysAgo(5), ...p,
  };
}

export const DEMO_LEADS: Lead[] = [
  lead({ id: "l1", placeId: "demo-01", businessName: "Peluquería Rizos de Lagunillas", category: "Peluquería", address: "Calle Lagunillas 14, Málaga", phone: "611 00 01 01", rating: 4.7, reviewCount: 86, score: 70, stageId: "s2", issues: ["No tiene página web"], estimatedValue: 150, nextAction: "Llamar para pedir permiso y ofrecer maqueta gratis", nextActionAt: inDays(0), tags: ["sin web"], ...at(0.004, 0.006) }),
  lead({ id: "l2", placeId: "demo-06", businessName: "Bar Casa Paco El Palo", category: "Restaurante", area: "El Palo", address: "Av. Salvador Allende 40, Málaga", phone: "600 00 02 01", rating: 4.6, reviewCount: 118, score: 70, stageId: "s3", issues: ["No tiene página web"], estimatedValue: 150, contactName: "Paco", nextAction: "Seguimiento por WhatsApp", nextActionAt: inDays(0), tags: ["sin web", "hostelería"], ...at(-0.002, 0.06) }),
  lead({ id: "l3", placeId: "demo-02", businessName: "Barbería El Perchel", category: "Barbería", website: "https://instagram.com/barberiaelperchel.demo", phone: "622 00 01 02", rating: 4.8, reviewCount: 132, score: 60, stageId: "s4", issues: ["Su web es solo una red social o un directorio"], estimatedValue: 150, contactName: "Javi", email: "info@barberiaelperchel-demo.es", emailConsent: true, legalBasis: "consentimiento", nextAction: "Enviar ejemplos de webs de barberías", nextActionAt: inDays(1), tags: ["solo instagram"], ...at(-0.006, -0.008) }),
  lead({ id: "l4", placeId: "demo-10", businessName: "Clínica Dental Sonríe Cruz de Humilladero", category: "Clínica dental", website: "http://sonrie-demo.es", phone: "952 00 03 01", rating: 4.6, reviewCount: 71, score: 52, stageId: "s5", issues: ["Web sin HTTPS", "Tarda 7,1 s en cargar en móvil", "Sin botón de WhatsApp"], estimatedValue: 100, contactName: "Dra. Molina", email: "hola@sonrie-demo.es", emailConsent: true, legalBasis: "consentimiento", nextAction: "Reunión en la clínica", nextActionAt: inDays(2), tags: ["renovación", "salud"], ...at(0.01, -0.02) }),
  lead({ id: "l5", placeId: "demo-13", businessName: "Taller Mecánico Hermanos Ruiz", category: "Taller mecánico", phone: "952 00 04 01", rating: 4.7, reviewCount: 102, score: 70, stageId: "s6", issues: ["No tiene página web"], estimatedValue: 150, contactName: "Antonio Ruiz", email: "tallerhermanosruiz-demo@gmail.com", emailConsent: true, legalBasis: "consentimiento", nextAction: "Llamar para cerrar propuesta", nextActionAt: inDays(-1), tags: ["sin web"], ...at(-0.03, -0.04) }),
  lead({ id: "l6", placeId: "demo-14", businessName: "Floristería Jardín de Lola", category: "Floristería", phone: "952 00 05 01", rating: 4.8, reviewCount: 47, score: 70, stageId: "s7", issues: ["No tiene página web"], estimatedValue: 150, contactName: "Lola", emailConsent: true, legalBasis: "consentimiento", tags: ["sin web", "comercio"], ...at(0.008, -0.006) }),
  lead({ id: "l7", placeId: "demo-08", businessName: "Pizzería Nonna Lucía", category: "Pizzería", website: "http://nonnalucia-demo.com", phone: "952 00 02 03", rating: 4.3, reviewCount: 64, score: 38, stageId: "s8", issues: ["Web sin HTTPS", "Diseño antiguo (copyright 2016)"], estimatedValue: 100, nextAction: null, tags: ["renovación"], ...at(0.007, 0.004) }),
  lead({ id: "l8", placeId: "demo-11", businessName: "Dentista Dra. Ortega", category: "Dentista", phone: "952 00 03 02", rating: 4.9, reviewCount: 38, score: 70, stageId: "s1", issues: ["No tiene página web"], estimatedValue: 150, nextAction: "Investigar y preparar primer contacto", nextActionAt: inDays(0), tags: ["sin web", "salud"], ...at(-0.008, -0.01) }),
];

export const DEMO_INTERACTIONS: Interaction[] = [
  { id: "i1", leadId: "l2", type: "llamada", subject: null, body: "Hablé con Paco. Le interesa ver una maqueta; me pide que le escriba por WhatsApp.", createdAt: daysAgo(2), userName: "Facundo" },
  { id: "i2", leadId: "l2", type: "whatsapp", subject: null, body: "Hola Paco, soy Facundo de Escala Web. Como te comenté por teléfono, te preparo una maqueta gratis de la web de Casa Paco con vuestra carta y las fotos de Google. ¿Te la enseño el jueves?", createdAt: daysAgo(2), userName: "Facundo" },
  { id: "i3", leadId: "l3", type: "formulario", subject: null, body: "Mensaje por el formulario de Instagram pidiendo permiso para enviar una propuesta.", createdAt: daysAgo(4), userName: "Facundo" },
  { id: "i4", leadId: "l3", type: "consentimiento", subject: null, body: "Javi acepta recibir información por email en info@barberiaelperchel-demo.es.", createdAt: daysAgo(3), userName: "Facundo" },
  { id: "i5", leadId: "l3", type: "email_recibido", subject: "Re: Web para Barbería El Perchel", body: "Me interesa, ¿cuánto costaría con reservas online?", createdAt: daysAgo(1), userName: null },
];
