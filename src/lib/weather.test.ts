import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { JolpicaRace } from "./jolpica";

const CIRCUIT = {
  circuitId: "baku",
  circuitName: "Baku City Circuit",
  Location: {
    lat: "40.3725",
    long: "49.8533",
    locality: "Baku",
    country: "Azerbaijan",
  },
};

// Race weekend: practice and qualifying on the 25th, race on the 26th.
const RACE: JolpicaRace = {
  season: "2026",
  round: "15",
  raceName: "Azerbaijan Grand Prix",
  Circuit: CIRCUIT,
  date: "2026-09-26",
  time: "11:00:00Z",
  FirstPractice: { date: "2026-09-25", time: "09:30:00Z" },
  Qualifying: { date: "2026-09-25", time: "12:00:00Z" },
};

const NOW = new Date("2026-09-24T08:00:00Z");

function hourlyFixture() {
  const time: string[] = [];
  const temperature_2m: number[] = [];
  const precipitation_probability: number[] = [];
  const weather_code: number[] = [];
  const wind_speed_10m: number[] = [];

  for (const day of ["2026-09-25", "2026-09-26"]) {
    for (let hour = 0; hour < 24; hour++) {
      time.push(`${day}T${String(hour).padStart(2, "0")}:00`);
      temperature_2m.push(20 + hour / 10);
      precipitation_probability.push(hour);
      weather_code.push(hour === 11 ? 95 : 0);
      wind_speed_10m.push(12.4);
    }
  }

  return {
    time,
    temperature_2m,
    precipitation_probability,
    weather_code,
    wind_speed_10m,
  };
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

async function loadModule() {
  vi.resetModules();
  return import("./weather");
}

describe("weekendSessions", () => {
  it("lists every scheduled session in chronological order", async () => {
    const { weekendSessions } = await loadModule();

    expect(weekendSessions(RACE).map((session) => session.key)).toEqual([
      "firstPractice",
      "qualifying",
      "race",
    ]);
  });

  it("orders a sprint weekend by time rather than by session name", async () => {
    const { weekendSessions } = await loadModule();

    const sprintWeekend: JolpicaRace = {
      ...RACE,
      FirstPractice: { date: "2026-09-24", time: "09:30:00Z" },
      SprintQualifying: { date: "2026-09-24", time: "13:30:00Z" },
      Sprint: { date: "2026-09-25", time: "09:00:00Z" },
      Qualifying: { date: "2026-09-25", time: "13:00:00Z" },
    };

    expect(weekendSessions(sprintWeekend).map((s) => s.key)).toEqual([
      "firstPractice",
      "sprintQualifying",
      "sprint",
      "qualifying",
      "race",
    ]);
  });

  it("skips sessions with no start time, since there is no hour to forecast", async () => {
    const { weekendSessions } = await loadModule();

    const noTimes: JolpicaRace = {
      ...RACE,
      FirstPractice: { date: "2026-09-25" },
      Qualifying: undefined,
    };

    expect(noTimes.FirstPractice).toBeDefined();
    expect(weekendSessions(noTimes).map((s) => s.key)).toEqual(["race"]);
  });

  it("returns nothing when the race itself has no start time", async () => {
    const { weekendSessions } = await loadModule();

    expect(weekendSessions({ ...RACE, time: undefined })).toEqual([]);
  });
});

describe("conditionFromCode", () => {
  it.each([
    [0, "clear"],
    [1, "clear"],
    [2, "cloudy"],
    [3, "cloudy"],
    [45, "fog"],
    [51, "drizzle"],
    [61, "rain"],
    [82, "rain"],
    [71, "snow"],
    [95, "thunderstorm"],
  ])("maps WMO code %i to %s", async (code, expected) => {
    const { conditionFromCode } = await loadModule();

    expect(conditionFromCode(code)).toBe(expected);
  });

  it("falls back to cloudy for codes it does not know", async () => {
    const { conditionFromCode } = await loadModule();

    expect(conditionFromCode(999)).toBe("cloudy");
  });
});

describe("buildForecast", () => {
  it("reads the hour each session starts in and rounds the figures", async () => {
    const { buildForecast, weekendSessions } = await loadModule();

    const forecast = buildForecast(weekendSessions(RACE), hourlyFixture());

    expect(forecast).toEqual([
      {
        key: "firstPractice",
        at: "2026-09-25T09:30:00.000Z",
        temperature: 21,
        rainChance: 9,
        wind: 12,
        condition: "clear",
      },
      {
        key: "qualifying",
        at: "2026-09-25T12:00:00.000Z",
        temperature: 21,
        rainChance: 12,
        wind: 12,
        condition: "clear",
      },
      {
        key: "race",
        at: "2026-09-26T11:00:00.000Z",
        temperature: 21,
        rainChance: 11,
        wind: 12,
        condition: "thunderstorm",
      },
    ]);
  });

  it("drops sessions the forecast does not reach", async () => {
    const { buildForecast, weekendSessions } = await loadModule();

    const hourly = hourlyFixture();
    const cutoff = hourly.time.indexOf("2026-09-26T00:00");
    const truncated = {
      time: hourly.time.slice(0, cutoff),
      temperature_2m: hourly.temperature_2m.slice(0, cutoff),
      precipitation_probability: hourly.precipitation_probability.slice(
        0,
        cutoff,
      ),
      weather_code: hourly.weather_code.slice(0, cutoff),
      wind_speed_10m: hourly.wind_speed_10m.slice(0, cutoff),
    };

    expect(
      buildForecast(weekendSessions(RACE), truncated).map((s) => s.key),
    ).toEqual(["firstPractice", "qualifying"]);
  });
});

describe("getRaceWeather", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("asks Open-Meteo for the circuit coordinates over the weekend only", async () => {
    fetchMock.mockImplementation(async () =>
      jsonResponse({ hourly: hourlyFixture() }),
    );
    const { getRaceWeather } = await loadModule();

    const weather = await getRaceWeather(RACE, NOW);

    const url = new URL(String(fetchMock.mock.calls[0]?.[0]));

    expect(url.origin + url.pathname).toBe(
      "https://api.open-meteo.com/v1/forecast",
    );
    expect(url.searchParams.get("latitude")).toBe("40.3725");
    expect(url.searchParams.get("longitude")).toBe("49.8533");
    expect(url.searchParams.get("timezone")).toBe("UTC");
    expect(url.searchParams.get("start_date")).toBe("2026-09-25");
    expect(url.searchParams.get("end_date")).toBe("2026-09-26");
    expect(weather?.sessions.map((s) => s.key)).toEqual([
      "firstPractice",
      "qualifying",
      "race",
    ]);
  });

  it("returns null once the race is over, without asking for a forecast", async () => {
    const { getRaceWeather } = await loadModule();

    const after = new Date("2026-09-26T13:00:00Z");

    await expect(getRaceWeather(RACE, after)).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("still forecasts the remaining sessions once the weekend has started", async () => {
    fetchMock.mockImplementation(async () =>
      jsonResponse({ hourly: hourlyFixture() }),
    );
    const { getRaceWeather } = await loadModule();

    const duringQualifying = new Date("2026-09-25T12:30:00Z");
    const weather = await getRaceWeather(RACE, duringQualifying);

    expect(weather?.sessions.map((s) => s.key)).toEqual([
      "firstPractice",
      "qualifying",
      "race",
    ]);
  });

  it("does not ask for a forecast beyond the range Open-Meteo covers", async () => {
    const { getRaceWeather } = await loadModule();

    const longBefore = new Date("2026-08-01T00:00:00Z");

    await expect(getRaceWeather(RACE, longBefore)).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("resolves null when Open-Meteo rejects the request", async () => {
    fetchMock.mockImplementation(async () =>
      jsonResponse({ error: true, reason: "out of allowed range" }, 400),
    );
    const { getRaceWeather } = await loadModule();

    await expect(getRaceWeather(RACE, NOW)).resolves.toBeNull();
  });

  it("resolves null on network errors instead of throwing", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));
    const { getRaceWeather } = await loadModule();

    await expect(getRaceWeather(RACE, NOW)).resolves.toBeNull();
  });

  it("resolves null when no session falls inside the forecast", async () => {
    fetchMock.mockImplementation(async () =>
      jsonResponse({
        hourly: {
          time: [],
          temperature_2m: [],
          precipitation_probability: [],
          weather_code: [],
          wind_speed_10m: [],
        },
      }),
    );
    const { getRaceWeather } = await loadModule();

    await expect(getRaceWeather(RACE, NOW)).resolves.toBeNull();
  });
});
