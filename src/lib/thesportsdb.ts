const API_KEY = process.env.THESPORTSDB_API_KEY ?? "123";
const BASE = `https://www.thesportsdb.com/api/v1/json/${API_KEY}`;
const USER_AGENT =
  "f1-dashboard/1.0 (+https://github.com/BGabrielC/f1-dashboard)";
const REVALIDATE = 604800;
// Free tier: 30 requests per minute.
const MIN_REQUEST_INTERVAL_MS = 2100;
// Past this wait we skip TheSportsDB and let the caller fall back instead of
// stalling the page.
const MAX_QUEUE_WAIT_MS = 3000;
const COOLDOWN_MS = 60000;
const REQUEST_TIMEOUT_MS = 4000;

interface TheSportsDbPlayer {
  idPlayer?: string | null;
  strPlayer: string;
  strSport?: string | null;
  dateBorn?: string | null;
  strCutout?: string | null;
  strThumb?: string | null;
  strCreativeCommons?: string | null;
  strCreativeCommonsAttribution?: string | null;
}

export interface DriverPhoto {
  src: string;
  credit: string;
}

export interface DriverImageQuery {
  givenName: string;
  familyName: string;
  dateOfBirth: string;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function withSize(url: string): string {
  return `${url}/small`;
}

const memoryCache = new Map<string, { at: number; data: unknown }>();
const inflight = new Map<string, Promise<unknown>>();
let nextSlotAt = 0;
let blockedUntil = 0;

async function request<T>(path: string): Promise<T | null> {
  const now = Date.now();

  if (now < blockedUntil) {
    return null;
  }

  const slot = Math.max(now, nextSlotAt);

  if (slot - now > MAX_QUEUE_WAIT_MS) {
    return null;
  }

  nextSlotAt = slot + MIN_REQUEST_INTERVAL_MS;

  if (slot > now) {
    await sleep(slot - now);
  }

  try {
    const response = await fetch(`${BASE}${path}`, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      next: { revalidate: REVALIDATE },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.status === 429 || response.status >= 500) {
      blockedUntil = Date.now() + COOLDOWN_MS;
      return null;
    }

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as T;
    memoryCache.set(path, { at: Date.now(), data });

    return data;
  } catch {
    return null;
  }
}

// Image lookups are optional: any failure resolves to null, never throws.
function getJson<T>(path: string): Promise<T | null> {
  const cached = memoryCache.get(path);

  if (cached && Date.now() - cached.at < REVALIDATE * 1000) {
    return Promise.resolve(cached.data as T);
  }

  const pending = inflight.get(path) as Promise<T | null> | undefined;

  if (pending) {
    return pending;
  }

  const promise = request<T>(path).finally(() => {
    inflight.delete(path);
  });
  inflight.set(path, promise);

  return promise;
}

// TheSportsDB only clears for public use the artwork it marks as Creative
// Commons, and always with its attribution. Search results do not carry the
// licence, so the matched player is looked up by id.
async function licensedPhoto(id: string): Promise<DriverPhoto | null> {
  const data = await getJson<{ players: TheSportsDbPlayer[] | null }>(
    `/lookupplayer.php?id=${encodeURIComponent(id)}`,
  );
  const player = data?.players?.[0];
  const image = player?.strCutout || player?.strThumb;
  const credit = player?.strCreativeCommonsAttribution?.trim();

  if (!image || player?.strCreativeCommons !== "Yes" || !credit) {
    return null;
  }

  return { src: withSize(image), credit };
}

export async function getDriverPhoto(
  driver: DriverImageQuery,
): Promise<DriverPhoto | null> {
  const fullName = normalize(`${driver.givenName} ${driver.familyName}`);

  for (const query of [
    `${driver.givenName} ${driver.familyName}`,
    driver.familyName,
  ]) {
    const data = await getJson<{ player: TheSportsDbPlayer[] | null }>(
      `/searchplayers.php?p=${encodeURIComponent(normalize(query))}`,
    );

    if (!data) {
      return null;
    }

    const match = data.player?.find(
      (player) =>
        player.strSport === "Motorsport" &&
        (player.dateBorn
          ? player.dateBorn === driver.dateOfBirth
          : normalize(player.strPlayer) === fullName),
    );

    if (match) {
      return match.idPlayer ? licensedPhoto(match.idPlayer) : null;
    }
  }

  return null;
}
