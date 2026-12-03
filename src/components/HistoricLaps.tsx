import { HistoricLapsView } from "@/components/HistoricLapsView";
import { Skeleton } from "@/components/ui/skeleton";
import { driverCode, driverShortName } from "@/lib/format";
import { getLaps, type JolpicaResult } from "@/lib/jolpica";
import { buildLapPositions, lapDriverOrder, lapKey } from "@/lib/laps";
import { constructorColor } from "@/lib/teamColors";

interface HistoricLapsProps {
  season: number;
  round: number;
  results: JolpicaResult[];
}

// Lap-by-lap positions from Jolpica, for the races OpenF1 does not cover.
// Without lap data nothing is rendered and the page stays as it was.
export async function HistoricLaps({
  season,
  round,
  results,
}: HistoricLapsProps) {
  const laps = await getLaps(season, round);
  const data = buildLapPositions(laps);

  if (data.length === 0) {
    return null;
  }

  const byId = new Map(
    results.map((result) => [result.Driver.driverId, result]),
  );

  const drivers = lapDriverOrder(results, laps).map((driverId) => {
    const result = byId.get(driverId);

    return {
      key: lapKey(driverId),
      acronym: result
        ? driverCode(result.Driver)
        : driverId.slice(0, 3).toUpperCase(),
      name: result ? driverShortName(result.Driver) : driverId,
      color: constructorColor(result?.Constructor.constructorId ?? ""),
    };
  });

  return <HistoricLapsView data={data} drivers={drivers} />;
}

export function HistoricLapsSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden>
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-[440px] w-full rounded-md" />
    </div>
  );
}
