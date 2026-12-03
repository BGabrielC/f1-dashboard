import { describe, expect, it } from "vitest";
import type { JolpicaLap, JolpicaResult } from "./jolpica";
import { buildLapPositions, lapDriverOrder, lapKey } from "./laps";

function lap(number: number, order: string[]): JolpicaLap {
  return {
    number: String(number),
    Timings: order.map((driverId, index) => ({
      driverId,
      position: String(index + 1),
      time: "1:30.000",
    })),
  };
}

function result(driverId: string, position: number): JolpicaResult {
  return {
    position: String(position),
    positionText: String(position),
    points: "0",
    Driver: {
      driverId,
      givenName: driverId,
      familyName: driverId,
      dateOfBirth: "2000-01-01",
      nationality: "Test",
    },
    Constructor: { constructorId: "team", name: "Team", nationality: "Test" },
    grid: "1",
    laps: "50",
    status: "Finished",
  };
}

describe("buildLapPositions", () => {
  it("gives one point per lap keyed by driver", () => {
    const series = buildLapPositions([lap(1, ["a", "b"]), lap(2, ["b", "a"])]);

    expect(series).toEqual([
      { lap: 1, [lapKey("a")]: 1, [lapKey("b")]: 2 },
      { lap: 2, [lapKey("b")]: 1, [lapKey("a")]: 2 },
    ]);
  });

  it("orders laps numerically rather than as text", () => {
    const series = buildLapPositions([
      lap(10, ["a"]),
      lap(2, ["a"]),
      lap(1, ["a"]),
    ]);

    expect(series.map((point) => point.lap)).toEqual([1, 2, 10]);
  });

  it("leaves a retired driver out of the laps they did not run", () => {
    const series = buildLapPositions([lap(1, ["a", "b"]), lap(2, ["a"])]);

    expect(series[1][lapKey("b")]).toBeUndefined();
  });

  it("returns nothing when there are no laps", () => {
    expect(buildLapPositions([])).toEqual([]);
  });
});

describe("lapDriverOrder", () => {
  const laps = [lap(1, ["a", "b", "c"])];

  it("follows the finishing order", () => {
    const results = [result("c", 1), result("a", 2), result("b", 3)];

    expect(lapDriverOrder(results, laps)).toEqual(["c", "a", "b"]);
  });

  it("drops a classified driver who has no lap data", () => {
    const results = [result("a", 1), result("z", 2)];

    expect(lapDriverOrder(results, [lap(1, ["a"])])).toEqual(["a"]);
  });

  it("appends drivers that ran but are missing from the results", () => {
    const results = [result("a", 1)];

    expect(lapDriverOrder(results, laps)).toEqual(["a", "b", "c"]);
  });
});
