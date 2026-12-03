import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DriverCareer, DriverCareerSkeleton } from "@/components/DriverCareer";
import { DriverView } from "@/components/DriverView";
import type { ProgressionSeries } from "@/components/PointsProgressionChart";
import { driverShortName } from "@/lib/format";
import {
  getConstructorDrivers,
  getDriver,
  getDriverSeasonResults,
  getDriverSeasons,
  getDriverSprintResults,
  getDriverStandings,
  type JolpicaDriver,
} from "@/lib/jolpica";
import {
  buildPointsProgression,
  computeDriverStats,
  pointsGainedByRound,
} from "@/lib/standings";
import { constructorColor } from "@/lib/teamColors";
import { getDriverPhoto } from "@/lib/thesportsdb";

export const revalidate = 1800;

export async function generateMetadata({
  params,
}: PageProps<"/driver/[id]">): Promise<Metadata> {
  const { id } = await params;
  const driver = await getDriver(id);

  return {
    title: driver ? `${driver.givenName} ${driver.familyName}` : undefined,
  };
}

export default async function Page({
  params,
  searchParams,
}: PageProps<"/driver/[id]">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);

  const [driver, seasons] = await Promise.all([
    getDriver(id),
    getDriverSeasons(id),
  ]);

  if (!driver) {
    notFound();
  }

  const requested = Number(query.season);
  const season = seasons.includes(requested)
    ? requested
    : (seasons[0] ?? new Date().getUTCFullYear());

  const photoPromise = getDriverPhoto(driver);

  const [results, driverSprint, standings] = await Promise.all([
    getDriverSeasonResults(season, id),
    getDriverSprintResults(season, id),
    getDriverStandings(season),
  ]);

  const standing =
    standings.standings.find((item) => item.Driver.driverId === id) ?? null;
  const team =
    standing?.Constructors.at(-1) ??
    results.at(-1)?.Results?.[0]?.Constructor ??
    null;

  const stats = computeDriverStats(results, id, driverSprint);
  const position = standing ? Number(standing.position) : null;

  let teammateDriver: JolpicaDriver | undefined;

  if (team) {
    teammateDriver = standing
      ? standings.standings.find(
          (item) =>
            item.Driver.driverId !== id &&
            item.Constructors.some(
              (entry) => entry.constructorId === team.constructorId,
            ),
        )?.Driver
      : (await getConstructorDrivers(season, team.constructorId)).find(
          (item) => item.driverId !== id,
        );
  }

  const driverColor = constructorColor(team?.constructorId ?? "");
  const series: ProgressionSeries[] = [
    { id, name: driverShortName(driver), color: driverColor },
  ];
  const driverIds = [id];

  const allResults = [...results];
  const allSprint = [...driverSprint];
  let teammate = null;

  if (teammateDriver) {
    const [teammateResults, teammateSprint] = await Promise.all([
      getDriverSeasonResults(season, teammateDriver.driverId),
      getDriverSprintResults(season, teammateDriver.driverId),
    ]);

    series.push({
      id: teammateDriver.driverId,
      name: driverShortName(teammateDriver),
      color: "#8b8b8b",
    });
    driverIds.push(teammateDriver.driverId);
    allResults.push(...teammateResults);
    allSprint.push(...teammateSprint);

    teammate = {
      driver: teammateDriver,
      stats: computeDriverStats(
        teammateResults,
        teammateDriver.driverId,
        teammateSprint,
      ),
    };
  }

  const progression = buildPointsProgression(allResults, allSprint, driverIds);
  const perRound = pointsGainedByRound(allResults, allSprint, driverIds);
  const photo = await photoPromise;

  return (
    <DriverView
      season={season}
      seasons={seasons}
      driver={driver}
      position={position}
      team={team}
      photo={photo}
      stats={stats}
      results={results}
      progression={progression}
      series={series}
      perRound={perRound}
      teammate={teammate}
      career={
        <Suspense key="driver-career" fallback={<DriverCareerSkeleton />}>
          <DriverCareer driverId={id} />
        </Suspense>
      }
    />
  );
}
