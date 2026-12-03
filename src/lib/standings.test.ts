import { describe, expect, it } from "vitest";
import type { JolpicaDriver, JolpicaRace, JolpicaResult } from "./jolpica";
import {
  buildPointsProgression,
  computeDriverStats,
  pointsGainedByRound,
  topDriverIds,
  totalPointsByDriver,
} from "./standings";

function makeDriver(driverId: string): JolpicaDriver {
  return {
    driverId,
    givenName: driverId,
    familyName: "Test",
    dateOfBirth: "2000-01-01",
    nationality: "Test",
  };
}

function makeResult(
  driverId: string,
  position: number,
  points: number,
  fastest = false,
): JolpicaResult {
  return {
    position: String(position),
    positionText: String(position),
    points: String(points),
    Driver: makeDriver(driverId),
    Constructor: {
      constructorId: "team",
      name: "Team",
      nationality: "Test",
    },
    grid: "1",
    laps: "50",
    status: "Finished",
    FastestLap: fastest ? { rank: "1" } : undefined,
  };
}

function makeRace(round: number, results: JolpicaResult[]): JolpicaRace {
  return {
    season: "2026",
    round: String(round),
    raceName: `Round ${round}`,
    date: "2026-01-01",
    Circuit: {
      circuitId: "test",
      circuitName: "Test",
      Location: { lat: "0", long: "0", locality: "Test", country: "Test" },
    },
    Results: results,
  };
}

const results = [
  makeRace(1, [makeResult("a", 1, 25, true), makeResult("b", 2, 18)]),
  makeRace(2, [makeResult("b", 1, 25), makeResult("a", 3, 15)]),
];

const sprint = [
  {
    ...makeRace(1, []),
    SprintResults: [makeResult("a", 1, 8), makeResult("b", 2, 7)],
  },
];

describe("totalPointsByDriver", () => {
  it("adds race and sprint points", () => {
    const totals = totalPointsByDriver(results, sprint);
    expect(totals.get("a")).toBe(25 + 15 + 8);
    expect(totals.get("b")).toBe(18 + 25 + 7);
  });
});

describe("topDriverIds", () => {
  it("orders drivers by total points", () => {
    expect(topDriverIds(results, sprint, 2)).toEqual(["b", "a"]);
  });
});

describe("buildPointsProgression", () => {
  it("accumulates points per round", () => {
    const progression = buildPointsProgression(results, sprint, ["a", "b"]);
    expect(progression).toEqual([
      { round: 1, a: 33, b: 25 },
      { round: 2, a: 48, b: 50 },
    ]);
  });
});

describe("pointsGainedByRound", () => {
  it("reports points scored in each round", () => {
    expect(pointsGainedByRound(results, sprint, ["a", "b"])).toEqual([
      { round: 1, a: 33, b: 25 },
      { round: 2, a: 15, b: 25 },
    ]);
  });
});

describe("computeDriverStats", () => {
  it("aggregates season statistics", () => {
    const stats = computeDriverStats(results, "a");
    expect(stats).toEqual({
      starts: 2,
      wins: 1,
      podiums: 2,
      points: 40,
      bestFinish: 1,
      fastestLaps: 1,
    });
  });

  it("returns empty stats for unknown drivers", () => {
    expect(computeDriverStats(results, "z").starts).toBe(0);
  });
});
