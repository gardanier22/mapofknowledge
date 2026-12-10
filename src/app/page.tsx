import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import MapExplorer from "@/components/map/MapExplorer";
import type { StatsByCode } from "@/lib/types";

export default function Home() {
  return (
    <main className="h-dvh w-full overflow-hidden bg-sky-50">
      <Suspense fallback={<MapLoading />}>
        <MapData />
      </Suspense>
    </main>
  );
}

// Runs on the server for every request, so the map always shows your latest entries.
async function MapData() {
  await connection(); // marks this as request-time data, never cached

  const [places, entryStats, summaries] = await Promise.all([
    prisma.place.findMany({
      where: { parentCode: null }, // countries and territories, not states
      select: { code: true, name: true, type: true, sovereignCode: true },
    }),
    // One row per place: how many entries, and the most recent study date.
    prisma.journalEntry.groupBy({
      by: ["placeCode"],
      _count: { _all: true },
      _max: { studiedOn: true },
    }),
    prisma.placeProfile.findMany({
      where: { summary: { not: "" } },
      select: { placeCode: true, summary: true },
    }),
  ]);

  // Combine both queries into { MEX: { entryCount, lastStudied, summary }, ... }
  const stats: StatsByCode = {};
  for (const row of entryStats) {
    stats[row.placeCode] = {
      entryCount: row._count._all,
      lastStudied: row._max.studiedOn?.toISOString().slice(0, 10) ?? null,
      summary: null,
    };
  }
  for (const row of summaries) {
    stats[row.placeCode] = {
      entryCount: stats[row.placeCode]?.entryCount ?? 0,
      lastStudied: stats[row.placeCode]?.lastStudied ?? null,
      summary: row.summary,
    };
  }

  return <MapExplorer places={places} stats={stats} />;
}

function MapLoading() {
  return (
    <div className="flex h-full items-center justify-center text-sm text-slate-500">
      Loading map…
    </div>
  );
}
