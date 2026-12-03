import { describe, expect, it } from "vitest";
import type { JolpicaQualifyingResult } from "./jolpica";
import {
  bestQualiTime,
  eliminatedIn,
  gapToPole,
  hasSegments,
  parseLapTime,
  qualiDuel,
} from "./qualifying";

function makeResult(
  driverId: string,
  constructorId: string,
  times: { Q1?: string; Q2?: string; Q3?: string },
  position = "1",
): JolpicaQualifyingResult {
  return {
    position,
    Driver: {
      driverId,
      givenName: driverId,
      familyName: "Test",
      dateOfBirth: "2000-01-01",
      nationality: "Test",
    },
    Constructor: { constructorId, name: constructorId, nationality: "Test" },
    ...times,
  };
}

describe("parseLapTime", () => {
  it("reads minutes and seconds", () => {
    expect(parseLapTime("1:23.456")).toBe(83456);
    expect(parseLapTime("2:00.000")).toBe(120000);
  });

  it("reads a time with no minute part", () => {
    expect(parseLapTime("58.123")).toBe(58123);
  });

  it("returns null for nothing and for garbage", () => {
    expect(parseLapTime(undefined)).toBeNull();
    expect(parseLapTime("")).toBeNull();
    expect(parseLapTime("   ")).toBeNull();
    expect(parseLapTime("no time")).toBeNull();
    expect(parseLapTime("1:2:3.4")).toBeNull();
  });
});

describe("bestQualiTime", () => {
  it("takes the last segment the driver ran", () => {
    expect(
      bestQualiTime(
        makeResult("a", "team", {
          Q1: "1:24.000",
          Q2: "1:23.500",
          Q3: "1:23.900",
        }),
      ),
    ).toBe(83900);

    expect(
      bestQualiTime(
        makeResult("b", "team", { Q1: "1:24.000", Q2: "1:23.500" }),
      ),
    ).toBe(83500);
  });

  it("returns null when the driver never set a time", () => {
    expect(bestQualiTime(makeResult("a", "team", {}))).toBeNull();
    expect(bestQualiTime(makeResult("b", "team", { Q1: "" }))).toBeNull();
  });
});

describe("eliminatedIn", () => {
  it("names the last segment with a time", () => {
    expect(eliminatedIn(makeResult("a", "t", { Q1: "1:24.0" }))).toBe("Q1");
    expect(
      eliminatedIn(makeResult("b", "t", { Q1: "1:24.0", Q2: "1:23.5" })),
    ).toBe("Q2");
    expect(
      eliminatedIn(
        makeResult("c", "t", { Q1: "1:24.0", Q2: "1:23.5", Q3: "1:23.0" }),
      ),
    ).toBe("Q3");
  });
});

describe("hasSegments", () => {
  it("tells a modern session from a single lap shootout", () => {
    expect(
      hasSegments([
        makeResult("a", "t", { Q1: "1:24.0" }),
        makeResult("b", "t", { Q1: "1:25.0" }),
      ]),
    ).toBe(false);

    expect(
      hasSegments([
        makeResult("a", "t", { Q1: "1:24.0", Q2: "1:23.0" }),
        makeResult("b", "t", { Q1: "1:25.0" }),
      ]),
    ).toBe(true);
  });
});

describe("gapToPole", () => {
  it("measures everyone against the quickest time", () => {
    const gaps = gapToPole([
      makeResult("pole", "a", { Q3: "1:23.000" }),
      makeResult("second", "b", { Q3: "1:23.123" }),
      makeResult("nothing", "c", {}),
    ]);

    expect(gaps).toEqual([
      { driverId: "pole", best: 83000, gap: 0 },
      { driverId: "second", best: 83123, gap: 123 },
    ]);
  });

  it("copes with nobody setting a time", () => {
    expect(gapToPole([makeResult("a", "t", {})])).toEqual([]);
  });
});

describe("qualiDuel", () => {
  it("pairs teammates and names the quicker one", () => {
    const duels = qualiDuel([
      makeResult("fast", "red", { Q3: "1:23.000" }),
      makeResult("slow", "red", { Q3: "1:23.400" }),
      makeResult("alone", "blue", { Q1: "1:25.000" }),
    ]);

    expect(duels).toHaveLength(1);
    expect(duels[0].constructorId).toBe("red");
    expect(duels[0].faster.Driver.driverId).toBe("fast");
    expect(duels[0].slower.Driver.driverId).toBe("slow");
    expect(duels[0].gap).toBe(400);
  });

  it("handles an exact tie without picking a loser twice", () => {
    const duels = qualiDuel([
      makeResult("one", "red", { Q3: "1:23.000" }),
      makeResult("two", "red", { Q3: "1:23.000" }),
    ]);

    expect(duels[0].gap).toBe(0);
    expect(duels[0].faster.Driver.driverId).not.toBe(
      duels[0].slower.Driver.driverId,
    );
  });

  it("skips a driver with no time at all", () => {
    expect(
      qualiDuel([
        makeResult("timed", "red", { Q1: "1:24.000" }),
        makeResult("untimed", "red", {}),
      ]),
    ).toEqual([]);
  });
});
