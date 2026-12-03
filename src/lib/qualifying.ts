import type { JolpicaQualifyingResult } from "./jolpica";

export type QualiSegment = "Q1" | "Q2" | "Q3";

export interface PoleGap {
  driverId: string;
  best: number;
  gap: number;
}

export interface QualiDuel {
  constructorId: string;
  faster: JolpicaQualifyingResult;
  slower: JolpicaQualifyingResult;
  gap: number;
}

// "1:23.456", and also "58.123" for the short circuits of the early years.
const LAP_TIME = /^(?:(\d+):)?(\d+(?:\.\d+)?)$/;

export function parseLapTime(value: string | undefined): number | null {
  const match = value?.trim().match(LAP_TIME);

  if (!match) {
    return null;
  }

  const minutes = Number(match[1] ?? 0);
  const seconds = Number(match[2]);

  return Math.round((minutes * 60 + seconds) * 1000);
}

// The time that put the driver where they are: the last segment they took
// part in. It is the one the table shows next to the gap.
export function bestQualiTime(result: JolpicaQualifyingResult): number | null {
  for (const value of [result.Q3, result.Q2, result.Q1]) {
    const time = parseLapTime(value);

    if (time !== null) {
      return time;
    }
  }

  return null;
}

// Before 2006 there were no segments, so everything sits in Q1.
export function hasSegments(results: JolpicaQualifyingResult[]): boolean {
  return results.some(
    (result) =>
      parseLapTime(result.Q2) !== null || parseLapTime(result.Q3) !== null,
  );
}

export function eliminatedIn(result: JolpicaQualifyingResult): QualiSegment {
  if (parseLapTime(result.Q3) !== null) {
    return "Q3";
  }

  return parseLapTime(result.Q2) !== null ? "Q2" : "Q1";
}

// Drivers who never set a time have no gap and are left out.
export function gapToPole(results: JolpicaQualifyingResult[]): PoleGap[] {
  const timed: Array<{ driverId: string; best: number }> = [];

  for (const result of results) {
    const best = bestQualiTime(result);

    if (best !== null) {
      timed.push({ driverId: result.Driver.driverId, best });
    }
  }

  const pole = Math.min(...timed.map((entry) => entry.best));

  return timed.map((entry) => ({ ...entry, gap: entry.best - pole }));
}

export function qualiDuel(results: JolpicaQualifyingResult[]): QualiDuel[] {
  const byTeam = new Map<string, JolpicaQualifyingResult[]>();

  for (const result of results) {
    if (bestQualiTime(result) === null) {
      continue;
    }

    const team = result.Constructor.constructorId;
    byTeam.set(team, [...(byTeam.get(team) ?? []), result]);
  }

  const duels: QualiDuel[] = [];

  for (const [constructorId, entries] of byTeam) {
    // Only the usual pair of cars; a third entry (a mid-season swap) is not a
    // duel, so the two fastest are compared.
    if (entries.length < 2) {
      continue;
    }

    const [faster, slower] = entries.sort(
      (a, b) => (bestQualiTime(a) ?? 0) - (bestQualiTime(b) ?? 0),
    );

    duels.push({
      constructorId,
      faster,
      slower,
      gap: (bestQualiTime(slower) ?? 0) - (bestQualiTime(faster) ?? 0),
    });
  }

  return duels.sort((a, b) => a.gap - b.gap);
}
