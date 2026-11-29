import "server-only";

/**
 * Sin Supabase configurado la app arranca en "modo demo": datos de ejemplo
 * en memoria, sin login y con resultados de búsqueda simulados.
 */
export const isDemo = !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const hasPlacesKey = Boolean(process.env.GOOGLE_PLACES_API_KEY);
