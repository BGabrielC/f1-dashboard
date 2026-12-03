import type { JolpicaRace } from "./jolpica";

export type RaceStatus = "completed" | "next" | "upcoming";

export function raceDateTime(race: JolpicaRace): Date {
  if (!race.time) {
    return new Date(`${race.date}T00:00:00Z`);
  }

  return new Date(`${race.date}T${race.time}`);
}

export function isRaceCompleted(
  race: JolpicaRace,
  now: Date = new Date(),
): boolean {
  return raceDateTime(race).getTime() < now.getTime();
}

export function getCompletedRaces(
  races: JolpicaRace[],
  now: Date = new Date(),
): JolpicaRace[] {
  return races.filter((race) => isRaceCompleted(race, now));
}

export function getNextRace(
  races: JolpicaRace[],
  now: Date = new Date(),
): JolpicaRace | null {
  return races.find((race) => !isRaceCompleted(race, now)) ?? null;
}

export function getLastCompletedRace(
  races: JolpicaRace[],
  now: Date = new Date(),
): JolpicaRace | null {
  const completed = getCompletedRaces(races, now);
  return completed.at(-1) ?? null;
}

export function getRaceStatus(
  race: JolpicaRace,
  nextRound: number | null,
  now: Date = new Date(),
): RaceStatus {
  if (isRaceCompleted(race, now)) {
    return "completed";
  }

  if (nextRound !== null && Number(race.round) === nextRound) {
    return "next";
  }

  return "upcoming";
}

export function completedRoundCount(
  races: JolpicaRace[],
  now: Date = new Date(),
): number {
  return getCompletedRaces(races, now).length;
}

export function getRounds(races: JolpicaRace[]): number[] {
  return races.map((race) => Number(race.round)).sort((a, b) => a - b);
}

export function formatRaceLabel(race: JolpicaRace): string {
  return `R${race.round} · ${race.raceName}`;
}
