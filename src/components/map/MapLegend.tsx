import { LEVEL_LABEL, LEVEL_SWATCH, type LearningLevel } from "@/lib/learning";

const LEVELS: LearningLevel[] = ["unstudied", "studied"];

export default function MapLegend({ studied, total }: { studied: number; total: number }) {
  return (
    <div className="absolute bottom-4 left-4 hidden rounded-lg bg-white/90 px-3 py-2 text-xs text-slate-600 shadow-md md:block">
      <ul className="space-y-1">
        {LEVELS.map((level) => (
          <li key={level} className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${LEVEL_SWATCH[level]}`} />
            {LEVEL_LABEL[level]}
          </li>
        ))}
      </ul>
      <p className="mt-2 border-t border-slate-200 pt-2 font-medium text-slate-700">
        {studied} of {total} explored
      </p>
    </div>
  );
}
