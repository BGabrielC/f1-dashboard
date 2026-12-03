import { unstable_cache } from "next/cache";
import {
  buildRaceInsights,
  findRaceSession,
  type OpenF1Driver,
  type OpenF1Lap,
  type OpenF1Overtake,
  type OpenF1Pit,
  type OpenF1Position,
  type OpenF1RaceControl,
  type OpenF1Session,
  type OpenF1Stint,
  type OpenF1TeamRadio,
  type OpenF1Weather,
  type RaceInsightsData,
} from "./raceInsights";

// OpenF1 (https://openf1.org) is an optional source: it only has data from
// 2023 and its free tier allows 3 requests per second and 30 per minute.
// Nothing in this module throws to the page: if anything fails, there is no
// analysis.
const BASE = "https://api.openf1.org/v1";
const USER_AGENT =
  "f1-dashboard/1.0 (+https://github.com/BGabrielC/f1-dashboard)";
export const OPENF1_FIRST_SEASON = 2023;
// Below the published limit (3/s, 30/min): in practice OpenF1 already
// returns 429 on the fourth request within the same second.
const PER_SECOND = 2;
const PER_MINUTE = 25;
const RETRY_AFTER_429_MS = 1500;
// The section is streamed, so it can wait for a slot for a while; beyond
// this it is skipped instead of delaying the page.
const MAX_QUEUE_WAIT_MS = 20000;
const COOLDOWN_MS = 60000;
const REQUEST_TIMEOUT_MS = 15000;
const DAY = 86_400;

class OpenF1Error extends Error {}

const sent: number[] = [];
let blockedUntil = 0;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Reserves the first slot that respects both limits (sliding window).
function reserveSlot(now: number): number | null {
  if (now < blockedUntil) {
    return null;
  }

  while (sent.length > 0 && sent[0] <= now - 60_000) {
    sent.shift();
  }

  let slot = now;

  for (;;) {
    const lastMinute = sent.filter((at) => at > slot - 60_000);
    const lastSecond = lastMinute.filter((at) => at > slot - 1_000);

    if (lastMinute.length >= PER_MINUTE) {
      slot = lastMinute[lastMinute.length - PER_MINUTE] + 60_000;
    } else if (lastSecond.length >= PER_SECOND) {
      slot = lastSecond[lastSecond.length - PER_SECOND] + 1_000;
    } else {
      break;
    }
  }

  if (slot - now > MAX_QUEUE_WAIT_MS) {
    return null;
  }

  sent.push(slot);
  sent.sort((a, b) => a - b);

  return slot;
}

// A 404 means "no data" and returns an empty list; any other failure throws
// so the result is not cached.
async function request<T>(path: string, attempt = 0): Promise<T[]> {
  const now = Date.now();
  const slot = reserveSlot(now);

  if (slot === null) {
    throw new OpenF1Error(`OpenF1 queue full: ${path}`);
  }

  if (slot > now) {
    await sleep(slot - now);
  }

  const response = await fetch(`${BASE}${path}`, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    // Raw responses stay out of the Data Cache (laps weigh ~600 KB); the
    // computed summary is cached instead.
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (response.status === 404) {
    return [];
  }

  if (response.status === 429) {
    if (attempt === 0) {
      await sleep(RETRY_AFTER_429_MS);
      return request<T>(path, attempt + 1);
    }

    blockedUntil = Date.now() + COOLDOWN_MS;
  }

  if (!response.ok) {
    throw new OpenF1Error(`OpenF1 ${response.status}: ${path}`);
  }

  const data = (await response.json()) as unknown;

  return Array.isArray(data) ? (data as T[]) : [];
}

async function loadRaceInsights(
  season: number,
  date: string,
): Promise<RaceInsightsData | null> {
  const sessions = await request<OpenF1Session>(
    `/sessions?year=${season}&session_name=Race`,
  );
  const session = findRaceSession(sessions, date);

  if (!session) {
    return null;
  }

  const query = `session_key=${session.session_key}`;
  const [
    drivers,
    laps,
    stints,
    pit,
    raceControl,
    weather,
    teamRadio,
    overtakes,
    positions,
  ] = await Promise.all([
    request<OpenF1Driver>(`/drivers?${query}`),
    request<OpenF1Lap>(`/laps?${query}`),
    request<OpenF1Stint>(`/stints?${query}`),
    request<OpenF1Pit>(`/pit?${query}`),
    request<OpenF1RaceControl>(`/race_control?${query}`),
    request<OpenF1Weather>(`/weather?${query}`),
    request<OpenF1TeamRadio>(`/team_radio?${query}`),
    request<OpenF1Overtake>(`/overtakes?${query}`),
    request<OpenF1Position>(`/position?${query}`),
  ]);

  return buildRaceInsights({
    drivers,
    laps,
    stints,
    pit,
    raceControl,
    weather,
    teamRadio,
    overtakes,
    positions,
  });
}

// Analysis of a finished race, or null if OpenF1 has no data or does not
// respond. Races older than a week no longer change and are cached for 30
// days; recent ones for an hour.
export async function getRaceInsights(
  season: number,
  date: string,
): Promise<RaceInsightsData | null> {
  const raceDay = new Date(`${date}T00:00:00Z`).getTime();

  if (
    season < OPENF1_FIRST_SEASON ||
    Number.isNaN(raceDay) ||
    raceDay > Date.now()
  ) {
    return null;
  }

  const recent = Date.now() - raceDay < 7 * DAY * 1000;

  try {
    return await unstable_cache(
      () => loadRaceInsights(season, date),
      ["openf1-race-insights", String(season), date],
      { revalidate: recent ? 3600 : 30 * DAY },
    )();
  } catch (error) {
    console.warn(
      `OpenF1 unavailable for ${season} ${date}:`,
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}
