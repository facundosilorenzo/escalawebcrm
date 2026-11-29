import type { Lead } from "./types";
import { BRAND } from "./brand";

/** Solo los móviles españoles (6xx, 7xx) pueden tener WhatsApp. */
export function whatsappNumber(phone: string | null): string | null {
  if (!phone) return null;
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("0034")) d = d.slice(4);
  if (d.startsWith("34") && d.length === 11) d = d.slice(2);
  if (d.length === 9 && /^[67]/.test(d)) return `34${d}`;
  return null;
}

/**
 * Primer contacto que pide permiso (LSSI art. 21): breve, concreto y con
 * salida fácil. En la fase D lo redactará la IA con más detalle.
 */
export function permissionMessage(l: Lead): string {
  const hook =
    l.rating && l.reviewCount
      ? `He visto ${l.businessName} en Google Maps: ${l.rating.toString().replace(".", ",")}★ con ${l.reviewCount} reseñas, ¡enhorabuena!`
      : `He visto ${l.businessName} en Google Maps.`;
  const issue = !l.website
    ? "Me he fijado en que todavía no tenéis página web, y muchos clientes os buscan antes en el móvil."
    : l.issues[0]
      ? `Me he fijado en un detalle de vuestra web: ${l.issues[0].charAt(0).toLowerCase()}${l.issues[0].slice(1)}.`
      : "";
  return [
    `Hola${l.contactName ? ` ${l.contactName}` : ""}, soy ${BRAND.sender} de ${BRAND.company}, diseño webs para negocios de ${BRAND.city}.`,
    hook,
    issue,
    "¿Te importa si te envío una propuesta breve con una maqueta gratuita? Si no te interesa, dímelo y no vuelvo a escribirte.",
  ]
    .filter(Boolean)
    .join(" ");
}

export function waLink(phone: string, text: string) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

const GENERIC = ["info", "hola", "contacto", "contact", "reservas", "reserva", "citas", "administracion", "admin", "hello", "ventas", "pedidos", "clinica", "recepcion", "taller", "tienda", "oficina", "comercial"];

/** true si el email parece corporativo genérico (info@, hola@...), que es el preferente. */
export function isGenericEmail(email: string | null): boolean | null {
  if (!email || !email.includes("@")) return null;
  const local = email.split("@")[0].toLowerCase();
  return GENERIC.some((g) => local === g || local.startsWith(g + ".") || local.startsWith(g + "-") || local.startsWith(g));
}
