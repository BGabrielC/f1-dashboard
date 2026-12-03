import { describe, expect, it } from "vitest";
import { buildIcs, icsFilename } from "./calendar";
import type { JolpicaRace } from "./jolpica";

function makeRace(overrides: Partial<JolpicaRace> = {}): JolpicaRace {
  return {
    season: "2026",
    round: "3",
    raceName: "Australian Grand Prix",
    Circuit: {
      circuitId: "albert_park",
      circuitName: "Albert Park Grand Prix Circuit",
      Location: {
        lat: "-37.8497",
        long: "144.968",
        locality: "Melbourne",
        country: "Australia",
      },
    },
    date: "2026-03-08",
    time: "05:00:00Z",
    FirstPractice: { date: "2026-03-06", time: "01:30:00Z" },
    SecondPractice: { date: "2026-03-06", time: "05:00:00Z" },
    ThirdPractice: { date: "2026-03-07", time: "01:30:00Z" },
    Qualifying: { date: "2026-03-07", time: "05:00:00Z" },
    ...overrides,
  };
}

describe("buildIcs", () => {
  it("opens and closes a calendar", () => {
    const ics = buildIcs(makeRace()) ?? "";

    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("VERSION:2.0");
  });

  it("writes one event per session of the weekend", () => {
    const ics = buildIcs(makeRace()) ?? "";

    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(5);
    expect(ics.match(/END:VEVENT/g)).toHaveLength(5);
    expect(ics).toContain("UID:2026-3-race@f1-dashboard");
    expect(ics).toContain("UID:2026-3-firstPractice@f1-dashboard");
  });

  it("uses CRLF line endings only", () => {
    const ics = buildIcs(makeRace()) ?? "";

    expect(ics.replace(/\r\n/g, "")).not.toContain("\n");
  });

  it("gives the race two hours and the rest one", () => {
    const ics = buildIcs(makeRace()) ?? "";

    expect(ics).toContain("DTSTART:20260308T050000Z\r\nDTEND:20260308T070000Z");
    expect(ics).toContain("DTSTART:20260307T050000Z\r\nDTEND:20260307T060000Z");
  });

  it("escapes commas and semicolons in text values", () => {
    const race = makeRace();
    race.Circuit.circuitName = "Pit, Lane; Circuit";

    expect(buildIcs(race)).toContain(
      "LOCATION:Pit\\, Lane\\; Circuit\\, Melbourne\\, Australia",
    );
  });

  it("falls back to an all-day event when the session has no time", () => {
    const ics =
      buildIcs(
        makeRace({
          time: undefined,
          FirstPractice: undefined,
          SecondPractice: undefined,
          ThirdPractice: undefined,
          Qualifying: undefined,
        }),
      ) ?? "";

    expect(ics).toContain("DTSTART;VALUE=DATE:20260308");
    expect(ics).toContain("DTEND;VALUE=DATE:20260309");
  });

  it("folds lines longer than 75 octets", () => {
    const race = makeRace();
    race.raceName = "A".repeat(120);
    const ics = buildIcs(race) ?? "";

    for (const line of ics.split("\r\n")) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
  });

  it("returns null when the race has no dated session", () => {
    expect(
      buildIcs(
        makeRace({
          date: "",
          time: undefined,
          FirstPractice: undefined,
          SecondPractice: undefined,
          ThirdPractice: undefined,
          Qualifying: undefined,
        }),
      ),
    ).toBeNull();
  });
});

describe("icsFilename", () => {
  it("slugifies the race name", () => {
    expect(icsFilename(makeRace())).toBe("2026-australian-grand-prix.ics");
  });
});
