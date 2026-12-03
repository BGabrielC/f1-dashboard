import { ScenariosView } from "@/components/ScenariosView";
import {
  buildScenarios,
  type Contender,
  remainingRaces,
} from "@/lib/championship";
import { driverName } from "@/lib/format";
import {
  getConstructorStandings,
  getDriverStandings,
  getSchedule,
  getSeasons,
} from "@/lib/jolpica";
import { constructorColor } from "@/lib/teamColors";

export const revalidate = 1800;

export default async function Page({
  searchParams,
}: PageProps<"/standings/scenarios">) {
  const params = await searchParams;
  const seasons = await getSeasons();
  const requested = Number(params.season);
  const season = seasons.includes(requested) ? requested : seasons[0];

  const [driverResult, constructorResult, schedule] = await Promise.all([
    getDriverStandings(season),
    getConstructorStandings(season),
    getSchedule(season),
  ]);

  const round = driverResult.round;
  const races = remainingRaces(schedule, round);

  const colors: Record<string, string> = {};
  const hrefs: Record<string, string> = {};

  const driverContenders: Contender[] = driverResult.standings.map((row) => {
    const team = row.Constructors.at(-1);
    colors[row.Driver.driverId] = constructorColor(team?.constructorId ?? "");
    hrefs[row.Driver.driverId] =
      `/driver/${row.Driver.driverId}?season=${season}`;

    return {
      id: row.Driver.driverId,
      name: driverName(row.Driver),
      points: Number(row.points),
      wins: Number(row.wins),
    };
  });

  const constructorContenders: Contender[] = constructorResult.standings.map(
    (row) => {
      const id = row.Constructor.constructorId;
      colors[id] = constructorColor(id);
      hrefs[id] = `/constructor/${id}?season=${season}`;

      return {
        id,
        name: row.Constructor.name,
        points: Number(row.points),
        wins: Number(row.wins),
      };
    },
  );

  return (
    <ScenariosView
      season={season}
      seasons={seasons}
      round={round}
      drivers={buildScenarios(driverContenders, races, season, "driver")}
      constructors={buildScenarios(
        constructorContenders,
        races,
        season,
        "constructor",
      )}
      colors={colors}
      hrefs={hrefs}
      nextRaceName={races[0]?.raceName ?? null}
    />
  );
}
