import type {
  JolpicaConstructor,
  JolpicaDriver,
  JolpicaResult,
} from "./jolpica";

export interface RaceMover {
  driver: JolpicaDriver;
  constructor: JolpicaConstructor;
  grid: number;
  finish: number;
  gained: number;
}

// Grid "0" means the driver started from the pit lane, so the difference says
// nothing. Anyone who did not see the flag is left out too: a retirement from
// pole would otherwise read as −19 and take over the ranking.
export function placesGained(result: JolpicaResult): number | null {
  const grid = Number(result.grid);
  const finish = Number(result.positionText);

  if (!Number.isInteger(grid) || grid < 1) {
    return null;
  }

  if (!Number.isInteger(finish) || finish < 1) {
    return null;
  }

  return grid - finish;
}

export function startedFromPitLane(results: JolpicaResult[]): JolpicaResult[] {
  return results.filter((result) => Number(result.grid) === 0);
}

export function raceMovers(results: JolpicaResult[]): RaceMover[] {
  const movers: RaceMover[] = [];

  for (const result of results) {
    const gained = placesGained(result);

    if (gained === null) {
      continue;
    }

    movers.push({
      driver: result.Driver,
      constructor: result.Constructor,
      grid: Number(result.grid),
      finish: Number(result.positionText),
      gained,
    });
  }

  // Ties keep the better finisher first so the order never depends on how
  // Jolpica happened to sort the results.
  return movers.sort((a, b) => b.gained - a.gained || a.finish - b.finish);
}
