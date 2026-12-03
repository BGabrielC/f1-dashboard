import type { JolpicaRace } from "./jolpica";

export interface ProgressionPoint {
  round: number;
  [driverId: string]: number;
}

export interface DriverSeasonStats {
  starts: number;
  wins: number;
  podiums: number;
  points: number;
  bestFinish: number | null;
  fastestLaps: number;
}

function collectPointsByRound(
  results: JolpicaRace[],
  sprint: JolpicaRace[],
): Map<number, Map<string, number>> {
  const byRound = new Map<number, Map<string, number>>();

  const add = (round: number, driverId: string, points: number) => {
    const roundMap = byRound.get(round) ?? new Map<string, number>();
    roundMap.set(driverId, (roundMap.get(driverId) ?? 0) + points);
    byRound.set(round, roundMap);
  };

  for (const race of results) {
    const round = Number(race.round);
    for (const result of race.Results ?? []) {
      add(round, result.Driver.driverId, Number(result.points));
    }
  }

  for (const race of sprint) {
    const round = Number(race.round);
    for (const result of race.SprintResults ?? []) {
      add(round, result.Driver.driverId, Number(result.points));
    }
  }

  return byRound;
}

export function totalPointsByDriver(
  results: JolpicaRace[],
  sprint: JolpicaRace[],
): Map<string, number> {
  const totals = new Map<string, number>();

  for (const roundMap of collectPointsByRound(results, sprint).values()) {
    for (const [driverId, points] of roundMap) {
      totals.set(driverId, (totals.get(driverId) ?? 0) + points);
    }
  }

  return totals;
}

export function topDriverIds(
  results: JolpicaRace[],
  sprint: JolpicaRace[],
  limit: number,
): string[] {
  return [...totalPointsByDriver(results, sprint).entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([driverId]) => driverId);
}

export function buildPointsProgression(
  results: JolpicaRace[],
  sprint: JolpicaRace[],
  driverIds: string[],
): ProgressionPoint[] {
  const byRound = collectPointsByRound(results, sprint);
  const rounds = [...byRound.keys()].sort((a, b) => a - b);
  const cumulative = new Map<string, number>();
  const points: ProgressionPoint[] = [];

  for (const round of rounds) {
    const roundMap = byRound.get(round) ?? new Map<string, number>();

    for (const driverId of driverIds) {
      cumulative.set(
        driverId,
        (cumulative.get(driverId) ?? 0) + (roundMap.get(driverId) ?? 0),
      );
    }

    const point: ProgressionPoint = { round };

    for (const driverId of driverIds) {
      point[driverId] = cumulative.get(driverId) ?? 0;
    }

    points.push(point);
  }

  return points;
}

export function pointsGainedByRound(
  results: JolpicaRace[],
  sprint: JolpicaRace[],
  driverIds: string[],
): ProgressionPoint[] {
  const byRound = collectPointsByRound(results, sprint);
  const rounds = [...byRound.keys()].sort((a, b) => a - b);

  return rounds.map((round) => {
    const roundMap = byRound.get(round) ?? new Map<string, number>();
    const point: ProgressionPoint = { round };

    for (const driverId of driverIds) {
      point[driverId] = roundMap.get(driverId) ?? 0;
    }

    return point;
  });
}

export function computeDriverStats(
  results: JolpicaRace[],
  driverId: string,
  sprint: JolpicaRace[] = [],
): DriverSeasonStats {
  const stats: DriverSeasonStats = {
    starts: 0,
    wins: 0,
    podiums: 0,
    points: 0,
    bestFinish: null,
    fastestLaps: 0,
  };

  for (const race of results) {
    const result = (race.Results ?? []).find(
      (item) => item.Driver.driverId === driverId,
    );

    if (!result) {
      continue;
    }

    stats.starts += 1;
    stats.points += Number(result.points);

    const position = Number(result.position);

    if (position === 1) {
      stats.wins += 1;
    }

    if (position <= 3) {
      stats.podiums += 1;
    }

    if (stats.bestFinish === null || position < stats.bestFinish) {
      stats.bestFinish = position;
    }

    if (result.FastestLap?.rank === "1") {
      stats.fastestLaps += 1;
    }
  }

  for (const race of sprint) {
    const result = (race.SprintResults ?? []).find(
      (item) => item.Driver.driverId === driverId,
    );

    if (result) {
      stats.points += Number(result.points);
    }
  }

  return stats;
}
