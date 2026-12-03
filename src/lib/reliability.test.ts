import { describe, expect, it } from "vitest";
import { DICTIONARIES } from "./i18n/content";
import type { JolpicaResult } from "./jolpica";
import { classifyStatus, dnfReasons, reliabilitySummary } from "./reliability";

function makeResult(status: string): JolpicaResult {
  return {
    position: "1",
    positionText: "1",
    points: "0",
    grid: "1",
    laps: "50",
    status,
    Driver: {
      driverId: "test",
      givenName: "Test",
      familyName: "Driver",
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

describe("classifyStatus", () => {
  it("counts finishes, including lapped cars", () => {
    expect(classifyStatus("Finished")).toBe("finished");
    expect(classifyStatus("Lapped")).toBe("finished");
    expect(classifyStatus("+1 Lap")).toBe("finished");
    expect(classifyStatus("+3 Laps")).toBe("finished");
  });

  it("separates mechanical failures from incidents", () => {
    for (const status of ["Engine", "Gearbox", "Hydraulics", "Brakes"]) {
      expect(classifyStatus(status)).toBe("mechanical");
    }

    for (const status of ["Accident", "Collision", "Collision damage"]) {
      expect(classifyStatus(status)).toBe("collision");
    }
  });

  it("ignores the casing Jolpica happens to use", () => {
    expect(classifyStatus("Power Unit")).toBe("mechanical");
    expect(classifyStatus("Power unit")).toBe("mechanical");
  });

  it("keeps disqualifications apart", () => {
    expect(classifyStatus("Disqualified")).toBe("disqualified");
    expect(classifyStatus("Excluded")).toBe("disqualified");
  });

  it("covers the odd names of the early decades", () => {
    for (const status of ["Magneto", "Supercharger", "Power loss", "Fire"]) {
      expect(classifyStatus(status)).toBe("mechanical");
    }

    expect(classifyStatus("Fatal accident")).toBe("collision");
    expect(classifyStatus("Withdrew")).toBe("other");
  });

  it("falls back to other for anything unknown", () => {
    expect(classifyStatus("Sudden urge for a sandwich")).toBe("other");
    expect(classifyStatus("Did not start")).toBe("other");
  });

  it("classifies every status the dictionary knows about", () => {
    for (const status of Object.keys(DICTIONARIES.en.race.statuses)) {
      expect(classifyStatus(status)).toMatch(
        /^(finished|mechanical|collision|disqualified|other)$/,
      );
    }
  });
});

describe("reliabilitySummary", () => {
  it("adds up the buckets and the finish rate", () => {
    const summary = reliabilitySummary(
      [
        "Finished",
        "+1 Lap",
        "Engine",
        "Collision",
        "Disqualified",
        "Did not start",
      ].map(makeResult),
    );

    expect(summary).toEqual({
      starts: 6,
      finished: 2,
      mechanical: 1,
      collision: 1,
      other: 2,
      finishRate: 2 / 6,
    });
  });

  it("reaches 100% when nobody retires", () => {
    const summary = reliabilitySummary(
      ["Finished", "Finished", "+2 Laps"].map(makeResult),
    );

    expect(summary.finishRate).toBe(1);
    expect(dnfReasons(["Finished", "+2 Laps"].map(makeResult))).toEqual([]);
  });

  it("survives an empty season", () => {
    expect(reliabilitySummary([]).finishRate).toBe(0);
  });
});

describe("dnfReasons", () => {
  it("ranks the reasons by how often they happen", () => {
    const reasons = dnfReasons(
      ["Engine", "Engine", "Finished", "Collision", "Gearbox"].map(makeResult),
    );

    expect(reasons).toEqual([
      { status: "Engine", count: 2 },
      { status: "Collision", count: 1 },
      { status: "Gearbox", count: 1 },
    ]);
  });
});
