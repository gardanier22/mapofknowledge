import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import MapExplorer from "@/components/map/MapExplorer";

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

  const [places, counts] = await Promise.all([
    prisma.place.findMany({
      where: { parentCode: null }, // countries and territories, not states
      select: { code: true, name: true, type: true, sovereignCode: true },
    }),
    prisma.journalEntry.groupBy({
      by: ["placeCode"],
      _count: { _all: true },
    }),
  ]);

  // { MEX: 4, JPN: 1, ... }
  const entryCounts = Object.fromEntries(
    counts.map((c) => [c.placeCode, c._count._all]),
  );

  return <MapExplorer places={places} entryCounts={entryCounts} />;
}

function MapLoading() {
  return (
    <div className="flex h-full items-center justify-center text-sm text-slate-500">
      Loading map…
    </div>
  );
}
