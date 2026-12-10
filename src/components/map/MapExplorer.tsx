"use client";

import { useMemo, useState } from "react";
import WorldMap from "./WorldMap";
import { getLearningLevel, LEVEL_LABEL } from "@/lib/learning";
import type { EntryCounts, MapPlace } from "@/lib/types";

type Props = {
  places: MapPlace[];
  entryCounts: EntryCounts;
};

export default function MapExplorer({ places, entryCounts }: Props) {
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [hoveredName, setHoveredName] = useState<string | null>(null);

  const placesByCode = useMemo(() => new Map(places.map((p) => [p.code, p])), [places]);
  const selected = selectedCode ? placesByCode.get(selectedCode) : undefined;
  const sovereign = selected?.sovereignCode ? placesByCode.get(selected.sovereignCode) : undefined;
  const entryCount = selected ? (entryCounts[selected.code] ?? 0) : 0;

  return (
    <div className="relative h-full w-full bg-sky-50">
      <WorldMap
        entryCounts={entryCounts}
        selectedCode={selectedCode}
        onSelect={setSelectedCode}
        onHover={setHoveredName}
      />

      {/* Hover label */}
      {hoveredName && (
        <div className="pointer-events-none absolute left-4 top-4 rounded-md bg-white/90 px-3 py-1.5 text-sm font-medium text-slate-800 shadow">
          {hoveredName}
        </div>
      )}

      {/* Selected place panel (a fuller version comes in step 2b) */}
      {selected && (
        <div className="absolute bottom-4 left-4 w-72 rounded-lg bg-white p-4 shadow-lg">
          <h2 className="text-lg font-semibold text-slate-900">{selected.name}</h2>
          {sovereign && <p className="text-sm text-slate-500">Territory of {sovereign.name}</p>}
          <p className="mt-2 text-sm text-slate-700">
            {LEVEL_LABEL[getLearningLevel(entryCount)]}
            {entryCount > 0 && ` · ${entryCount} ${entryCount === 1 ? "entry" : "entries"}`}
          </p>
        </div>
      )}
    </div>
  );
}
