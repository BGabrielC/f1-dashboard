import { DriverCareerView } from "@/components/DriverCareerView";
import {
  SkeletonGroupedSection,
  SkeletonStatRow,
} from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import {
  careerByTeam,
  careerTotals,
  championshipsWon,
  firstAndLastRace,
} from "@/lib/career";
import {
  getDriverCareerResults,
  getDriverSeasonStanding,
  type JolpicaDriverStanding,
} from "@/lib/jolpica";

// Lifetime totals. Several pages of results, so it streams in behind the
// season view; without data nothing is rendered.
export async function DriverCareer({ driverId }: { driverId: string }) {
  const results = await getDriverCareerResults(driverId);

  if (results.length === 0) {
    return null;
  }

  // A champion has always won at least one race that year, so only those
  // seasons are checked. For most drivers that means no extra request at all;
  // Jolpica has no career-wide standings endpoint to ask instead.
  const winningSeasons = [
    ...new Set(
      results
        .filter((race) => Number(race.Results?.[0]?.position) === 1)
        .map((race) => race.season),
    ),
  ];

  let championships: { count: number; years: number[] } | null = null;

  try {
    const standings: Array<{
      season: string;
      standing: JolpicaDriverStanding;
    }> = [];

    // One at a time: firing them together trips the rate limiter, and a
    // dropped season would quietly cost the driver a title.
    for (const season of winningSeasons) {
      const standing = await getDriverSeasonStanding(Number(season), driverId);

      if (standing) {
        standings.push({ season, standing });
      }
    }

    championships = championshipsWon(standings);
  } catch {
    // Better an unknown count than a wrong one.
    championships = null;
  }

  const { first, last } = firstAndLastRace(results);

  return (
    <DriverCareerView
      totals={careerTotals(results)}
      teams={careerByTeam(results)}
      championships={championships}
      first={first}
      last={last}
    />
  );
}

export function DriverCareerSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden>
      <Skeleton className="h-8 w-40" />
      <SkeletonStatRow count={8} className="grid-cols-2 sm:grid-cols-4" />
      <SkeletonGroupedSection rows={3} />
    </div>
  );
}
