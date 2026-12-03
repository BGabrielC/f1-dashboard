import { describe, expect, it } from "vitest";
import {
  bestSectors,
  buildPace,
  buildPositionChart,
  buildRaceInsights,
  buildStrategy,
  countNeutralizations,
  fastestStops,
  findRaceSession,
  type OpenF1Lap,
  type OpenF1Session,
  overtakeSummary,
  raceControlTimeline,
  radioWithLaps,
  weatherSummary,
} from "./raceInsights";

function lap(
  driver: number,
  number: number,
  start: string,
  duration: number | null,
  extra: Partial<OpenF1Lap> = {},
): OpenF1Lap {
  return {
    driver_number: driver,
    lap_number: number,
    date_start: start,
    lap_duration: duration,
    duration_sector_1: 20,
    duration_sector_2: 25,
    duration_sector_3: 30,
    is_pit_out_lap: false,
    st_speed: 300,
    ...extra,
  };
}

describe("findRaceSession", () => {
  const sessions: OpenF1Session[] = [
    {
      session_key: 9962,
      session_name: "Race",
      session_type: "Race",
      date_start: "2025-06-01T13:00:00+00:00",
      year: 2025,
    },
    {
      session_key: 9963,
      session_name: "Race",
      session_type: "Race",
      date_start: "2025-06-15T18:00:00+00:00",
      year: 2025,
    },
    {
      session_key: 9959,
      session_name: "Qualifying",
      session_type: "Qualifying",
      date_start: "2025-06-14T20:00:00+00:00",
      year: 2025,
    },
  ];

  it("matches the race that starts on the same day", () => {
    expect(findRaceSession(sessions, "2025-06-15")?.session_key).toBe(9963);
  });

  it("accepts a race a day apart (time zones) but not further", () => {
    expect(findRaceSession(sessions, "2025-06-16")?.session_key).toBe(9963);
    expect(findRaceSession(sessions, "2025-07-06")).toBeNull();
  });
});

describe("buildStrategy", () => {
  it("merges stints split by pit lane passes on the same tyres", () => {
    // Russell, Canada 2025: under the safety car OpenF1 splits the last set
    // of hards into three stints.
    const strategy = buildStrategy([
      {
        driver_number: 63,
        stint_number: 1,
        lap_start: 1,
        lap_end: 12,
        compound: "MEDIUM",
        tyre_age_at_start: 3,
      },
      {
        driver_number: 63,
        stint_number: 2,
        lap_start: 13,
        lap_end: 41,
        compound: "HARD",
        tyre_age_at_start: 1,
      },
      {
        driver_number: 63,
        stint_number: 3,
        lap_start: 42,
        lap_end: 66,
        compound: "HARD",
        tyre_age_at_start: 0,
      },
      {
        driver_number: 63,
        stint_number: 4,
        lap_start: 67,
        lap_end: 67,
        compound: "HARD",
        tyre_age_at_start: 25,
      },
      {
        driver_number: 63,
        stint_number: 5,
        lap_start: 68,
        lap_end: 68,
        compound: "HARD",
        tyre_age_at_start: 26,
      },
      {
        driver_number: 63,
        stint_number: 6,
        lap_start: 69,
        lap_end: 70,
        compound: "HARD",
        tyre_age_at_start: 27,
      },
    ]);

    expect(strategy).toEqual([
      {
        number: 63,
        stints: [
          { compound: "MEDIUM", lapStart: 1, lapEnd: 12, tyreAge: 3 },
          { compound: "HARD", lapStart: 13, lapEnd: 41, tyreAge: 1 },
          { compound: "HARD", lapStart: 42, lapEnd: 70, tyreAge: 0 },
        ],
      },
    ]);
  });
});

describe("buildPositionChart", () => {
  it("takes the last position before the leader starts the next lap", () => {
    const laps = [
      lap(1, 1, "2025-01-01T10:00:00Z", 90),
      lap(2, 1, "2025-01-01T10:00:01Z", 90),
      lap(1, 2, "2025-01-01T10:01:30Z", 90),
      lap(2, 2, "2025-01-01T10:01:32Z", 90),
    ];
    const chart = buildPositionChart(
      [
        { driver_number: 1, position: 2, date: "2025-01-01T09:55:00Z" },
        { driver_number: 2, position: 1, date: "2025-01-01T09:55:00Z" },
        { driver_number: 1, position: 1, date: "2025-01-01T10:00:40Z" },
        { driver_number: 2, position: 2, date: "2025-01-01T10:00:40Z" },
      ],
      laps,
    );

    expect(chart).toEqual([
      { lap: 0, d1: 2, d2: 1 },
      { lap: 1, d1: 1, d2: 2 },
      { lap: 2, d1: 1, d2: 2 },
    ]);
  });
});

describe("buildPace", () => {
  it("drops lap 1, pit laps and slow outliers", () => {
    const laps = [
      lap(1, 1, "2025-01-01T10:00:00Z", 95),
      lap(1, 2, "2025-01-01T10:01:35Z", 80),
      lap(1, 3, "2025-01-01T10:02:55Z", 81),
      lap(1, 4, "2025-01-01T10:04:16Z", 100),
      lap(1, 5, "2025-01-01T10:05:56Z", 99, { is_pit_out_lap: true }),
      lap(1, 6, "2025-01-01T10:07:35Z", 80.5),
      lap(1, 7, "2025-01-01T10:08:55Z", 110),
    ];

    expect(
      buildPace(
        laps,
        [{ driver_number: 1, lap_number: 4, pit_duration: 22 }],
        [1],
      ),
    ).toEqual([
      { lap: 2, d1: 80 },
      { lap: 3, d1: 81 },
      { lap: 6, d1: 80.5 },
    ]);
  });
});

describe("bestSectors", () => {
  it("ignores sector 1 of the standing start and finds the fastest", () => {
    const { drivers, best } = bestSectors([
      lap(1, 1, null as unknown as string, 90, { duration_sector_1: 18 }),
      lap(1, 2, null as unknown as string, 80, { duration_sector_1: 21 }),
      lap(2, 2, null as unknown as string, 80, {
        duration_sector_1: 22,
        duration_sector_2: 24,
      }),
    ]);

    expect(drivers.find((d) => d.number === 1)).toEqual({
      number: 1,
      s1: 21,
      s2: 25,
      s3: 30,
      ideal: 76,
    });
    expect(best).toEqual({ s1: 21, s2: 24, s3: 30 });
  });
});

describe("raceControlTimeline", () => {
  const timeline = raceControlTimeline([
    {
      date: "2025-01-01T10:00:00Z",
      lap_number: 1,
      category: "Flag",
      flag: "BLUE",
      message: "WAVED BLUE FLAG FOR CAR 30",
    },
    {
      date: "2025-01-01T10:10:00Z",
      lap_number: 47,
      category: "Other",
      flag: null,
      message:
        "FIA STEWARDS: INCIDENT INVOLVING CARS 18 AND 10 UNDER INVESTIGATION",
    },
    {
      date: "2025-01-01T10:12:00Z",
      lap_number: 49,
      category: "Other",
      flag: null,
      message: "FIA STEWARDS: 10 SECOND TIME PENALTY FOR CAR 18 (STR)",
    },
    {
      date: "2025-01-01T10:20:00Z",
      lap_number: 59,
      category: "Other",
      flag: null,
      message:
        "FIA STEWARDS: PENALTY SERVED - 10 SECOND TIME PENALTY FOR CAR 18 (STR)",
    },
    {
      date: "2025-01-01T10:30:00Z",
      lap_number: 67,
      category: "SafetyCar",
      flag: null,
      message: "SAFETY CAR DEPLOYED",
    },
    {
      date: "2025-01-01T10:05:00Z",
      lap_number: 20,
      category: "SafetyCar",
      flag: null,
      message: "VIRTUAL SAFETY CAR DEPLOYED",
    },
    {
      date: "2025-01-01T10:40:00Z",
      lap_number: 30,
      category: "Flag",
      flag: "RED",
      message: "RED FLAG",
    },
    {
      date: "2025-01-01T10:50:00Z",
      lap_number: 70,
      category: "Flag",
      flag: "CHEQUERED",
      message: "CHEQUERED FLAG",
    },
  ]);

  it("keeps only relevant messages, in order", () => {
    expect(timeline.map((entry) => [entry.lap, entry.kind])).toEqual([
      [20, "virtualSafetyCar"],
      [47, "investigation"],
      [49, "penalty"],
      [67, "safetyCar"],
      [30, "redFlag"],
    ]);
  });

  it("counts neutralizations", () => {
    expect(countNeutralizations(timeline)).toEqual({
      safetyCars: 1,
      virtualSafetyCars: 1,
      redFlags: 1,
    });
  });
});

describe("summaries", () => {
  it("summarizes the weather", () => {
    expect(
      weatherSummary([
        {
          air_temperature: 23,
          track_temperature: 47.1,
          humidity: 28,
          rainfall: 0,
          wind_speed: 1.3,
        },
        {
          air_temperature: 24.5,
          track_temperature: 49.3,
          humidity: 25,
          rainfall: 0,
          wind_speed: 1.1,
        },
      ]),
    ).toEqual({
      airMin: 23,
      airMax: 24.5,
      trackMin: 47.1,
      trackMax: 49.3,
      humidity: 27,
      windMax: 1.3,
      rain: false,
    });
    expect(weatherSummary([])).toBeNull();
  });

  it("ignores a single rain reading", () => {
    const dry = {
      air_temperature: 20,
      track_temperature: 30,
      humidity: 50,
      rainfall: 0,
      wind_speed: 1,
    };
    const wet = { ...dry, rainfall: 1 };

    expect(weatherSummary([dry, wet, dry])?.rain).toBe(false);
    expect(weatherSummary([wet, wet, wet])?.rain).toBe(true);
  });

  it("counts overtakes and their leader", () => {
    expect(
      overtakeSummary([
        { overtaking_driver_number: 27, overtaken_driver_number: 1, date: "" },
        { overtaking_driver_number: 27, overtaken_driver_number: 2, date: "" },
        { overtaking_driver_number: 14, overtaken_driver_number: 3, date: "" },
      ]),
    ).toEqual({ total: 3, leader: { number: 27, count: 2 } });
  });

  it("only ranks stops with a stationary time", () => {
    expect(
      fastestStops([
        {
          driver_number: 63,
          lap_number: 13,
          stop_duration: 2.5,
          pit_duration: 23.2,
        },
        {
          driver_number: 63,
          lap_number: 67,
          stop_duration: null,
          pit_duration: 18.2,
        },
        {
          driver_number: 1,
          lap_number: 12,
          stop_duration: 2.0,
          pit_duration: 23.6,
        },
      ]),
    ).toEqual([
      { number: 1, lap: 12, duration: 2 },
      { number: 63, lap: 13, duration: 2.5 },
    ]);
  });

  it("assigns team radio to the lap in progress", () => {
    const laps = [
      lap(5, 1, "2025-01-01T10:00:00Z", 90),
      lap(5, 2, "2025-01-01T10:01:30Z", 90),
    ];

    expect(
      radioWithLaps(
        [
          {
            driver_number: 5,
            date: "2025-01-01T09:30:00Z",
            recording_url: "a.mp3",
          },
          {
            driver_number: 5,
            date: "2025-01-01T10:01:40Z",
            recording_url: "b.mp3",
          },
        ],
        laps,
      ),
    ).toEqual([
      { number: 5, lap: null, url: "a.mp3" },
      { number: 5, lap: 2, url: "b.mp3" },
    ]);
  });
});

describe("buildRaceInsights", () => {
  it("returns null without lap data", () => {
    expect(
      buildRaceInsights({
        drivers: [],
        laps: [],
        stints: [],
        pit: [],
        raceControl: [],
        weather: [],
        teamRadio: [],
        overtakes: [],
        positions: [],
      }),
    ).toBeNull();
  });
});
