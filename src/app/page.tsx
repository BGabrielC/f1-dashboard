import { HomeView } from "@/components/HomeView";
import type { ProgressionSeries } from "@/components/PointsProgressionChart";
import { CIRCUIT_LAYOUTS } from "@/lib/circuitLayouts";
import { driverShortName } from "@/lib/format";
import {
  getConstructorStandings,
  getCurrentSeason,
  getDriverStandings,
  getRaceResults,
  getSchedule,
  getSeasonResults,
  getSeasonSprint,
} from "@/lib/jolpica";
import { getLastCompletedRace, getNextRace } from "@/lib/season";
import { buildPointsProgression, topDriverIds } from "@/lib/standings";
import { constructorColor } from "@/lib/teamColors";
import { getRaceWeather } from "@/lib/weather";

export const revalidate = 1800;

export default async function Page() {
  const season = await getCurrentSeason();

  const [
    schedule,
    driverStandingsResult,
    constructorStandingsResult,
    results,
    sprint,
  ] = await Promise.all([
    getSchedule(season),
    getDriverStandings(season),
    getConstructorStandings(season),
    getSeasonResults(season),
    getSeasonSprint(season),
  ]);

  const nextRace = getNextRace(schedule);
  const lastRaceMeta = getLastCompletedRace(schedule);
  const [lastRace, weather] = await Promise.all([
    lastRaceMeta ? getRaceResults(season, Number(lastRaceMeta.round)) : null,
    nextRace ? getRaceWeather(nextRace) : null,
  ]);

  const topIds = topDriverIds(results, sprint, 5);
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
    <HomeView
      season={season}
      nextRace={nextRace}
      nextLayout={
        nextRace ? (CIRCUIT_LAYOUTS[nextRace.Circuit.circuitId] ?? null) : null
      }
      lastRace={lastRace}
      driverStandings={driverStandingsResult.standings}
      constructorStandings={constructorStandingsResult.standings}
      progression={progression}
      series={series}
      totalRaces={schedule.length}
      weather={weather}
    />
  );
}
