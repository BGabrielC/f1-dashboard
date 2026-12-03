import type {
  JolpicaCircuit,
  JolpicaConstructor,
  JolpicaDriver,
  JolpicaRace,
  JolpicaResult,
} from "./jolpica";

export interface CircuitResultEntry {
  position: string;
  driver: JolpicaDriver;
  constructor: JolpicaConstructor;
  result: JolpicaResult;
}

export interface SeasonCircuit {
  round: number;
  circuitId: string;
  circuit: JolpicaCircuit;
  raceName: string;
  date: string;
  time?: string;
  topThree: CircuitResultEntry[];
  completed: boolean;
}

export function topThreeFromResults(
  results: JolpicaResult[],
): CircuitResultEntry[] {
  return results.slice(0, 3).map((result) => ({
    position: result.position,
    driver: result.Driver,
    constructor: result.Constructor,
    result,
  }));
}

// A circuit can host more than one race in a season (2020 ran two at the Red
// Bull Ring, Silverstone and Bahrain), so the round tells them apart.
export function pickCircuitRace(
  races: JolpicaRace[],
  round: number | null,
): JolpicaRace | null {
  if (round !== null) {
    const match = races.find((race) => Number(race.round) === round);

    if (match) {
      return match;
    }
  }

  return races[0] ?? null;
}

export function buildSeasonCircuits(
  schedule: JolpicaRace[],
  results: JolpicaRace[],
): SeasonCircuit[] {
  const resultsByRound = new Map<string, JolpicaRace>();

  for (const race of results) {
    resultsByRound.set(race.round, race);
  }

  // One entry per race, not per circuit: a season can visit the same track
  // twice and both races belong on the calendar.
  return schedule
    .map((race) => {
      const topThree = topThreeFromResults(
        resultsByRound.get(race.round)?.Results ?? [],
      );

      return {
        round: Number(race.round),
        circuitId: race.Circuit.circuitId,
        circuit: race.Circuit,
        raceName: race.raceName,
        date: race.date,
        time: race.time,
        topThree,
        completed: topThree.length > 0,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}
