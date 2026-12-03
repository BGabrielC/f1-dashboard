import type { JolpicaRace } from "./jolpica";

// The current scoring system. Scenarios only mean anything while a season is
// still running, so older point systems never come into play: a finished
// season has no rounds left and is reported as decided.
export const RACE_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
export const SPRINT_POINTS = [8, 7, 6, 5, 4, 3, 2, 1];

export type Scope = "driver" | "constructor";

export interface Contender {
  id: string;
  name: string;
  points: number;
  wins: number;
}

export interface ContenderScenario extends Contender {
  maxPossible: number;
  gapToLeader: number;
  alive: boolean;
}

export interface ClinchScenario {
  round: number;
  pointsNeeded: number;
}

export interface ChampionshipScenario {
  remainingRounds: number;
  maxRemaining: number;
  contenders: ContenderScenario[];
  clinch: ClinchScenario | null;
  decided: boolean;
}

export interface SimulatedRow extends Contender {
  gained: number;
}

// The extra point for the fastest lap existed in 1950–1959 and again in
// 2019–2024. It was dropped for 2025.
export function fastestLapPoint(season: number): number {
  const awarded =
    (season >= 1950 && season <= 1959) || (season >= 2019 && season <= 2024);

  return awarded ? 1 : 0;
}

// A constructor scores with both cars, so its ceiling is a one-two.
function bestOf(points: number[], scope: Scope): number {
  return scope === "constructor" ? points[0] + points[1] : points[0];
}

export function roundMaxPoints(
  race: JolpicaRace,
  season: number,
  scope: Scope,
): number {
  const sprint = race.Sprint ? bestOf(SPRINT_POINTS, scope) : 0;

  return bestOf(RACE_POINTS, scope) + sprint + fastestLapPoint(season);
}

export function remainingRaces(
  schedule: JolpicaRace[],
  afterRound: number,
): JolpicaRace[] {
  return schedule.filter((race) => Number(race.round) > afterRound);
}

export function maxRemainingPoints(
  races: JolpicaRace[],
  season: number,
  scope: Scope,
): number {
  return races.reduce(
    (total, race) => total + roundMaxPoints(race, season, scope),
    0,
  );
}

function byPointsThenWins(a: Contender, b: Contender): number {
  return b.points - a.points || b.wins - a.wins;
}

// Scoring the maximum means winning every remaining round, so a contender who
// can only draw level on points wins the countback when those wins put them
// ahead of the leader's current total.
function canStillWin(
  contender: Contender,
  leader: Contender,
  maxRemaining: number,
  remainingRounds: number,
): boolean {
  if (contender.id === leader.id) {
    return true;
  }

  const best = contender.points + maxRemaining;

  if (best > leader.points) {
    return true;
  }

  return (
    best === leader.points && contender.wins + remainingRounds > leader.wins
  );
}

// The fewest points the leader can take in the next round and still be out of
// reach, assuming the closest rival takes the maximum everywhere.
function clinchScenario(
  contenders: Contender[],
  races: JolpicaRace[],
  season: number,
  scope: Scope,
): ClinchScenario | null {
  const [leader, rival] = contenders;
  const next = races[0];

  if (!leader || !rival || !next) {
    return null;
  }

  const nextMax = roundMaxPoints(next, season, scope);
  const restMax = maxRemainingPoints(races.slice(1), season, scope);
  const needed = restMax + nextMax + rival.points - leader.points + 1;
  const pointsNeeded = Math.max(0, needed);

  return pointsNeeded > nextMax
    ? null
    : { round: Number(next.round), pointsNeeded };
}

export function buildScenarios(
  contenders: Contender[],
  races: JolpicaRace[],
  season: number,
  scope: Scope,
): ChampionshipScenario {
  const sorted = [...contenders].sort(byPointsThenWins);
  const maxRemaining = maxRemainingPoints(races, season, scope);
  const leader = sorted[0];

  const scenarios: ContenderScenario[] = sorted.map((contender) => ({
    ...contender,
    maxPossible: contender.points + maxRemaining,
    gapToLeader: leader ? leader.points - contender.points : 0,
    alive: leader
      ? canStillWin(contender, leader, maxRemaining, races.length)
      : false,
  }));

  return {
    remainingRounds: races.length,
    maxRemaining,
    contenders: scenarios,
    clinch: clinchScenario(sorted, races, season, scope),
    decided: scenarios.filter((entry) => entry.alive).length <= 1,
  };
}

// A hypothetical next Grand Prix: positions are 1-based, anything outside the
// points scores nothing. Sprint points are not modelled.
export function simulateRace(
  contenders: Contender[],
  positions: Record<string, number>,
): SimulatedRow[] {
  return contenders
    .map((contender) => {
      const position = positions[contender.id];
      const gained = position ? (RACE_POINTS[position - 1] ?? 0) : 0;

      return {
        ...contender,
        gained,
        points: contender.points + gained,
        wins: contender.wins + (position === 1 ? 1 : 0),
      };
    })
    .sort(byPointsThenWins);
}
