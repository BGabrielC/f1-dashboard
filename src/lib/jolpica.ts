import { RATE_LIMIT_DIGEST } from "./errors";

const BASE = "https://api.jolpi.ca/ergast/f1";
const REVALIDATE = 1800;
const LONG_REVALIDATE = 86400;
const PAST_SEASON_REVALIDATE = 604800;
const PAGE_SIZE = 100;
const USER_AGENT =
  "f1-dashboard/1.0 (+https://github.com/BGabrielC/f1-dashboard)";
const REQUEST_HEADERS = {
  "User-Agent": USER_AGENT,
  Accept: "application/json",
};

export interface JolpicaDriver {
  driverId: string;
  code?: string;
  permanentNumber?: string;
  url?: string;
  givenName: string;
  familyName: string;
  dateOfBirth: string;
  nationality: string;
}

export interface JolpicaConstructor {
  constructorId: string;
  url?: string;
  name: string;
  nationality: string;
}

export interface JolpicaCircuit {
  circuitId: string;
  url?: string;
  circuitName: string;
  Location: {
    lat: string;
    long: string;
    locality: string;
    country: string;
  };
}

export interface JolpicaResult {
  number?: string;
  position: string;
  positionText: string;
  points: string;
  Driver: JolpicaDriver;
  Constructor: JolpicaConstructor;
  grid: string;
  laps: string;
  status: string;
  Time?: { millis?: string; time: string };
  FastestLap?: {
    rank?: string;
    lap?: string;
    Time?: { time: string };
    AverageSpeed?: { units: string; speed: string };
  };
}

export interface JolpicaQualifyingResult {
  number?: string;
  position: string;
  Driver: JolpicaDriver;
  Constructor: JolpicaConstructor;
  Q1?: string;
  Q2?: string;
  Q3?: string;
}

export interface JolpicaPitStop {
  driverId: string;
  lap: string;
  stop: string;
  time: string;
  duration: string;
}

// Support sessions of a race weekend. The schedule endpoint returns them for
// modern seasons; older ones only carry the race date.
export interface JolpicaSession {
  date: string;
  time?: string;
}

export interface JolpicaTiming {
  driverId: string;
  position: string;
  time: string;
}

export interface JolpicaLap {
  number: string;
  Timings: JolpicaTiming[];
}

export interface JolpicaRace {
  season: string;
  round: string;
  url?: string;
  raceName: string;
  Circuit: JolpicaCircuit;
  date: string;
  time?: string;
  FirstPractice?: JolpicaSession;
  SecondPractice?: JolpicaSession;
  ThirdPractice?: JolpicaSession;
  SprintQualifying?: JolpicaSession;
  Sprint?: JolpicaSession;
  Qualifying?: JolpicaSession;
  Results?: JolpicaResult[];
  SprintResults?: JolpicaResult[];
  QualifyingResults?: JolpicaQualifyingResult[];
  PitStops?: JolpicaPitStop[];
  Laps?: JolpicaLap[];
}

export interface JolpicaDriverStanding {
  position: string;
  positionText: string;
  points: string;
  wins: string;
  Driver: JolpicaDriver;
  Constructors: JolpicaConstructor[];
}

export interface JolpicaConstructorStanding {
  position: string;
  positionText: string;
  points: string;
  wins: string;
  Constructor: JolpicaConstructor;
}

interface RaceTableResponse {
  MRData: {
    limit: string;
    offset: string;
    total: string;
    RaceTable: { season: string; Races: JolpicaRace[] };
  };
}

interface DriverTableResponse {
  MRData: {
    total: string;
    DriverTable: { season?: string; Drivers: JolpicaDriver[] };
  };
}

interface ConstructorTableResponse {
  MRData: {
    total: string;
    ConstructorTable: { season?: string; Constructors: JolpicaConstructor[] };
  };
}

interface CircuitTableResponse {
  MRData: {
    total: string;
    CircuitTable: { season?: string; Circuits: JolpicaCircuit[] };
  };
}

interface DriverStandingsResponse {
  MRData: {
    StandingsTable: {
      season: string;
      round?: string;
      StandingsLists: Array<{
        season: string;
        round: string;
        DriverStandings: JolpicaDriverStanding[];
      }>;
    };
  };
}

interface ConstructorStandingsResponse {
  MRData: {
    StandingsTable: {
      season: string;
      round?: string;
      StandingsLists: Array<{
        season: string;
        round: string;
        ConstructorStandings: JolpicaConstructorStanding[];
      }>;
    };
  };
}

interface SeasonTableResponse {
  MRData: {
    total: string;
    SeasonTable: { Seasons: Array<{ season: string }> };
  };
}

const MAX_ATTEMPTS_429 = 1;
const MAX_ATTEMPTS_5XX = 2;
const MIN_REQUEST_INTERVAL_MS = 300;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let queueTail: Promise<unknown> = Promise.resolve();
let lastRequestAt = 0;

function scheduleRequest<T>(task: () => Promise<T>): Promise<T> {
  const run = queueTail.then(async () => {
    const wait = Math.max(
      0,
      lastRequestAt + MIN_REQUEST_INTERVAL_MS - Date.now(),
    );

    if (wait > 0) {
      await sleep(wait);
    }

    lastRequestAt = Date.now();
    return task();
  });

  queueTail = run.then(
    () => undefined,
    () => undefined,
  );

  return run;
}

const memoryCache = new Map<string, { at: number; data: unknown }>();

function readCache<T>(path: string, revalidate: number): T | null {
  const entry = memoryCache.get(path);

  if (!entry || Date.now() - entry.at > revalidate * 1000) {
    return null;
  }

  return entry.data as T;
}

function readStale<T>(path: string): T | null {
  const entry = memoryCache.get(path);
  return entry ? (entry.data as T) : null;
}

class NotFoundError extends Error {}

class RateLimitError extends Error {
  digest = RATE_LIMIT_DIGEST;
}

// Finished seasons no longer change, so they can be cached much longer than
// the running one and save requests against Jolpica's rate limit.
function seasonRevalidate(season: number): number {
  return season < new Date().getUTCFullYear()
    ? PAST_SEASON_REVALIDATE
    : REVALIDATE;
}

async function requestJson<T>(
  path: string,
  revalidate: number,
  attempt = 0,
): Promise<T> {
  let response: Response;

  try {
    response = await scheduleRequest(() =>
      fetch(`${BASE}${path}`, {
        headers: REQUEST_HEADERS,
        next: { revalidate },
      }),
    );
  } catch (error) {
    const stale = readStale<T>(path);

    if (stale !== null) {
      return stale;
    }

    throw error;
  }

  if (response.status === 404) {
    throw new NotFoundError(path);
  }

  if (response.status === 429) {
    if (attempt < MAX_ATTEMPTS_429) {
      const retryAfter = Number(response.headers.get("retry-after"));
      const delay =
        Number.isFinite(retryAfter) && retryAfter > 0
          ? Math.min(retryAfter * 1000, 2000)
          : 600;
      await sleep(delay);
      return requestJson<T>(path, revalidate, attempt + 1);
    }

    const stale = readStale<T>(path);

    if (stale !== null) {
      return stale;
    }

    throw new RateLimitError(`Jolpica rate limited: ${path}`);
  }

  if (response.status >= 500) {
    if (attempt < MAX_ATTEMPTS_5XX) {
      await sleep(400 * 2 ** attempt);
      return requestJson<T>(path, revalidate, attempt + 1);
    }

    const stale = readStale<T>(path);

    if (stale !== null) {
      return stale;
    }

    throw new Error(`Jolpica request failed (${response.status}): ${path}`);
  }

  if (!response.ok) {
    throw new Error(`Jolpica request failed (${response.status}): ${path}`);
  }

  const data = (await response.json()) as T;
  memoryCache.set(path, { at: Date.now(), data });

  return data;
}

const inflight = new Map<string, Promise<unknown>>();

function getJson<T>(path: string, revalidate = REVALIDATE): Promise<T> {
  const cached = readCache<T>(path, revalidate);

  if (cached !== null) {
    return Promise.resolve(cached);
  }

  const pending = inflight.get(path) as Promise<T> | undefined;

  if (pending) {
    return pending;
  }

  const request = requestJson<T>(path, revalidate).finally(() => {
    inflight.delete(path);
  });
  inflight.set(path, request);

  return request;
}

// Only a 404 means "no data". Any other failure must propagate so the page
// render fails and Next keeps serving the last good cached version instead of
// caching an empty page.
async function getJsonOrNull<T>(
  path: string,
  revalidate = REVALIDATE,
): Promise<T | null> {
  try {
    return await getJson<T>(path, revalidate);
  } catch (error) {
    if (error instanceof NotFoundError) {
      return null;
    }

    throw error;
  }
}

// Cached responses are shared between calls, so merging must never mutate them.
function cloneRace(race: JolpicaRace): JolpicaRace {
  const copy = { ...race };

  if (race.Results) {
    copy.Results = [...race.Results];
  }

  if (race.SprintResults) {
    copy.SprintResults = [...race.SprintResults];
  }

  return copy;
}

function mergeRace(target: JolpicaRace, incoming: JolpicaRace) {
  if (incoming.Results?.length) {
    target.Results = [...(target.Results ?? []), ...incoming.Results];
  }
  if (incoming.SprintResults?.length) {
    target.SprintResults = [
      ...(target.SprintResults ?? []),
      ...incoming.SprintResults,
    ];
  }
}

async function fetchAllRaces(
  path: string,
  revalidate: number,
): Promise<JolpicaRace[]> {
  // Keyed by season as well as round: a career spans many seasons and round 1
  // comes round again every year.
  const byRound = new Map<string, JolpicaRace>();
  let offset = 0;
  let total = Number.POSITIVE_INFINITY;

  while (offset < total) {
    const data = await getJsonOrNull<RaceTableResponse>(
      `${path}?limit=${PAGE_SIZE}&offset=${offset}`,
      revalidate,
    );

    if (!data) {
      break;
    }

    total = Number(data.MRData.total);

    for (const race of data.MRData.RaceTable.Races) {
      const key = `${race.season}-${race.round}`;
      const existing = byRound.get(key);

      if (existing) {
        mergeRace(existing, race);
      } else {
        byRound.set(key, cloneRace(race));
      }
    }

    if (data.MRData.RaceTable.Races.length === 0) {
      break;
    }

    offset += PAGE_SIZE;
  }

  return [...byRound.values()].sort(
    (a, b) =>
      Number(a.season) - Number(b.season) || Number(a.round) - Number(b.round),
  );
}

export async function getSeasons(): Promise<number[]> {
  const data = await getJsonOrNull<SeasonTableResponse>(
    "/seasons.json?limit=100",
    86400,
  );
  return (data?.MRData.SeasonTable.Seasons ?? [])
    .map((item) => Number(item.season))
    .sort((a, b) => b - a);
}

export async function getCurrentSeason(): Promise<number> {
  const seasons = await getSeasons();
  return seasons[0] ?? new Date().getUTCFullYear();
}

export async function getDriverSeasons(driverId: string): Promise<number[]> {
  const data = await getJsonOrNull<SeasonTableResponse>(
    `/drivers/${driverId}/seasons.json?limit=100`,
  );
  return (data?.MRData.SeasonTable.Seasons ?? [])
    .map((item) => Number(item.season))
    .sort((a, b) => b - a);
}

export async function getConstructorSeasons(
  constructorId: string,
): Promise<number[]> {
  const data = await getJsonOrNull<SeasonTableResponse>(
    `/constructors/${constructorId}/seasons.json?limit=100`,
  );
  return (data?.MRData.SeasonTable.Seasons ?? [])
    .map((item) => Number(item.season))
    .sort((a, b) => b - a);
}

export async function getSchedule(season: number): Promise<JolpicaRace[]> {
  const data = await getJsonOrNull<RaceTableResponse>(
    `/${season}.json?limit=100`,
    seasonRevalidate(season),
  );
  return data?.MRData.RaceTable.Races ?? [];
}

export async function getRaceResults(
  season: number,
  round: number,
): Promise<JolpicaRace | null> {
  const data = await getJsonOrNull<RaceTableResponse>(
    `/${season}/${round}/results.json`,
    seasonRevalidate(season),
  );
  return data?.MRData.RaceTable.Races[0] ?? null;
}

export async function getQualifying(
  season: number,
  round: number,
): Promise<JolpicaRace | null> {
  const data = await getJsonOrNull<RaceTableResponse>(
    `/${season}/${round}/qualifying.json`,
    seasonRevalidate(season),
  );
  return data?.MRData.RaceTable.Races[0] ?? null;
}

export async function getPitStops(
  season: number,
  round: number,
): Promise<JolpicaPitStop[]> {
  const data = await getJsonOrNull<RaceTableResponse>(
    `/${season}/${round}/pitstops.json?limit=100`,
    seasonRevalidate(season),
  );
  return data?.MRData.RaceTable.Races[0]?.PitStops ?? [];
}

// Ergast, and so Jolpica, only has lap timing from 1996.
export const JOLPICA_FIRST_LAP_SEASON = 1996;

export async function getLaps(
  season: number,
  round: number,
): Promise<JolpicaLap[]> {
  if (season < JOLPICA_FIRST_LAP_SEASON) {
    return [];
  }

  const laps: JolpicaLap[] = [];
  const byNumber = new Map<string, JolpicaLap>();
  let offset = 0;
  let total = Number.POSITIVE_INFINITY;
  let collected = 0;

  try {
    while (offset < total) {
      const data = await getJsonOrNull<RaceTableResponse>(
        `/${season}/${round}/laps.json?limit=${PAGE_SIZE}&offset=${offset}`,
        seasonRevalidate(season),
      );

      if (!data) {
        return [];
      }

      total = Number(data.MRData.total);
      const page = data.MRData.RaceTable.Races[0]?.Laps ?? [];

      if (page.length === 0) {
        break;
      }

      // A lap's timings can straddle a page boundary, so join them by number.
      for (const lap of page) {
        const existing = byNumber.get(lap.number);

        if (existing) {
          existing.Timings = [...existing.Timings, ...lap.Timings];
        } else {
          const copy = { ...lap, Timings: [...lap.Timings] };
          byNumber.set(lap.number, copy);
          laps.push(copy);
        }

        collected += lap.Timings.length;
      }

      offset += PAGE_SIZE;
    }
  } catch {
    // Lap charts are a supplement to the page. Unlike the primary fetchers,
    // a failure here must never take the whole race down with it.
    return [];
  }

  // Half a race would draw a chart that silently stops mid-way, which is worse
  // than showing nothing.
  return collected < total ? [] : laps;
}

export async function getDriverStandings(
  season: number,
  round?: number,
): Promise<{ round: number; standings: JolpicaDriverStanding[] }> {
  const path = round
    ? `/${season}/${round}/driverstandings.json`
    : `/${season}/driverstandings.json`;
  const data = await getJsonOrNull<DriverStandingsResponse>(
    path,
    seasonRevalidate(season),
  );
  const list = data?.MRData.StandingsTable.StandingsLists[0];

  return {
    round: Number(list?.round ?? round ?? 0),
    standings: list?.DriverStandings ?? [],
  };
}

export async function getConstructorStandings(
  season: number,
  round?: number,
): Promise<{ round: number; standings: JolpicaConstructorStanding[] }> {
  const path = round
    ? `/${season}/${round}/constructorstandings.json`
    : `/${season}/constructorstandings.json`;
  const data = await getJsonOrNull<ConstructorStandingsResponse>(
    path,
    seasonRevalidate(season),
  );
  const list = data?.MRData.StandingsTable.StandingsLists[0];

  return {
    round: Number(list?.round ?? round ?? 0),
    standings: list?.ConstructorStandings ?? [],
  };
}

export async function getSeasonResults(season: number): Promise<JolpicaRace[]> {
  return fetchAllRaces(`/${season}/results.json`, seasonRevalidate(season));
}

export async function getSeasonPodiums(season: number): Promise<JolpicaRace[]> {
  const positions = await Promise.all(
    [1, 2, 3].map((position) =>
      fetchAllRaces(
        `/${season}/results/${position}.json`,
        seasonRevalidate(season),
      ),
    ),
  );
  const byRound = new Map<string, JolpicaRace>();

  for (const race of positions.flat()) {
    const existing = byRound.get(race.round);

    if (existing) {
      mergeRace(existing, race);
    } else {
      byRound.set(race.round, cloneRace(race));
    }
  }

  return [...byRound.values()]
    .map((race) => ({
      ...race,
      Results: race.Results?.toSorted(
        (a, b) => Number(a.position) - Number(b.position),
      ),
    }))
    .sort((a, b) => Number(a.round) - Number(b.round));
}

export async function getSeasonSprint(season: number): Promise<JolpicaRace[]> {
  return fetchAllRaces(`/${season}/sprint.json`, seasonRevalidate(season));
}

export async function getDrivers(season: number): Promise<JolpicaDriver[]> {
  const data = await getJsonOrNull<DriverTableResponse>(
    `/${season}/drivers.json?limit=100`,
    seasonRevalidate(season),
  );
  return data?.MRData.DriverTable.Drivers ?? [];
}

export async function getConstructors(
  season: number,
): Promise<JolpicaConstructor[]> {
  const data = await getJsonOrNull<ConstructorTableResponse>(
    `/${season}/constructors.json?limit=100`,
    seasonRevalidate(season),
  );
  return data?.MRData.ConstructorTable.Constructors ?? [];
}

export async function getDriver(
  driverId: string,
): Promise<JolpicaDriver | null> {
  const data = await getJsonOrNull<DriverTableResponse>(
    `/drivers/${driverId}.json`,
    LONG_REVALIDATE,
  );
  return data?.MRData.DriverTable.Drivers[0] ?? null;
}

export async function getDriverSeasonResults(
  season: number,
  driverId: string,
): Promise<JolpicaRace[]> {
  const data = await getJsonOrNull<RaceTableResponse>(
    `/${season}/drivers/${driverId}/results.json?limit=100`,
    seasonRevalidate(season),
  );
  return data?.MRData.RaceTable.Races ?? [];
}

export async function getDriverSprintResults(
  season: number,
  driverId: string,
): Promise<JolpicaRace[]> {
  const data = await getJsonOrNull<RaceTableResponse>(
    `/${season}/drivers/${driverId}/sprint.json?limit=100`,
    seasonRevalidate(season),
  );
  return data?.MRData.RaceTable.Races ?? [];
}

// Every race of a driver's career, several pages of them. Like the lap
// fetcher, this one never throws: the career section is a supplement and must
// not take the driver page down with it.
export async function getDriverCareerResults(
  driverId: string,
): Promise<JolpicaRace[]> {
  try {
    return await fetchAllRaces(
      `/drivers/${driverId}/results.json`,
      PAST_SEASON_REVALIDATE,
    );
  } catch {
    return [];
  }
}

// Jolpica refuses a career-wide standings query (it demands a season), so the
// title count is built one season at a time. This one does throw on a failed
// request: a silently undercounted championship tally is worse than none.
export async function getDriverSeasonStanding(
  season: number,
  driverId: string,
): Promise<JolpicaDriverStanding | null> {
  const data = await getJsonOrNull<DriverStandingsResponse>(
    `/${season}/drivers/${driverId}/driverstandings.json`,
    PAST_SEASON_REVALIDATE,
  );

  return (
    data?.MRData.StandingsTable.StandingsLists[0]?.DriverStandings[0] ?? null
  );
}

export async function getConstructor(
  constructorId: string,
): Promise<JolpicaConstructor | null> {
  const data = await getJsonOrNull<ConstructorTableResponse>(
    `/constructors/${constructorId}.json`,
    LONG_REVALIDATE,
  );
  return data?.MRData.ConstructorTable.Constructors[0] ?? null;
}

export async function getConstructorDrivers(
  season: number,
  constructorId: string,
): Promise<JolpicaDriver[]> {
  const data = await getJsonOrNull<DriverTableResponse>(
    `/${season}/constructors/${constructorId}/drivers.json?limit=100`,
    seasonRevalidate(season),
  );
  return data?.MRData.DriverTable.Drivers ?? [];
}

export async function getConstructorSeasonResults(
  season: number,
  constructorId: string,
): Promise<JolpicaRace[]> {
  const data = await getJsonOrNull<RaceTableResponse>(
    `/${season}/constructors/${constructorId}/results.json?limit=100`,
    seasonRevalidate(season),
  );
  return data?.MRData.RaceTable.Races ?? [];
}

export async function getCircuit(
  circuitId: string,
): Promise<JolpicaCircuit | null> {
  const data = await getJsonOrNull<CircuitTableResponse>(
    `/circuits/${circuitId}.json`,
    LONG_REVALIDATE,
  );
  return data?.MRData.CircuitTable.Circuits[0] ?? null;
}

export async function getCircuitSeasons(circuitId: string): Promise<number[]> {
  const data = await getJsonOrNull<SeasonTableResponse>(
    `/circuits/${circuitId}/seasons.json?limit=100`,
  );
  return (data?.MRData.SeasonTable.Seasons ?? [])
    .map((item) => Number(item.season))
    .sort((a, b) => b - a);
}

export async function getCircuitSeasonResults(
  season: number,
  circuitId: string,
): Promise<JolpicaRace[]> {
  const data = await getJsonOrNull<RaceTableResponse>(
    `/${season}/circuits/${circuitId}/results.json?limit=100`,
    seasonRevalidate(season),
  );
  return data?.MRData.RaceTable.Races ?? [];
}

interface Page<T> {
  total: number;
  items: T[];
}

async function fetchAllItems<T>(
  fetchPage: (offset: number) => Promise<Page<T>>,
): Promise<T[]> {
  const items: T[] = [];
  let offset = 0;
  let total = Number.POSITIVE_INFINITY;

  while (offset < total) {
    const page = await fetchPage(offset);

    total = page.total;
    items.push(...page.items);

    if (page.items.length === 0) {
      break;
    }

    offset += PAGE_SIZE;
  }

  return items;
}

export async function getAllDrivers(): Promise<JolpicaDriver[]> {
  return fetchAllItems(async (offset) => {
    const data = await getJsonOrNull<DriverTableResponse>(
      `/drivers.json?limit=${PAGE_SIZE}&offset=${offset}`,
      LONG_REVALIDATE,
    );

    return {
      total: Number(data?.MRData.total ?? 0),
      items: data?.MRData.DriverTable.Drivers ?? [],
    };
  });
}

export async function getAllConstructors(): Promise<JolpicaConstructor[]> {
  return fetchAllItems(async (offset) => {
    const data = await getJsonOrNull<ConstructorTableResponse>(
      `/constructors.json?limit=${PAGE_SIZE}&offset=${offset}`,
      LONG_REVALIDATE,
    );

    return {
      total: Number(data?.MRData.total ?? 0),
      items: data?.MRData.ConstructorTable.Constructors ?? [],
    };
  });
}

export async function getAllCircuits(): Promise<JolpicaCircuit[]> {
  return fetchAllItems(async (offset) => {
    const data = await getJsonOrNull<CircuitTableResponse>(
      `/circuits.json?limit=${PAGE_SIZE}&offset=${offset}`,
      LONG_REVALIDATE,
    );

    return {
      total: Number(data?.MRData.total ?? 0),
      items: data?.MRData.CircuitTable.Circuits ?? [],
    };
  });
}
