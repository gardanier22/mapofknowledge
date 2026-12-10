"use client";

import { useEffect, useMemo, useState } from "react";
import { geoEqualEarth, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { getLearningLevel, LEVEL_FILL } from "@/lib/learning";
import type { EntryCounts } from "@/lib/types";

type ShapeProps = { code: string; name: string };
type WorldTopology = Topology<{ places: GeometryCollection<ShapeProps> }>;

// The map is drawn in this coordinate space; the SVG scales it to fit the screen.
const WIDTH = 960;
const HEIGHT = 500;

type Props = {
  entryCounts: EntryCounts;
  selectedCode: string | null;
  onSelect: (code: string | null) => void;
  onHover: (name: string | null) => void;
};

export default function WorldMap({ entryCounts, selectedCode, onSelect, onHover }: Props) {
  const [shapes, setShapes] = useState<Feature<Geometry, ShapeProps>[]>([]);

  // 1. Load the map file once, in the browser.
  useEffect(() => {
    let cancelled = false;
    fetch("/maps/world.topo.json")
      .then((res) => res.json())
      .then((topo: WorldTopology) => {
        if (!cancelled) setShapes(feature(topo, topo.objects.places).features);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Turn each shape into an SVG path string. Runs once, not on every hover.
  const paths = useMemo(() => {
    if (shapes.length === 0) return [];
    // Fit everything except Antarctica to the frame, so it doesn't eat space.
    const fitTarget: FeatureCollection = {
      type: "FeatureCollection",
      features: shapes.filter((s) => s.properties.code !== "ATA"),
    };
    const projection = geoEqualEarth().fitExtent([[8, 8], [WIDTH - 8, HEIGHT - 8]], fitTarget);
    const toPath = geoPath(projection);
    return shapes.map((s) => ({ code: s.properties.code, name: s.properties.name, d: toPath(s) ?? "" }));
  }, [shapes]);

  const selected = paths.find((p) => p.code === selectedCode);

  // 3. Draw. Colors come from the learning level of each place.
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="h-full w-full"
      role="group"
      aria-label="World map"
      onClick={() => onSelect(null)}
    >
      {paths.map((p) => (
        <path
          key={p.code}
          d={p.d}
          tabIndex={0}
          role="button"
          aria-label={p.name}
          className={`${LEVEL_FILL[getLearningLevel(entryCounts[p.code] ?? 0)]} cursor-pointer stroke-white outline-none transition-colors duration-150 focus-visible:fill-amber-300`}
          strokeWidth={0.5}
          vectorEffect="non-scaling-stroke"
          onClick={(e) => {
            e.stopPropagation(); // don't let the background click deselect it
            onSelect(p.code);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelect(p.code);
            }
          }}
          onMouseEnter={() => onHover(p.name)}
          onMouseLeave={() => onHover(null)}
        />
      ))}

      {/* Outline the selected place on top, so neighbors don't cover its border. */}
      {selected && (
        <path
          d={selected.d}
          className="pointer-events-none fill-none stroke-slate-900"
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}
