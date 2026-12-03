import { describe, expect, it } from "vitest";
import {
  careerByTeam,
  careerTotals,
  championshipsWon,
  firstAndLastRace,
} from "./career";
import type { JolpicaRace, JolpicaResult } from "./jolpica";

function makeRace(
  season: string,
  round: string,
  result?: Partial<JolpicaResult> & { constructorId?: string },
): JolpicaRace {
  const { constructorId = "mclaren", ...rest } = result ?? {};

  return {
    season,
    round,
    raceName: `Race ${round}`,
    date: `${season}-0${round}-01`,
    Circuit: {
      circuitId: "test",
      circuitName: "Test",
      Location: { lat: "0", long: "0", locality: "T", country: "T" },
    },
    Results: result
      ? [
          {
            position: "1",
            positionText: "1",
            points: "25",
            grid: "1",
            laps: "50",
            status: "Finished",
            Driver: {
              driverId: "tester",
              givenName: "Test",
              familyName: "Driver",
              dateOfBirth: "2000-01-01",
              nationality: "Test",
            },
            Constructor: {
              constructorId,
              name: constructorId,
              nationality: "Test",
            },
            ...rest,
          } as JolpicaResult,
        ]
      : undefined,
  };
}

describe("careerTotals", () => {
  it("adds up a handful of races", () => {
    const totals = careerTotals([
      makeRace("2020", "1", { position: "1", grid: "1", points: "25" }),
      makeRace("2020", "2", {
        position: "3",
        grid: "4",
        points: "15",
        FastestLap: { rank: "1" },
      }),
      makeRace("2020", "3", {
        position: "18",
        positionText: "R",
        grid: "2",
        points: "0",
        status: "Engine",
      }),
    ]);

    expect(totals).toEqual({
      starts: 3,
      wins: 1,
      podiums: 2,
      poles: 1,
      points: 40,
      fastestLaps: 1,
      dnfs: 1,
      bestFinish: 1,
    });
  });

  it("derives poles from the grid, never from a pit lane start", () => {
    const totals = careerTotals([
      makeRace("2020", "1", { grid: "0", position: "5", points: "10" }),
      makeRace("2020", "2", { grid: "1", position: "5", points: "10" }),
    ]);

    expect(totals.poles).toBe(1);
  });

  it("handles a driver who never won anything", () => {
    const totals = careerTotals([
      makeRace("1995", "1", { position: "12", grid: "15", points: "0" }),
    ]);

    expect(totals.wins).toBe(0);
    expect(totals.podiums).toBe(0);
    expect(totals.poles).toBe(0);
    expect(totals.bestFinish).toBe(12);
  });

  it("skips races with no result and survives missing points", () => {
    const totals = careerTotals([
      makeRace("1950", "1"),
      makeRace("1950", "2", { points: "", position: "4", grid: "" }),
    ]);

    expect(totals.starts).toBe(1);
    expect(totals.points).toBe(0);
    expect(totals.poles).toBe(0);
  });

  it("returns empty totals for no races at all", () => {
    expect(careerTotals([])).toMatchObject({ starts: 0, bestFinish: null });
  });
});

describe("careerByTeam", () => {
  it("groups by team in the order the driver raced for them", () => {
    const teams = careerByTeam([
      makeRace("2007", "1", { constructorId: "mclaren", position: "2" }),
      makeRace("2008", "1", { constructorId: "mclaren", position: "1" }),
      makeRace("2013", "1", { constructorId: "mercedes", position: "1" }),
    ]);

    expect(teams).toEqual([
      {
        constructorId: "mclaren",
        name: "mclaren",
        seasons: [2007, 2008],
        starts: 2,
        wins: 1,
      },
      {
        constructorId: "mercedes",
        name: "mercedes",
        seasons: [2013],
        starts: 1,
        wins: 1,
      },
    ]);
  });

  it("copes with a single season", () => {
    const teams = careerByTeam([makeRace("2026", "1", { position: "15" })]);

    expect(teams).toHaveLength(1);
    expect(teams[0].seasons).toEqual([2026]);
    expect(teams[0].wins).toBe(0);
  });
});

describe("championshipsWon", () => {
  it("counts the seasons finished first", () => {
    const standings = [
      { season: "2007", position: "2" },
      { season: "2008", position: "1" },
      { season: "2014", position: "1" },
    ].map((entry) => ({
      season: entry.season,
      standing: {
        position: entry.position,
        positionText: entry.position,
        points: "0",
        wins: "0",
        Driver: {
          driverId: "tester",
          givenName: "Test",
          familyName: "Driver",
          dateOfBirth: "2000-01-01",
          nationality: "Test",
        },
        Constructors: [],
      },
    }));

    expect(championshipsWon(standings)).toEqual({
      count: 2,
      years: [2008, 2014],
    });
  });

  it("returns nothing for a driver who never won one", () => {
    expect(championshipsWon([])).toEqual({ count: 0, years: [] });
  });
});

describe("firstAndLastRace", () => {
  it("picks the earliest and the latest by date", () => {
    const { first, last } = firstAndLastRace([
      makeRace("2008", "2", { position: "1" }),
      makeRace("2007", "1", { position: "1" }),
    ]);

    expect(first?.season).toBe("2007");
    expect(last?.season).toBe("2008");
  });

  it("returns nulls when there is nothing to show", () => {
    expect(firstAndLastRace([])).toEqual({ first: null, last: null });
  });
});
