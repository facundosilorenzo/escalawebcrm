"use client";
import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, Popup, TileLayer, Circle } from "react-leaflet";
import type { PlaceResult } from "@/lib/types";
import { scoreBand } from "@/lib/scoring";

const COLORS = { alta: "#059669", media: "#d97706", baja: "#64748b" } as const;

export default function ResultsMap({
  results,
  center,
  radiusKm,
  selected,
  onToggle,
}: {
  results: PlaceResult[];
  center: { lat: number; lng: number } | null;
  radiusKm: number;
  selected: Set<string>;
  onToggle: (id: string) => void;
}) {
  const c = center ?? { lat: 36.7213, lng: -4.4214 };
  return (
    <MapContainer center={[c.lat, c.lng]} zoom={13} scrollWheelZoom className="h-[520px] w-full rounded-xl">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {center && <Circle center={[c.lat, c.lng]} radius={radiusKm * 1000} pathOptions={{ color: "#2f6fed", weight: 1, fillOpacity: 0.04 }} />}
      {results
        .filter((r) => r.lat != null && r.lng != null)
        .map((r) => {
          const color = COLORS[scoreBand(r.preScore) ?? "baja"];
          return (
            <CircleMarker
              key={r.placeId}
              center={[r.lat!, r.lng!]}
              radius={selected.has(r.placeId) ? 11 : 8}
              pathOptions={{ color: "#fff", weight: 2, fillColor: color, fillOpacity: 0.95 }}
            >
              <Popup>
                <div className="space-y-1 text-sm">
                  <div className="font-semibold">{r.name}</div>
                  <div className="text-slate-500">{r.category}</div>
                  <div>
                    Puntuación <b>{r.preScore}</b> · ★ {r.rating ?? "–"} ({r.reviewCount ?? 0})
                  </div>
                  <div>{r.website ? r.website : "Sin web"}</div>
                  {!r.inCrm && (
                    <button onClick={() => onToggle(r.placeId)} className="mt-1 text-brand-600 underline">
                      {selected.has(r.placeId) ? "Quitar de la selección" : "Seleccionar"}
                    </button>
                  )}
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
    </MapContainer>
  );
}
