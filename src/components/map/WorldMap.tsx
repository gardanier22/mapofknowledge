"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { geoEqualEarth, geoPath } from "d3-geo";
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from "d3-zoom";
import { select } from "d3-selection";
import "d3-transition"; // adds .transition() to selections, for smooth button zooms
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { getLearningLevel, LEVEL_FILL } from "@/lib/learning";
import type { StatsByCode } from "@/lib/types";

type ShapeProps = { code: string; name: string };
type WorldTopology = Topology<{ places: GeometryCollection<ShapeProps> }>;

type MapShape = {
  code: string;
  name: string;
  d: string; // SVG path
  area: number; // on-screen size at zoom 1, in square units
  centroid: [number, number]; // where to put the dot for tiny places
};

// The map is drawn in this coordinate space; the SVG scales it to fit the screen.
const WIDTH = 960;
const HEIGHT = 500;
const MAX_ZOOM = 40;
// Shapes smaller than this (at the current zoom) also get a clickable dot.
const TINY_AREA = 6;

type Props = {
  stats: StatsByCode;
  selectedCode: string | null;
  onSelect: (code: string | null) => void;
  onHover: (name: string | null) => void;
};

export default function WorldMap({ stats, selectedCode, onSelect, onHover }: Props) {
  const [features, setFeatures] = useState<Feature<Geometry, ShapeProps>[]>([]);
  const [transform, setTransform] = useState<ZoomTransform>(zoomIdentity);
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  // 1. Load the map file once, in the browser.
  useEffect(() => {
    let cancelled = false;
    fetch("/maps/world.topo.json")
      .then((res) => res.json())
      .then((topo: WorldTopology) => {
        if (!cancelled) setFeatures(feature(topo, topo.objects.places).features);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Project every shape once. Zooming moves the whole group; it never re-projects.
  const shapes = useMemo<MapShape[]>(() => {
    if (features.length === 0) return [];
    const fitTarget: FeatureCollection = {
      type: "FeatureCollection",
      features: features.filter((f) => f.properties.code !== "ATA"), // don't let Antarctica eat space
    };
    const projection = geoEqualEarth().fitExtent([[8, 8], [WIDTH - 8, HEIGHT - 8]], fitTarget);
    const toPath = geoPath(projection);
    return features.map((f) => ({
      code: f.properties.code,
      name: f.properties.name,
      d: toPath(f) ?? "",
      area: toPath.area(f),
      centroid: toPath.centroid(f),
    }));
  }, [features]);

  // 3. Attach d3-zoom to the SVG. It handles wheel, drag, pinch and double-click,
  //    and reports a transform (scale k, offset x/y) that we apply to the map group.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const behavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, MAX_ZOOM])
      .translateExtent([[0, 0], [WIDTH, HEIGHT]]) // can't pan the world off-screen
      .on("zoom", (event: { transform: ZoomTransform }) => setTransform(event.transform));
    zoomRef.current = behavior;
    const selection = select(svg);
    selection.call(behavior);
    return () => {
      selection.on(".zoom", null);
    };
  }, []);

  const zoomBy = (factor: number) => {
    if (svgRef.current && zoomRef.current) {
      select(svgRef.current).transition().duration(300).call(zoomRef.current.scaleBy, factor);
    }
  };
  const resetZoom = () => {
    if (svgRef.current && zoomRef.current) {
      select(svgRef.current).transition().duration(400).call(zoomRef.current.transform, zoomIdentity);
    }
  };

  const k = transform.k;
  const selected = shapes.find((s) => s.code === selectedCode);
  const tiny = shapes.filter((s) => s.area * k * k < TINY_AREA);

  return (
    <div className="relative h-full w-full">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-full w-full cursor-grab touch-none select-none active:cursor-grabbing"
        role="group"
        aria-label="World map"
        onClick={() => onSelect(null)}
      >
        <g transform={transform.toString()}>
          <Shapes shapes={shapes} stats={stats} onSelect={onSelect} onHover={onHover} />

          {/* Dots for places too small to click. They shrink as you zoom so they stay the same size on screen. */}
          {tiny.map((s) => (
            <circle
              key={s.code}
              cx={s.centroid[0]}
              cy={s.centroid[1]}
              r={2 / k}
              className={`${LEVEL_FILL[getLearningLevel(stats[s.code]?.entryCount ?? 0)]} cursor-pointer stroke-white`}
              strokeWidth={0.75}
              vectorEffect="non-scaling-stroke"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(s.code);
              }}
              onMouseEnter={() => onHover(s.name)}
              onMouseLeave={() => onHover(null)}
            />
          ))}

          {/* Selected outline, drawn last so neighbors don't cover it. */}
          {selected && (
            <path
              d={selected.d}
              className="pointer-events-none fill-none stroke-slate-900"
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
            />
          )}
        </g>
      </svg>

      <div className="absolute bottom-4 right-4 flex flex-col overflow-hidden rounded-lg bg-white shadow-md">
        <ZoomButton label="Zoom in" onClick={() => zoomBy(1.8)}>+</ZoomButton>
        <ZoomButton label="Zoom out" onClick={() => zoomBy(1 / 1.8)}>−</ZoomButton>
        <ZoomButton label="Reset view" onClick={resetZoom}>⟲</ZoomButton>
      </div>
    </div>
  );
}

// All 250 country shapes. memo() means zooming, hovering and selecting don't
// re-render them: React skips this component unless its inputs change.
const Shapes = memo(function Shapes({
  shapes,
  stats,
  onSelect,
  onHover,
}: {
  shapes: MapShape[];
  stats: StatsByCode;
  onSelect: (code: string) => void;
  onHover: (name: string | null) => void;
}) {
  return shapes.map((s) => (
    <path
      key={s.code}
      d={s.d}
      tabIndex={0}
      role="button"
      aria-label={s.name}
      className={`${LEVEL_FILL[getLearningLevel(stats[s.code]?.entryCount ?? 0)]} cursor-pointer stroke-white outline-none transition-colors duration-150 focus-visible:fill-amber-300`}
      strokeWidth={0.5}
      vectorEffect="non-scaling-stroke"
      onClick={(e) => {
        e.stopPropagation(); // don't let the background click deselect it
        onSelect(s.code);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(s.code);
        }
      }}
      onMouseEnter={() => onHover(s.name)}
      onMouseLeave={() => onHover(null)}
    />
  ));
});

function ZoomButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex h-9 w-9 items-center justify-center text-lg text-slate-700 hover:bg-slate-100 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-slate-200"
    >
      {children}
    </button>
  );
}
