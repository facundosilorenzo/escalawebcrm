import { NextResponse } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/data";

const signal = z.object({ key: z.string(), label: z.string(), points: z.number() });
const place = z.object({
  placeId: z.string().min(1),
  name: z.string(),
  primaryType: z.string().nullable(),
  category: z.string().nullable(),
  types: z.array(z.string()),
  address: z.string().nullable(),
  city: z.string().nullable(),
  phone: z.string().nullable(),
  phoneInternational: z.string().nullable(),
  website: z.string().nullable(),
  rating: z.number().nullable(),
  reviewCount: z.number().nullable(),
  openingHours: z.array(z.string()).nullable(),
  mapsUrl: z.string().nullable(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  businessStatus: z.string().nullable(),
  distanceKm: z.number().nullable(),
  signals: z.array(signal),
  preScore: z.number(),
  likelyChain: z.boolean(),
});

const schema = z.object({
  places: z.array(place).min(1).max(100),
  source: z.string().max(300),
});

export async function POST(req: Request) {
  const store = getStore();
  if (!(await store.currentUser())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Datos no válidos" }, { status: 400 });
  try {
    const res = await store.addPlaces(parsed.data.places, parsed.data.source);
    return NextResponse.json(res);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
