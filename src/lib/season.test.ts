import { describe, expect, it } from "vitest";
import type { JolpicaRace } from "./jolpica";
import {
  completedRoundCount,
  getLastCompletedRace,
  getNextRace,
  getRaceStatus,
  isRaceCompleted,
  raceDateTime,
} from "./season";

function makeRace(round: number, date: string, time?: string): JolpicaRace {
  return {
    season: "2026",
    round: String(round),
    raceName: `Round ${round}`,
    date,
    time,
    Circuit: {
      circuitId: "test",
      circuitName: "Test Circuit",
      Location: { lat: "0", long: "0", locality: "Test", country: "Test" },
    },
  };
}

const now = new Date("2026-09-23T12:00:00Z");
const races = [
  makeRace(1, "2026-03-08", "04:00:00Z"),
  makeRace(2, "2026-03-15", "07:00:00Z"),
  makeRace(3, "2026-09-26", "11:00:00Z"),
  makeRace(4, "2026-10-04", "15:00:00Z"),
];

describe("raceDateTime", () => {
  it("combines date and time", () => {
    expect(
      raceDateTime(makeRace(1, "2026-03-08", "04:00:00Z")).toISOString(),
    ).toBe("2026-03-08T04:00:00.000Z");
  });

  it("falls back to midnight UTC", () => {
    expect(raceDateTime(makeRace(1, "2026-03-08")).toISOString()).toBe(
      "2026-03-08T00:00:00.000Z",
    );
  });
});

describe("isRaceCompleted", () => {
  it("detects completed races", () => {
    expect(isRaceCompleted(races[0], now)).toBe(true);
    expect(isRaceCompleted(races[2], now)).toBe(false);
  });
});

describe("getNextRace / getLastCompletedRace", () => {
  it("finds the next upcoming race", () => {
    expect(getNextRace(races, now)?.round).toBe("3");
  });

  it("finds the last completed race", () => {
    expect(getLastCompletedRace(races, now)?.round).toBe("2");
  });
});

describe("completedRoundCount", () => {
  it("counts completed races", () => {
    expect(completedRoundCount(races, now)).toBe(2);
  });
});

describe("getRaceStatus", () => {
  it("classifies races", () => {
    expect(getRaceStatus(races[0], 3, now)).toBe("completed");
    expect(getRaceStatus(races[2], 3, now)).toBe("next");
    expect(getRaceStatus(races[3], 3, now)).toBe("upcoming");
  });
});
