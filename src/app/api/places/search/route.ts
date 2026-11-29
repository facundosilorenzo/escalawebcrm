import { NextResponse } from "next/server";
import { z } from "zod";
import { hasPlacesKey } from "@/lib/env";
import { searchPlaces } from "@/lib/places";
import { demoSearch } from "@/lib/demo-search";
import { getStore } from "@/lib/data";

const schema = z.object({
  keyword: z.string().trim().min(2, "Escribe una categoría o palabra clave"),
  area: z.string().trim().min(2, "Escribe una ciudad o zona"),
  radiusKm: z.coerce.number().min(0.5).max(50).default(5),
  minRating: z.coerce.number().min(0).max(5).nullable().default(null),
  minReviews: z.coerce.number().int().min(0).nullable().default(null),
  maxReviews: z.coerce.number().int().min(0).nullable().default(null),
  onlyWithoutWebsite: z.boolean().default(false),
  hideChains: z.boolean().default(true),
});

export async function POST(req: Request) {
  const store = getStore();
  if (!(await store.currentUser())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Datos no válidos" }, { status: 400 });
  }
  const params = parsed.data;

  try {
    const { center, results } = hasPlacesKey ? await searchPlaces(params) : demoSearch(params);
    const inCrm = await store.existingPlaceIds(results.map((r) => r.placeId));
    if (hasPlacesKey) await store.recordSearch(params, center, results).catch((e) => console.error("recordSearch", e));
    return NextResponse.json({
      demo: !hasPlacesKey,
      center,
      results: results.map((r) => ({ ...r, inCrm: inCrm.has(r.placeId) })),
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
