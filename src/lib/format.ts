import type { Dictionary } from "./i18n/types";
import { LOCALE_TAGS, type Locale } from "./i18n/types";
import type { JolpicaDriver, JolpicaResult } from "./jolpica";

export function driverName(driver: JolpicaDriver): string {
  return `${driver.givenName} ${driver.familyName}`;
}

export function driverShortName(driver: JolpicaDriver): string {
  return `${driver.givenName.charAt(0)}. ${driver.familyName}`;
}

export function driverCode(driver: JolpicaDriver): string {
  return driver.code ?? driver.familyName.slice(0, 3).toUpperCase();
}

export function driverSlug(driver: JolpicaDriver): string {
  return driver.driverId;
}

const GENERIC_TEAM_WORDS = new Set(["f1", "team", "formula", "one", "in"]);

export function constructorInitials(name: string): string {
  const words = name
    .split(/\s+/)
    .filter((word) => word && !GENERIC_TEAM_WORDS.has(word.toLowerCase()));

  if (words.length === 0) {
    return name.slice(0, 2).toUpperCase();
  }

  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }

  return `${words[0].charAt(0)}${words[1].charAt(0)}`.toUpperCase();
}

export function formatDate(
  date: string | null | undefined,
  locale: Locale,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
): string {
  if (!date) {
    return "—";
  }

  const parsed = new Date(`${date}T00:00:00Z`);

  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    ...options,
    timeZone: "UTC",
  }).format(parsed);
}

export function formatDateTime(
  date: string,
  time: string | undefined,
  locale: Locale,
): string {
  const value = time
    ? new Date(`${date}T${time}`)
    : new Date(`${date}T00:00:00Z`);

  if (Number.isNaN(value.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    dateStyle: "medium",
    timeStyle: time ? "short" : undefined,
    timeZone: time ? undefined : "UTC",
  }).format(value);
}

// Compact label for a weekend session: weekday plus start time, in the
// viewer's own zone unless one is given.
export function formatSessionTime(
  iso: string,
  locale: Locale,
  timeZone?: string,
): string {
  const value = new Date(iso);

  if (Number.isNaN(value.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(value);
}

export function formatPoints(points: string | number): string {
  return Number(points).toLocaleString("en-US");
}

export function formatGap(millis: number): string {
  const seconds = millis / 1000;
  return `+${seconds.toFixed(3)}s`;
}

export function formatDuration(duration: string): string {
  const seconds = Number(duration);
  return Number.isFinite(seconds) ? `${seconds.toFixed(3)}s` : duration;
}

export function formatSpeed(speed: string, units: string): string {
  return `${speed} ${units}`;
}

export function formatNumber(value: number, locale: Locale): string {
  return value.toLocaleString(LOCALE_TAGS[locale]);
}

export type ResultTimeKind = "time" | "gap" | "status";

export interface ResultTime {
  kind: ResultTimeKind;
  value: string;
}

// `leaderLaps` is the winner's lap count. Since 2025 Jolpica reports lapped
// cars as status "Lapped" plus a misleading "+x.xxx" time, so for those the
// gap is rebuilt as "+N Laps" from the lap difference.
export function resultTime(
  result: JolpicaResult,
  leaderLaps?: number,
): ResultTime {
  const raw = result.Time?.time?.trim();

  if (result.status === "Lapped") {
    const behind = leaderLaps ? leaderLaps - Number(result.laps) : Number.NaN;

    return {
      kind: "status",
      value:
        behind > 0 ? `+${behind} ${behind === 1 ? "Lap" : "Laps"}` : "Lapped",
    };
  }

  if (!raw) {
    return { kind: "status", value: result.status };
  }

  if (raw.startsWith("+")) {
    return { kind: "gap", value: raw };
  }

  return { kind: "time", value: raw };
}

export function statusLabel(status: string, dict: Dictionary): string {
  const exact = dict.race.statuses[status];

  if (exact) {
    return exact;
  }

  const lapped = status.match(/^\+(\d+) Laps?$/i);

  if (lapped) {
    const laps = Number(lapped[1]);
    const word = laps === 1 ? dict.race.lap : dict.race.laps;
    return `+${laps} ${word}`;
  }

  return status;
}
