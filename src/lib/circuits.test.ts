import { describe, expect, it } from "vitest";
import {
  buildSeasonCircuits,
  pickCircuitRace,
  topThreeFromResults,
} from "./circuits";
import type { JolpicaRace, JolpicaResult } from "./jolpica";

function makeDriver(id: string) {
  return {
    driverId: id,
    givenName: id,
    familyName: "Test",
    dateOfBirth: "2000-01-01",
    nationality: "Test",
  };
}

function makeResult(driverId: string, position: number): JolpicaResult {
  return {
    position: String(position),
    positionText: String(position),
    points: "0",
    Driver: makeDriver(driverId),
    Constructor: { constructorId: "team", name: "Team", nationality: "Test" },
    grid: "1",
    laps: "50",
    status: "Finished",
  };
}

function makeRace(
  round: number,
  circuitId: string,
  date: string,
  results: JolpicaResult[] = [],
): JolpicaRace {
  return {
    season: "2026",
    round: String(round),
    raceName: `Round ${round}`,
    date,
    Circuit: {
      circuitId,
      circuitName: `Circuit ${circuitId}`,
      Location: { lat: "0", long: "0", locality: "Town", country: "Country" },
    },
    Results: results,
  };
}

describe("topThreeFromResults", () => {
  it("keeps only the first three entries", () => {
    const results = [
      makeResult("a", 1),
      makeResult("b", 2),
      makeResult("c", 3),
      makeResult("d", 4),
    ];
    const top = topThreeFromResults(results);
    expect(top).toHaveLength(3);
    expect(top.map((entry) => entry.driver.driverId)).toEqual(["a", "b", "c"]);
  });
});

describe("buildSeasonCircuits", () => {
  const schedule = [
    makeRace(1, "alpha", "2026-03-01"),
    makeRace(2, "beta", "2026-04-01"),
    makeRace(3, "gamma", "2026-05-01"),
  ];
  const results = [
    makeRace(1, "alpha", "2026-03-01", [
      makeResult("a", 1),
      makeResult("b", 2),
      makeResult("c", 3),
    ]),
  ];

  it("keeps both races when a season visits the same circuit twice", () => {
    const doubleHeader = [
      makeRace(1, "alpha", "2026-03-01"),
      makeRace(2, "alpha", "2026-03-08"),
      makeRace(3, "beta", "2026-04-01"),
    ];

    const circuits = buildSeasonCircuits(doubleHeader, []);

    expect(circuits).toHaveLength(3);
    expect(circuits.map((item) => item.round)).toEqual([1, 2, 3]);
  });

  it("carries the round so a card can link to its own race", () => {
    expect(buildSeasonCircuits(schedule, results).map((i) => i.round)).toEqual([
      1, 2, 3,
    ]);
  });

  it("lists circuits in calendar order", () => {
    const circuits = buildSeasonCircuits(schedule, results);
    expect(circuits.map((item) => item.circuitId)).toEqual([
      "alpha",
      "beta",
      "gamma",
    ]);
  });

  it("marks completed circuits with their top three", () => {
    const circuits = buildSeasonCircuits(schedule, results);
    const alpha = circuits.find((item) => item.circuitId === "alpha");
    const beta = circuits.find((item) => item.circuitId === "beta");

    expect(alpha?.completed).toBe(true);
    expect(alpha?.topThree).toHaveLength(3);
    expect(alpha?.topThree[0].driver.driverId).toBe("a");
    expect(beta?.completed).toBe(false);
    expect(beta?.topThree).toEqual([]);
  });

  it("gives a returning circuit one entry per visit", () => {
    const doubleSchedule = [...schedule, makeRace(4, "alpha", "2026-06-01")];
    const circuits = buildSeasonCircuits(doubleSchedule, results);
    const alpha = circuits.filter((item) => item.circuitId === "alpha");

    expect(alpha).toHaveLength(2);
    expect(alpha.map((item) => item.round)).toEqual([1, 4]);
  });
});

describe("pickCircuitRace", () => {
  const austrian = makeRace(1, "red_bull_ring", "2020-07-05");
  const styrian = makeRace(2, "red_bull_ring", "2020-07-12");

  it("picks the race of the requested round", () => {
    expect(pickCircuitRace([austrian, styrian], 2)).toBe(styrian);
  });

  it("falls back to the first race when no round is requested", () => {
    expect(pickCircuitRace([austrian, styrian], null)).toBe(austrian);
  });

  it("falls back to the first race when the round is not at this circuit", () => {
    expect(pickCircuitRace([austrian, styrian], 9)).toBe(austrian);
  });

  it("returns null when the circuit has no race that season", () => {
    expect(pickCircuitRace([], 2)).toBeNull();
  });
});
