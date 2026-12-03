import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CircuitView } from "@/components/CircuitView";
import { HistoricLaps, HistoricLapsSkeleton } from "@/components/HistoricLaps";
import { RaceInsights, RaceInsightsSkeleton } from "@/components/RaceInsights";
import { CIRCUIT_LAYOUTS } from "@/lib/circuitLayouts";
import { pickCircuitRace } from "@/lib/circuits";
import {
  getCircuit,
  getCircuitSeasonResults,
  getCircuitSeasons,
  getPitStops,
  getQualifying,
  getSchedule,
} from "@/lib/jolpica";
import { OPENF1_FIRST_SEASON } from "@/lib/openf1";
import { getRaceWeather } from "@/lib/weather";

export const revalidate = 1800;

export async function generateMetadata({
  params,
}: PageProps<"/circuits/[id]">): Promise<Metadata> {
  const { id } = await params;
  const circuit = await getCircuit(id);

  return { title: circuit?.circuitName };
}

export default async function Page({
  params,
  searchParams,
}: PageProps<"/circuits/[id]">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);

  const [circuit, circuitSeasons] = await Promise.all([
    getCircuit(id),
    getCircuitSeasons(id),
  ]);

  if (!circuit) {
    notFound();
  }

  const circuitLayout = CIRCUIT_LAYOUTS[id] ?? null;

  // The circuit's own season list can lag behind the calendar (a circuit on
  // the current schedule may not be listed yet), so a requested season that
  // is missing is checked against that season's schedule.
  const requested = Number(query.season);
  let seasons = circuitSeasons;
  let requestedSchedule: Awaited<ReturnType<typeof getSchedule>> | null = null;

  if (Number.isInteger(requested) && !circuitSeasons.includes(requested)) {
    requestedSchedule = await getSchedule(requested);

    if (requestedSchedule.some((item) => item.Circuit.circuitId === id)) {
      seasons = [requested, ...circuitSeasons].sort((a, b) => b - a);
    }
  }

  const season = seasons.includes(requested)
    ? requested
    : (seasons[0] ?? new Date().getUTCFullYear());

  // Arriving from the calendar carries the round, so a circuit that hosted
  // two races that season opens the one that was clicked.
  const requestedRound = Number(query.round);
  const races = await getCircuitSeasonResults(season, id);
  const race = pickCircuitRace(
    races,
    Number.isInteger(requestedRound) ? requestedRound : null,
  );

  let raceName = race?.raceName ?? null;
  let date = race?.date ?? null;
  let time = race?.time;
  let round = race ? Number(race.round) : null;
  // Only the schedule carries the session times a forecast needs, and a race
  // with results is in the past anyway.
  let weather = null;

  if (!race) {
    const schedule =
      season === requested && requestedSchedule
        ? requestedSchedule
        : await getSchedule(season);
    const atCircuit = schedule.filter((item) => item.Circuit.circuitId === id);
    const scheduled = pickCircuitRace(
      atCircuit,
      Number.isInteger(requestedRound) ? requestedRound : null,
    );

    if (scheduled) {
      raceName = scheduled.raceName;
      date = scheduled.date;
      time = scheduled.time;
      round = Number(scheduled.round);
      weather = await getRaceWeather(scheduled);
    }
  }

  // The circuit page includes the full race of the selected season.
  const [qualifying, pitStops] = await Promise.all([
    round ? getQualifying(season, round) : null,
    round && race ? getPitStops(season, round) : [],
  ]);

  const raceResults = race?.Results ?? [];

  return (
    <CircuitView
      season={season}
      seasons={seasons}
      circuit={circuit}
      circuitLayout={circuitLayout}
      raceName={raceName}
      date={date}
      time={time}
      round={round}
      results={raceResults}
      qualifying={qualifying?.QualifyingResults ?? []}
      pitStops={pitStops}
      weather={weather}
      insights={
        date && season >= OPENF1_FIRST_SEASON && raceResults.length > 0 ? (
          <Suspense key="race-insights" fallback={<RaceInsightsSkeleton />}>
            <RaceInsights season={season} date={date} results={raceResults} />
          </Suspense>
        ) : round && season < OPENF1_FIRST_SEASON && raceResults.length > 0 ? (
          <Suspense key="historic-laps" fallback={<HistoricLapsSkeleton />}>
            <HistoricLaps season={season} round={round} results={raceResults} />
          </Suspense>
        ) : null
      }
      firstSeason={seasons.at(-1) ?? null}
      lastSeason={seasons[0] ?? null}
    />
  );
}
