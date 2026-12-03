import { DICTIONARIES } from "./i18n/content";
import type { JolpicaRace, JolpicaSession } from "./jolpica";
import { SESSION_FIELDS, type SessionKey } from "./weather";

const PRODID = "-//f1-dashboard//Race weekends//EN";
const UID_DOMAIN = "f1-dashboard";
const LINE_LIMIT = 75;
const MINUTE_MS = 60000;
const DAY_MS = 86400000;

// Jolpica gives no session length, so these are the usual ones.
const DURATIONS: Partial<Record<SessionKey, number>> = {
  race: 120,
  sprint: 60,
};
const DEFAULT_MINUTES = 60;

const LABELS = DICTIONARIES.en.weather.sessions;

interface IcsSession {
  key: SessionKey;
  session: JolpicaSession;
  at: Date | null;
}

// RFC 5545 §3.3.11: backslashes, semicolons, commas and newlines carry meaning
// inside a text value.
function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

// RFC 5545 §3.1: no line may exceed 75 octets; longer ones continue on the
// next line, which starts with a space that is not part of the value.
function fold(line: string): string {
  const encoder = new TextEncoder();
  const lines: string[] = [];
  let current = "";
  let octets = 0;

  for (const char of line) {
    const size = encoder.encode(char).length;

    if (octets + size > LINE_LIMIT) {
      lines.push(current);
      current = " ";
      octets = 1;
    }

    current += char;
    octets += size;
  }

  lines.push(current);
  return lines.join("\r\n");
}

function utcStamp(at: Date): string {
  return `${at.toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
}

function dateStamp(date: string): string {
  return date.replace(/-/g, "");
}

function sessionDate(session: JolpicaSession): Date | null {
  if (!session.time) {
    return null;
  }

  const at = new Date(`${session.date}T${session.time}`);
  return Number.isNaN(at.getTime()) ? null : at;
}

function raceSessions(race: JolpicaRace): IcsSession[] {
  const all: IcsSession[] = [];

  if (race.date) {
    const session = { date: race.date, time: race.time };
    all.push({ key: "race", session, at: sessionDate(session) });
  }

  for (const [key, field] of SESSION_FIELDS) {
    const session = race[field] as JolpicaSession | undefined;

    if (session?.date) {
      all.push({ key, session, at: sessionDate(session) });
    }
  }

  return all.sort((a, b) =>
    `${a.session.date}T${a.session.time ?? ""}`.localeCompare(
      `${b.session.date}T${b.session.time ?? ""}`,
    ),
  );
}

function event(
  race: JolpicaRace,
  { key, session, at }: IcsSession,
  stamp: string,
): string[] {
  const location = [
    race.Circuit.circuitName,
    race.Circuit.Location.locality,
    race.Circuit.Location.country,
  ]
    .filter(Boolean)
    .join(", ");

  const lines = [
    "BEGIN:VEVENT",
    `UID:${race.season}-${race.round}-${key}@${UID_DOMAIN}`,
    `DTSTAMP:${stamp}`,
  ];

  if (at) {
    const minutes = DURATIONS[key] ?? DEFAULT_MINUTES;
    lines.push(
      `DTSTART:${utcStamp(at)}`,
      `DTEND:${utcStamp(new Date(at.getTime() + minutes * MINUTE_MS))}`,
    );
  } else {
    // Without a time the session only has a day, and an all-day event ends on
    // the following one.
    const next = new Date(`${session.date}T00:00:00Z`).getTime() + DAY_MS;
    lines.push(
      `DTSTART;VALUE=DATE:${dateStamp(session.date)}`,
      `DTEND;VALUE=DATE:${dateStamp(new Date(next).toISOString().slice(0, 10))}`,
    );
  }

  lines.push(
    `SUMMARY:${escapeText(`${race.raceName} – ${LABELS[key] ?? key}`)}`,
    `LOCATION:${escapeText(location)}`,
    "END:VEVENT",
  );

  return lines;
}

// Every session of the weekend as an .ics calendar. The UID is stable per
// session so re-importing updates the events instead of duplicating them.
export function buildIcs(race: JolpicaRace, now = new Date()): string | null {
  const sessions = raceSessions(race);

  if (sessions.length === 0) {
    return null;
  }

  const stamp = utcStamp(now);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:${PRODID}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(race.raceName)}`,
    ...sessions.flatMap((session) => event(race, session, stamp)),
    "END:VCALENDAR",
  ];

  return `${lines.map(fold).join("\r\n")}\r\n`;
}

export function icsFilename(race: JolpicaRace): string {
  const slug = race.raceName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return `${race.season}-${slug || "race"}.ics`;
}
