"use client";

import { useEffect, useMemo, useState } from "react";
import WorldMap from "./WorldMap";
import PlacePanel from "./PlacePanel";
import MapLegend from "./MapLegend";
import type { MapPlace, StatsByCode } from "@/lib/types";

type Props = {
  places: MapPlace[];
  stats: StatsByCode;
};

export default function MapExplorer({ places, stats }: Props) {
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [hoveredName, setHoveredName] = useState<string | null>(null);

  const placesByCode = useMemo(() => new Map(places.map((p) => [p.code, p])), [places]);
  const selected = selectedCode ? placesByCode.get(selectedCode) : undefined;
  const sovereignName = selected?.sovereignCode
    ? (placesByCode.get(selected.sovereignCode)?.name ?? null)
    : null;
  const studiedCount = places.filter((p) => (stats[p.code]?.entryCount ?? 0) > 0).length;

  // Escape closes the panel.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedCode(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="relative h-full w-full bg-sky-50">
      <WorldMap stats={stats} selectedCode={selectedCode} onSelect={setSelectedCode} onHover={setHoveredName} />

      <h1 className="pointer-events-none absolute left-4 top-4 text-lg font-semibold tracking-tight text-slate-800">
        Andrew&rsquo;s Map of Knowledge
      </h1>

      {hoveredName && (
        <div className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-slate-900/85 px-3 py-1 text-sm font-medium text-white shadow">
          {hoveredName}
        </div>
      )}

      <MapLegend studied={studiedCount} total={places.length} />

      {selected && (
        <PlacePanel
          place={selected}
          sovereignName={sovereignName}
          stats={stats[selected.code]}
          onClose={() => setSelectedCode(null)}
        />
      )}
    </div>
  );
}
