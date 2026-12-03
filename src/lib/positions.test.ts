import { describe, expect, it } from "vitest";
import type { JolpicaResult } from "./jolpica";
import { placesGained, raceMovers, startedFromPitLane } from "./positions";

function makeResult(
  driverId: string,
  grid: string,
  positionText: string,
): JolpicaResult {
  return {
    position: positionText,
    positionText,
    points: "0",
    grid,
    laps: "50",
    status: positionText === "R" ? "Engine" : "Finished",
    Driver: {
      driverId,
      givenName: driverId,
      familyName: "Test",
      dateOfBirth: "2000-01-01",
      nationality: "Test",
    },
    Constructor: {
      constructorId: "team",
      name: "Team",
      nationality: "Test",
    },
  };
}

describe("placesGained", () => {
  it("counts the difference between grid and finish", () => {
    expect(placesGained(makeResult("a", "18", "4"))).toBe(14);
    expect(placesGained(makeResult("b", "2", "9"))).toBe(-7);
    expect(placesGained(makeResult("c", "5", "5"))).toBe(0);
  });

  it("ignores a start from the pit lane", () => {
    expect(placesGained(makeResult("a", "0", "6"))).toBeNull();
  });

  it("ignores anyone who did not finish", () => {
    expect(placesGained(makeResult("a", "1", "R"))).toBeNull();
    expect(placesGained(makeResult("b", "3", "W"))).toBeNull();
  });

  it("survives a result without a grid", () => {
    expect(placesGained(makeResult("a", "", "4"))).toBeNull();
    expect(placesGained(makeResult("b", "N/A", "4"))).toBeNull();
  });
});

describe("raceMovers", () => {
  it("ranks the biggest climbers first", () => {
    const movers = raceMovers([
      makeResult("slider", "3", "11"),
      makeResult("climber", "20", "5"),
      makeResult("steady", "7", "7"),
    ]);

    expect(movers.map((mover) => mover.driver.driverId)).toEqual([
      "climber",
      "steady",
      "slider",
    ]);
    expect(movers[0]).toMatchObject({ grid: 20, finish: 5, gained: 15 });
  });

  it("breaks ties by the better finish", () => {
    const movers = raceMovers([
      makeResult("ninth", "14", "9"),
      makeResult("third", "8", "3"),
    ]);

    expect(movers.map((mover) => mover.driver.driverId)).toEqual([
      "third",
      "ninth",
    ]);
  });

  it("drops retirements and pit lane starts", () => {
    const movers = raceMovers([
      makeResult("out", "1", "R"),
      makeResult("pits", "0", "8"),
      makeResult("racer", "6", "2"),
    ]);

    expect(movers).toHaveLength(1);
    expect(movers[0].driver.driverId).toBe("racer");
  });
});

describe("startedFromPitLane", () => {
  it("keeps the drivers the ranking leaves out", () => {
    const results = [
      makeResult("pits", "0", "8"),
      makeResult("racer", "6", "2"),
    ];

    expect(startedFromPitLane(results).map((r) => r.Driver.driverId)).toEqual([
      "pits",
    ]);
  });
});
