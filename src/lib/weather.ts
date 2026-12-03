import type { JolpicaRace, JolpicaSession } from "./jolpica";

const BASE = "https://api.open-meteo.com/v1/forecast";
const HOURLY =
  "temperature_2m,precipitation_probability,weather_code,wind_speed_10m";
const REVALIDATE = 3600;
const REQUEST_TIMEOUT_MS = 4000;
// Open-Meteo serves roughly two weeks ahead. Asking for a race beyond that is
// answered with a 400, so we skip the request instead.
const HORIZON_DAYS = 15;
const DAY_MS = 86400000;

export type SessionKey =
  | "firstPractice"
  | "secondPractice"
  | "thirdPractice"
  | "sprintQualifying"
  | "sprint"
  | "qualifying"
  | "race";

export type WeatherCondition =
  | "clear"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "snow"
  | "thunderstorm";

export interface WeekendSession {
  key: SessionKey;
  at: Date;
}

export interface SessionForecast {
  key: SessionKey;
  at: string;
  temperature: number;
  rainChance: number;
  wind: number;
  condition: WeatherCondition;
}

export interface RaceWeather {
  sessions: SessionForecast[];
}

export interface HourlyForecast {
  time: string[];
  temperature_2m: number[];
  precipitation_probability: number[];
  weather_code: number[];
  wind_speed_10m: number[];
}

export const SESSION_FIELDS: Array<[SessionKey, keyof JolpicaRace]> = [
  ["firstPractice", "FirstPractice"],
  ["secondPractice", "SecondPractice"],
  ["thirdPractice", "ThirdPractice"],
  ["sprintQualifying", "SprintQualifying"],
  ["sprint", "Sprint"],
  ["qualifying", "Qualifying"],
];

const CONDITIONS: Array<[number[], WeatherCondition]> = [
  [[0, 1], "clear"],
  [[2, 3], "cloudy"],
  [[45, 48], "fog"],
  [[51, 53, 55, 56, 57], "drizzle"],
  [[61, 63, 65, 66, 67, 80, 81, 82], "rain"],
  [[71, 73, 75, 77, 85, 86], "snow"],
  [[95, 96, 99], "thunderstorm"],
];

// Weather codes we do not recognise should still render something neutral.
export function conditionFromCode(code: number): WeatherCondition {
  for (const [codes, condition] of CONDITIONS) {
    if (codes.includes(code)) {
      return condition;
    }
  }

  return "cloudy";
}

function sessionDate(session: JolpicaSession | undefined): Date | null {
  if (!session?.time) {
    return null;
  }

  const date = new Date(`${session.date}T${session.time}`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function weekendSessions(race: JolpicaRace): WeekendSession[] {
  const raceStart = sessionDate({ date: race.date, time: race.time });

  if (!raceStart) {
    return [];
  }

  const sessions: WeekendSession[] = [{ key: "race", at: raceStart }];

  for (const [key, field] of SESSION_FIELDS) {
    const at = sessionDate(race[field] as JolpicaSession | undefined);

    if (at) {
      sessions.push({ key, at });
    }
  }

  return sessions.sort((a, b) => a.at.getTime() - b.at.getTime());
}

// Open-Meteo labels each hour "YYYY-MM-DDTHH:00" in the requested timezone.
function hourKey(at: Date): string {
  return `${at.toISOString().slice(0, 13)}:00`;
}

function dayKey(at: Date): string {
  return at.toISOString().slice(0, 10);
}

export function buildForecast(
  sessions: WeekendSession[],
  hourly: HourlyForecast,
): SessionForecast[] {
  const forecast: SessionForecast[] = [];

  for (const session of sessions) {
    const index = hourly.time.indexOf(hourKey(session.at));

    if (index === -1) {
      continue;
    }

    forecast.push({
      key: session.key,
      at: session.at.toISOString(),
      temperature: Math.round(hourly.temperature_2m[index]),
      rainChance: Math.round(hourly.precipitation_probability[index]),
      wind: Math.round(hourly.wind_speed_10m[index]),
      condition: conditionFromCode(hourly.weather_code[index]),
    });
  }

  return forecast;
}

// The forecast is optional: any failure resolves to null so the caller simply
// renders nothing.
export async function getRaceWeather(
  race: JolpicaRace,
  now: Date = new Date(),
): Promise<RaceWeather | null> {
  const sessions = weekendSessions(race);
  const last = sessions.at(-1);

  if (!last || last.at.getTime() < now.getTime()) {
    return null;
  }

  if (last.at.getTime() - now.getTime() > HORIZON_DAYS * DAY_MS) {
    return null;
  }

  const params = new URLSearchParams({
    latitude: race.Circuit.Location.lat,
    longitude: race.Circuit.Location.long,
    hourly: HOURLY,
    timezone: "UTC",
    start_date: dayKey(sessions[0].at),
    end_date: dayKey(last.at),
  });

  try {
    const response = await fetch(`${BASE}?${params}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: REVALIDATE },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as { hourly?: HourlyForecast };

    if (!data.hourly) {
      return null;
    }

    const forecast = buildForecast(sessions, data.hourly);

    return forecast.length > 0 ? { sessions: forecast } : null;
  } catch {
    return null;
  }
}
