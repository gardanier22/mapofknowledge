import Link from "next/link";
import { formatStudyDate } from "@/lib/dates";
import { getLearningLevel, LEVEL_LABEL, LEVEL_SWATCH } from "@/lib/learning";
import type { MapPlace, PlaceStats } from "@/lib/types";

type Props = {
  place: MapPlace;
  sovereignName: string | null;
  stats: PlaceStats | undefined;
  onClose: () => void;
};

// Desktop: a card on the right. Phones: a sheet along the bottom.
export default function PlacePanel({ place, sovereignName, stats, onClose }: Props) {
  const entryCount = stats?.entryCount ?? 0;
  const level = getLearningLevel(entryCount);

  return (
    <aside
      aria-label={`${place.name} details`}
      className="absolute inset-x-0 bottom-0 max-h-[55%] overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl md:inset-x-auto md:bottom-auto md:right-4 md:top-4 md:max-h-[calc(100%-8rem)] md:w-80 md:rounded-xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">{place.name}</h2>
          {sovereignName && <p className="text-sm text-slate-500">Territory of {sovereignName}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-mr-1 -mt-1 rounded-md p-1 text-xl leading-none text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          ×
        </button>
      </div>

      <p className="mt-3 flex items-center gap-2 text-sm text-slate-700">
        <span className={`h-2.5 w-2.5 rounded-full ${LEVEL_SWATCH[level]}`} />
        {LEVEL_LABEL[level]}
        {entryCount > 0 && <span className="text-slate-400">· {entryCount} {entryCount === 1 ? "entry" : "entries"}</span>}
      </p>

      {stats?.lastStudied && (
        <p className="mt-1 text-sm text-slate-500">Last studied {formatStudyDate(stats.lastStudied)}</p>
      )}

      <div className="mt-4 border-t border-slate-100 pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Knowledge summary</h3>
        <p className="mt-1 whitespace-pre-line text-sm text-slate-700">
          {stats?.summary || <span className="italic text-slate-400">No summary yet.</span>}
        </p>
      </div>

      <Link
        href={`/places/${place.code}`}
        className="mt-5 block rounded-lg bg-blue-600 px-4 py-2 text-center text-sm font-medium text-white hover:bg-blue-700"
      >
        {entryCount > 0 ? "View journal" : "Start a journal"}
      </Link>
    </aside>
  );
}
