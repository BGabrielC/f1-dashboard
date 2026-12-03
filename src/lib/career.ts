import type { JolpicaDriverStanding, JolpicaRace } from "./jolpica";
import { classifyStatus } from "./reliability";

export interface CareerTotals {
  starts: number;
  wins: number;
  podiums: number;
  poles: number;
  points: number;
  fastestLaps: number;
  dnfs: number;
  bestFinish: number | null;
}

export interface CareerTeam {
  constructorId: string;
  name: string;
  seasons: number[];
  starts: number;
  wins: number;
}

export interface CareerRace {
  season: string;
  round: string;
  raceName: string;
  date: string;
  circuitId: string;
}

// The career endpoint returns one result per race, the driver's own.
function ownResult(race: JolpicaRace) {
  return race.Results?.[0];
}

export function careerTotals(results: JolpicaRace[]): CareerTotals {
  const totals: CareerTotals = {
    starts: 0,
    wins: 0,
    podiums: 0,
    poles: 0,
    points: 0,
    fastestLaps: 0,
    dnfs: 0,
    bestFinish: null,
  };

  for (const race of results) {
    const result = ownResult(race);

    if (!result) {
      continue;
    }

    totals.starts += 1;
    totals.points += Number(result.points) || 0;

    const position = Number(result.position);

    if (position === 1) {
      totals.wins += 1;
    }

    if (position <= 3) {
      totals.podiums += 1;
    }

    if (totals.bestFinish === null || position < totals.bestFinish) {
      totals.bestFinish = position;
    }

    // Poles come from the grid, which saves a request per season. Grid 0 is a
    // pit lane start, never a pole.
    if (Number(result.grid) === 1) {
      totals.poles += 1;
    }

    if (result.FastestLap?.rank === "1") {
      totals.fastestLaps += 1;
    }

    if (classifyStatus(result.status) !== "finished") {
      totals.dnfs += 1;
    }
  }

  return totals;
}

export function careerByTeam(results: JolpicaRace[]): CareerTeam[] {
  const teams = new Map<string, CareerTeam & { seasonSet: Set<number> }>();

  for (const race of results) {
    const result = ownResult(race);

    if (!result) {
      continue;
    }

    const { constructorId, name } = result.Constructor;
    const team = teams.get(constructorId) ?? {
      constructorId,
      name,
      seasons: [],
      seasonSet: new Set<number>(),
      starts: 0,
      wins: 0,
    };

    team.starts += 1;
    team.seasonSet.add(Number(race.season));

    if (Number(result.position) === 1) {
      team.wins += 1;
    }

    teams.set(constructorId, team);
  }

  return [...teams.values()]
    .map(({ seasonSet, ...team }) => ({
      ...team,
      seasons: [...seasonSet].sort((a, b) => a - b),
    }))
    .sort((a, b) => (a.seasons[0] ?? 0) - (b.seasons[0] ?? 0));
}

export function championshipsWon(
  standings: Array<{ season: string; standing: JolpicaDriverStanding }>,
): { count: number; years: number[] } {
  const years = standings
    .filter((entry) => Number(entry.standing.position) === 1)
    .map((entry) => Number(entry.season))
    .sort((a, b) => a - b);

  return { count: years.length, years };
}

export function firstAndLastRace(results: JolpicaRace[]): {
  first: CareerRace | null;
  last: CareerRace | null;
} {
  const races = results
    .filter((race) => race.date)
    .map((race) => ({
      season: race.season,
      round: race.round,
      raceName: race.raceName,
      date: race.date,
      circuitId: race.Circuit.circuitId,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return { first: races[0] ?? null, last: races.at(-1) ?? null };
}
