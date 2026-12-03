import { describe, expect, it } from "vitest";
import {
  constructorInitials,
  driverCode,
  driverName,
  driverShortName,
  formatDuration,
  formatGap,
  formatPoints,
  formatSessionTime,
  resultTime,
  statusLabel,
} from "./format";
import { DICTIONARIES } from "./i18n/content";
import type { JolpicaDriver, JolpicaResult } from "./jolpica";

const driver: JolpicaDriver = {
  driverId: "max_verstappen",
  code: "VER",
  givenName: "Max",
  familyName: "Verstappen",
  dateOfBirth: "1997-09-30",
  nationality: "Dutch",
};

describe("driver helpers", () => {
  it("builds the full name", () => {
    expect(driverName(driver)).toBe("Max Verstappen");
  });

  it("builds the short name", () => {
    expect(driverShortName(driver)).toBe("M. Verstappen");
  });

  it("uses the code when available", () => {
    expect(driverCode(driver)).toBe("VER");
  });

  it("falls back to the family name", () => {
    expect(driverCode({ ...driver, code: undefined })).toBe("VER");
  });
});

describe("formatPoints", () => {
  it("formats numbers", () => {
    expect(formatPoints("292")).toBe("292");
    expect(formatPoints(1234)).toBe("1,234");
  });
});

describe("formatGap", () => {
  it("formats milliseconds as seconds", () => {
    expect(formatGap(3210)).toBe("+3.210s");
  });
});

describe("formatDuration", () => {
  it("formats pit stop duration", () => {
    expect(formatDuration("31.843")).toBe("31.843s");
  });
});

const baseResult: JolpicaResult = {
  position: "1",
  positionText: "1",
  points: "25",
  Driver: driver,
  Constructor: {
    constructorId: "red_bull",
    name: "Red Bull",
    nationality: "Austrian",
  },
  grid: "1",
  laps: "50",
  status: "Finished",
};

describe("resultTime", () => {
  it("returns the total time for the winner", () => {
    expect(
      resultTime({ ...baseResult, Time: { time: "1:33:15.607" } }),
    ).toEqual({
      kind: "time",
      value: "1:33:15.607",
    });
  });

  it("returns the gap for classified drivers", () => {
    expect(resultTime({ ...baseResult, Time: { time: "+2.974" } })).toEqual({
      kind: "gap",
      value: "+2.974",
    });
  });

  it("rebuilds the gap of lapped cars from the lap difference", () => {
    // Canada 2025: Jolpica sends status "Lapped" with a bogus "+1.473".
    const lapped = {
      ...baseResult,
      status: "Lapped",
      laps: "69",
      Time: { millis: "5514161", time: "+1.473" },
    };

    expect(resultTime(lapped, 70)).toEqual({ kind: "status", value: "+1 Lap" });
    expect(resultTime({ ...lapped, laps: "68" }, 70)).toEqual({
      kind: "status",
      value: "+2 Laps",
    });
    expect(resultTime(lapped)).toEqual({ kind: "status", value: "Lapped" });
  });

  it("falls back to the status when the time is empty", () => {
    expect(
      resultTime({ ...baseResult, status: "Retired", Time: { time: "" } }),
    ).toEqual({ kind: "status", value: "Retired" });
  });

  it("falls back to the status when the time is missing", () => {
    expect(resultTime({ ...baseResult, status: "Retired" })).toEqual({
      kind: "status",
      value: "Retired",
    });
  });
});

describe("statusLabel", () => {
  it("translates known statuses", () => {
    expect(statusLabel("Retired", DICTIONARIES.en)).toBe("Retired");
    expect(statusLabel("Engine", DICTIONARIES.en)).toBe("Engine");
  });

  it("handles lapped statuses", () => {
    expect(statusLabel("+1 Lap", DICTIONARIES.en)).toBe("+1 Lap");
    expect(statusLabel("+2 Laps", DICTIONARIES.en)).toBe("+2 Laps");
  });

  it("falls back to the raw status", () => {
    expect(statusLabel("Something odd", DICTIONARIES.en)).toBe("Something odd");
  });
});

describe("constructorInitials", () => {
  it("uses two initials for multi-word names", () => {
    expect(constructorInitials("Red Bull")).toBe("RB");
    expect(constructorInitials("Aston Martin")).toBe("AM");
  });

  it("uses two letters for single-word names", () => {
    expect(constructorInitials("Ferrari")).toBe("FE");
    expect(constructorInitials("McLaren")).toBe("MC");
  });

  it("ignores generic words", () => {
    expect(constructorInitials("Haas F1 Team")).toBe("HA");
    expect(constructorInitials("Alpine F1 Team")).toBe("AL");
    expect(constructorInitials("RB F1 Team")).toBe("RB");
  });
});

describe("formatSessionTime", () => {
  it("shows the weekday and the start time in the given zone", () => {
    expect(formatSessionTime("2026-09-26T11:00:00.000Z", "en", "UTC")).toBe(
      "Sat 11:00",
    );
  });

  it("converts the instant to the viewer's zone", () => {
    expect(
      formatSessionTime("2026-09-26T23:00:00.000Z", "en", "Asia/Tokyo"),
    ).toBe("Sun 08:00");
  });

  it("returns a dash for an unparseable instant", () => {
    expect(formatSessionTime("nonsense", "en", "UTC")).toBe("—");
  });
});
