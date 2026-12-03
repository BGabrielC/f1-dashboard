import { describe, expect, it } from "vitest";
import {
  buildScenarios,
  type Contender,
  fastestLapPoint,
  maxRemainingPoints,
  remainingRaces,
  roundMaxPoints,
  simulateRace,
} from "./championship";
import type { JolpicaRace } from "./jolpica";

function makeRace(round: number, sprint = false): JolpicaRace {
  return {
    season: "2026",
    round: String(round),
    raceName: `Round ${round}`,
    date: `2026-03-${String(round).padStart(2, "0")}`,
    Circuit: {
      circuitId: "c",
      circuitName: "C",
      Location: { lat: "0", long: "0", locality: "T", country: "C" },
    },
    ...(sprint ? { Sprint: { date: "2026-03-01", time: "12:00:00Z" } } : {}),
  };
}

function contender(id: string, points: number, wins = 0): Contender {
  return { id, name: id, points, wins };
}

describe("fastestLapPoint", () => {
  it.each([
    [1950, 1],
    [1959, 1],
    [1960, 0],
    [2018, 0],
    [2019, 1],
    [2024, 1],
    [2025, 0],
    [2026, 0],
  ])("is worth %i points in %i", (season, expected) => {
    expect(fastestLapPoint(season)).toBe(expected);
  });
});

describe("roundMaxPoints", () => {
  it("gives a driver the race win", () => {
    expect(roundMaxPoints(makeRace(1), 2026, "driver")).toBe(25);
  });

  it("adds the sprint win on a sprint weekend", () => {
    expect(roundMaxPoints(makeRace(1, true), 2026, "driver")).toBe(33);
  });

  it("adds the fastest lap point in the seasons that awarded it", () => {
    expect(roundMaxPoints(makeRace(1), 2024, "driver")).toBe(26);
  });

  it("counts both cars for a constructor", () => {
    expect(roundMaxPoints(makeRace(1), 2026, "constructor")).toBe(43);
  });

  it("counts both cars in the sprint too", () => {
    expect(roundMaxPoints(makeRace(1, true), 2026, "constructor")).toBe(58);
  });
});

describe("remainingRaces", () => {
  const schedule = [makeRace(1), makeRace(2), makeRace(3), makeRace(4)];

  it("keeps only the rounds after the one the standings cover", () => {
    expect(remainingRaces(schedule, 2).map((r) => r.round)).toEqual(["3", "4"]);
  });

  it("returns nothing once the season is over", () => {
    expect(remainingRaces(schedule, 4)).toEqual([]);
  });
});

describe("maxRemainingPoints", () => {
  it("adds up every remaining round", () => {
    const races = [makeRace(3), makeRace(4, true)];
    expect(maxRemainingPoints(races, 2026, "driver")).toBe(58);
  });
});

describe("buildScenarios", () => {
  const schedule = [makeRace(1), makeRace(2), makeRace(3), makeRace(4)];

  it("marks a rival who cannot reach the leader as eliminated", () => {
    // Two rounds left: 50 points available.
    const scenario = buildScenarios(
      [contender("leader", 200, 5), contender("far", 149)],
      remainingRaces(schedule, 2),
      2026,
      "driver",
    );

    expect(scenario.contenders[1].alive).toBe(false);
    expect(scenario.contenders[1].maxPossible).toBe(199);
  });

  it("keeps a rival alive when they can pass the leader", () => {
    const scenario = buildScenarios(
      [contender("leader", 200, 5), contender("close", 151)],
      remainingRaces(schedule, 2),
      2026,
      "driver",
    );

    expect(scenario.contenders[1].alive).toBe(true);
  });

  it("eliminates a rival who can only tie but would lose the countback", () => {
    // Reaching 200 means winning both remaining races: 4 wins against 5.
    const scenario = buildScenarios(
      [contender("leader", 200, 5), contender("tie", 150, 2)],
      remainingRaces(schedule, 2),
      2026,
      "driver",
    );

    expect(scenario.contenders[1].maxPossible).toBe(200);
    expect(scenario.contenders[1].alive).toBe(false);
  });

  it("keeps a rival alive when tying on points would win the countback", () => {
    const scenario = buildScenarios(
      [contender("leader", 200, 1), contender("tie", 150, 2)],
      remainingRaces(schedule, 2),
      2026,
      "driver",
    );

    expect(scenario.contenders[1].alive).toBe(true);
  });

  it("reports the title decided when nobody else is alive", () => {
    const scenario = buildScenarios(
      [contender("leader", 200, 5), contender("far", 100)],
      remainingRaces(schedule, 3),
      2026,
      "driver",
    );

    expect(scenario.decided).toBe(true);
  });

  it("says how many points the leader needs to clinch in the next round", () => {
    // One round after the next: 25 available. Leader 200, rival 170.
    const scenario = buildScenarios(
      [contender("leader", 200, 5), contender("rival", 170, 4)],
      remainingRaces(schedule, 2),
      2026,
      "driver",
    );

    // Rival can reach 170 + 25 = 195 in the next round, then 25 more = 220.
    // The leader must sit above 195 + 25 after the next round, so 21 points.
    expect(scenario.clinch).toEqual({ round: 3, pointsNeeded: 21 });
  });

  it("reports no clinch when the leader cannot settle it in the next round", () => {
    const scenario = buildScenarios(
      [contender("leader", 200, 5), contender("rival", 190, 4)],
      remainingRaces(schedule, 2),
      2026,
      "driver",
    );

    expect(scenario.clinch).toBeNull();
  });

  it("has nothing left to play for once the season is over", () => {
    const scenario = buildScenarios(
      [contender("leader", 200, 5), contender("rival", 190, 4)],
      remainingRaces(schedule, 4),
      2026,
      "driver",
    );

    expect(scenario.remainingRounds).toBe(0);
    expect(scenario.maxRemaining).toBe(0);
    expect(scenario.decided).toBe(true);
  });
});

describe("simulateRace", () => {
  const contenders = [
    contender("a", 200, 5),
    contender("b", 190, 3),
    contender("c", 180, 3),
  ];

  it("adds the points for each chosen finishing position", () => {
    const table = simulateRace(contenders, { a: 3, b: 1, c: 2 });

    expect(table.map((row) => [row.id, row.points])).toEqual([
      ["a", 215],
      ["b", 215],
      ["c", 198],
    ]);
  });

  it("breaks a simulated tie on points by wins", () => {
    const table = simulateRace(contenders, { a: 3, b: 1, c: 2 });

    // Both reach 215. The win puts b on 4, still behind a's 5.
    expect(table[0]).toMatchObject({ id: "a", wins: 5 });
    expect(table[1]).toMatchObject({ id: "b", wins: 4 });
  });

  it("leaves a driver untouched when no position is chosen", () => {
    const table = simulateRace(contenders, { a: 1 });
    const b = table.find((row) => row.id === "b");

    expect(b?.points).toBe(190);
  });

  it("scores nothing outside the points positions", () => {
    const table = simulateRace(contenders, { a: 11 });
    const a = table.find((row) => row.id === "a");

    expect(a?.points).toBe(200);
  });
});
