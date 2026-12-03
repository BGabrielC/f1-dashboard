import type { ProgressionSeries } from "@/components/PointsProgressionChart";
import { StandingsView } from "@/components/StandingsView";
import { driverShortName } from "@/lib/format";
import {
  getConstructorStandings,
  getDriverStandings,
  getSeasonResults,
  getSeasonSprint,
  getSeasons,
} from "@/lib/jolpica";
import { buildPointsProgression, topDriverIds } from "@/lib/standings";
import { constructorColor } from "@/lib/teamColors";

export const revalidate = 1800;

export default async function Page({ searchParams }: PageProps<"/standings">) {
  const params = await searchParams;
  const seasons = await getSeasons();
  const requested = Number(params.season);
  const season = seasons.includes(requested) ? requested : seasons[0];

  const [driverStandingsResult, constructorStandingsResult, results, sprint] =
    await Promise.all([
      getDriverStandings(season),
      getConstructorStandings(season),
      getSeasonResults(season),
      getSeasonSprint(season),
    ]);

  const topIds = topDriverIds(results, sprint, 10);
  const progression = buildPointsProgression(results, sprint, topIds);

  const driverIndex = new Map<
    string,
    { name: string; constructorId: string }
  >();

  for (const race of results) {
    for (const result of race.Results ?? []) {
      if (!driverIndex.has(result.Driver.driverId)) {
        driverIndex.set(result.Driver.driverId, {
          name: driverShortName(result.Driver),
          constructorId: result.Constructor.constructorId,
        });
      }
    }
  }

  const series: ProgressionSeries[] = topIds.map((id) => ({
    id,
    name: driverIndex.get(id)?.name ?? id,
    color: constructorColor(driverIndex.get(id)?.constructorId ?? ""),
  }));

  return (
    <StandingsView
      season={season}
      seasons={seasons}
      round={driverStandingsResult.round}
      driverStandings={driverStandingsResult.standings}
      constructorStandings={constructorStandingsResult.standings}
      progression={progression}
      series={series}
    />
  );
}
