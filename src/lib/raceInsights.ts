// Race aggregates built from raw OpenF1 data. Everything is computed on the
// server so only the summaries reach the client.

export interface OpenF1Session {
  session_key: number;
  session_name: string;
  session_type: string;
  date_start: string;
  date_end?: string;
  year: number;
}

export interface OpenF1Driver {
  driver_number: number;
  full_name: string;
  name_acronym: string;
  team_name: string | null;
  team_colour: string | null;
  last_name?: string | null;
}

export interface OpenF1Lap {
  driver_number: number;
  lap_number: number;
  date_start: string | null;
  lap_duration: number | null;
  duration_sector_1: number | null;
  duration_sector_2: number | null;
  duration_sector_3: number | null;
  is_pit_out_lap: boolean;
  st_speed: number | null;
}

export interface OpenF1Stint {
  driver_number: number;
  stint_number: number;
  lap_start: number;
  lap_end: number;
  compound: string | null;
  tyre_age_at_start: number | null;
}

export interface OpenF1Pit {
  driver_number: number;
  lap_number: number;
  stop_duration?: number | null;
  pit_duration: number | null;
}

export interface OpenF1RaceControl {
  date: string;
  lap_number: number | null;
  category: string;
  flag: string | null;
  scope?: string | null;
  message: string;
}

export interface OpenF1Weather {
  air_temperature: number;
  track_temperature: number;
  humidity: number;
  rainfall: number;
  wind_speed: number;
}

export interface OpenF1TeamRadio {
  driver_number: number;
  date: string;
  recording_url: string;
}

export interface OpenF1Overtake {
  overtaking_driver_number: number;
  overtaken_driver_number: number;
  date: string;
}

export interface OpenF1Position {
  driver_number: number;
  date: string;
  position: number;
}

export interface RawRaceData {
  drivers: OpenF1Driver[];
  laps: OpenF1Lap[];
  stints: OpenF1Stint[];
  pit: OpenF1Pit[];
  raceControl: OpenF1RaceControl[];
  weather: OpenF1Weather[];
  teamRadio: OpenF1TeamRadio[];
  overtakes: OpenF1Overtake[];
  positions: OpenF1Position[];
}

export interface InsightStint {
  compound: string;
  lapStart: number;
  lapEnd: number;
  tyreAge: number | null;
}

export interface SectorTimes {
  number: number;
  s1: number | null;
  s2: number | null;
  s3: number | null;
  ideal: number | null;
}

export type RaceControlKind =
  | "safetyCar"
  | "virtualSafetyCar"
  | "redFlag"
  | "penalty"
  | "investigation";

export interface RaceControlEntry {
  lap: number | null;
  kind: RaceControlKind;
  message: string;
}

export interface WeatherSummary {
  airMin: number;
  airMax: number;
  trackMin: number;
  trackMax: number;
  humidity: number;
  windMax: number;
  rain: boolean;
}

// One point per lap: `lap` plus a `d<number>` key per driver.
export type LapSeries = Array<{ lap: number } & Record<string, number>>;

export interface RaceInsightsData {
  drivers: OpenF1Driver[];
  totalLaps: number;
  weather: WeatherSummary | null;
  overtakes: {
    total: number;
    leader: { number: number; count: number } | null;
  };
  neutralizations: {
    safetyCars: number;
    virtualSafetyCars: number;
    redFlags: number;
  };
  topSpeed: { number: number; speed: number } | null;
  fastestStops: Array<{ number: number; lap: number; duration: number }>;
  strategy: Array<{ number: number; stints: InsightStint[] }>;
  positions: LapSeries;
  pace: LapSeries;
  paceDrivers: number[];
  sectors: SectorTimes[];
  bestSectors: { s1: number | null; s2: number | null; s3: number | null };
  raceControl: RaceControlEntry[];
  radio: Array<{ number: number; lap: number | null; url: string }>;
}

export const driverKey = (number: number) => `d${number}`;

function time(value: string | null | undefined): number {
  return value ? new Date(value).getTime() : Number.NaN;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

// The race session is the one starting on the same day (UTC) as the Jolpica
// race; otherwise the closest one within ±2 days.
export function findRaceSession(
  sessions: OpenF1Session[],
  raceDate: string,
): OpenF1Session | null {
  const races = sessions.filter((session) => session.session_name === "Race");
  const sameDay = races.find((session) =>
    session.date_start.startsWith(raceDate),
  );

  if (sameDay) {
    return sameDay;
  }

  const target = time(`${raceDate}T12:00:00Z`);
  let best: OpenF1Session | null = null;
  let bestDiff = 2 * 86_400_000;

  for (const session of races) {
    const diff = Math.abs(time(session.date_start) - target);

    if (diff <= bestDiff) {
      best = session;
      bestDiff = diff;
    }
  }

  return best;
}

export function totalLaps(laps: OpenF1Lap[]): number {
  return laps.reduce((max, lap) => Math.max(max, lap.lap_number), 0);
}

// Merges stints that OpenF1 splits when a car drives through the pit lane
// without changing tyres (typical under safety car): same compound and the
// tyre age keeps counting.
export function buildStrategy(
  stints: OpenF1Stint[],
): Array<{ number: number; stints: InsightStint[] }> {
  const byDriver = new Map<number, OpenF1Stint[]>();

  for (const stint of stints) {
    const list = byDriver.get(stint.driver_number) ?? [];
    list.push(stint);
    byDriver.set(stint.driver_number, list);
  }

  return [...byDriver.entries()].map(([number, list]) => {
    const merged: InsightStint[] = [];

    for (const stint of [...list].sort(
      (a, b) => a.stint_number - b.stint_number,
    )) {
      const previous = merged.at(-1);
      const compound = stint.compound ?? "UNKNOWN";
      const continues =
        previous &&
        previous.compound === compound &&
        previous.tyreAge !== null &&
        stint.tyre_age_at_start !== null &&
        stint.tyre_age_at_start >=
          previous.tyreAge + (previous.lapEnd - previous.lapStart);

      if (continues) {
        previous.lapEnd = stint.lap_end;
      } else {
        merged.push({
          compound,
          lapStart: stint.lap_start,
          lapEnd: stint.lap_end,
          tyreAge: stint.tyre_age_at_start,
        });
      }
    }

    return { number, stints: merged };
  });
}

// Position of each driver at the end of every lap. OpenF1 only records
// position changes, so the last record before the leader starts the next lap
// is used. Lap 0 is the starting order.
export function buildPositionChart(
  positions: OpenF1Position[],
  laps: OpenF1Lap[],
): LapSeries {
  const lapCount = totalLaps(laps);

  if (lapCount === 0 || positions.length === 0) {
    return [];
  }

  const lapStarts = new Map<number, number>();
  const lastLap = new Map<number, number>();

  for (const lap of laps) {
    const start = time(lap.date_start);

    if (!Number.isNaN(start)) {
      const current = lapStarts.get(lap.lap_number);
      lapStarts.set(
        lap.lap_number,
        current === undefined ? start : Math.min(current, start),
      );
    }

    lastLap.set(
      lap.driver_number,
      Math.max(lastLap.get(lap.driver_number) ?? 0, lap.lap_number),
    );
  }

  const byDriver = new Map<number, OpenF1Position[]>();

  for (const entry of positions) {
    const list = byDriver.get(entry.driver_number) ?? [];
    list.push(entry);
    byDriver.set(entry.driver_number, list);
  }

  for (const list of byDriver.values()) {
    list.sort((a, b) => time(a.date) - time(b.date));
  }

  const series: LapSeries = [];

  for (let lap = 0; lap <= lapCount; lap += 1) {
    const boundary = lapStarts.get(lap + 1) ?? Number.POSITIVE_INFINITY;
    const point = { lap } as { lap: number } & Record<string, number>;

    for (const [number, list] of byDriver) {
      if (lap > (lastLap.get(number) ?? 0)) {
        continue;
      }

      let position: number | undefined;

      for (const entry of list) {
        if (time(entry.date) <= boundary) {
          position = entry.position;
        } else {
          break;
        }
      }

      if (position !== undefined) {
        point[driverKey(number)] = position;
      }
    }

    series.push(point);
  }

  return series;
}

// Lap times in seconds for the given drivers, without lap 1, pit in and out
// laps or slow laps (safety car, traffic): over 107% of each driver's median.
export function buildPace(
  laps: OpenF1Lap[],
  pit: OpenF1Pit[],
  driverNumbers: number[],
): LapSeries {
  const inLaps = new Set(
    pit.map((stop) => `${stop.driver_number}-${stop.lap_number}`),
  );
  const wanted = new Set(driverNumbers);
  const valid = new Map<number, OpenF1Lap[]>();

  for (const lap of laps) {
    if (
      !wanted.has(lap.driver_number) ||
      lap.lap_number === 1 ||
      lap.is_pit_out_lap ||
      lap.lap_duration === null ||
      inLaps.has(`${lap.driver_number}-${lap.lap_number}`)
    ) {
      continue;
    }

    const list = valid.get(lap.driver_number) ?? [];
    list.push(lap);
    valid.set(lap.driver_number, list);
  }

  const byLap = new Map<number, { lap: number } & Record<string, number>>();

  for (const [number, list] of valid) {
    const limit = median(list.map((lap) => lap.lap_duration as number)) * 1.07;

    for (const lap of list) {
      if ((lap.lap_duration as number) > limit) {
        continue;
      }

      const point =
        byLap.get(lap.lap_number) ??
        ({ lap: lap.lap_number } as { lap: number } & Record<string, number>);
      point[driverKey(number)] = lap.lap_duration as number;
      byLap.set(lap.lap_number, point);
    }
  }

  return [...byLap.values()].sort((a, b) => a.lap - b.lap);
}

export function bestSectors(laps: OpenF1Lap[]): {
  drivers: SectorTimes[];
  best: { s1: number | null; s2: number | null; s3: number | null };
} {
  const byDriver = new Map<number, SectorTimes>();
  const min = (a: number | null, b: number | null) =>
    a === null ? b : b === null ? a : Math.min(a, b);

  for (const lap of laps) {
    const entry = byDriver.get(lap.driver_number) ?? {
      number: lap.driver_number,
      s1: null,
      s2: null,
      s3: null,
      ideal: null,
    };

    // Lap 1 starts from the grid, so its sector 1 is not comparable.
    if (lap.lap_number > 1) {
      entry.s1 = min(entry.s1, lap.duration_sector_1);
    }
    entry.s2 = min(entry.s2, lap.duration_sector_2);
    entry.s3 = min(entry.s3, lap.duration_sector_3);
    byDriver.set(lap.driver_number, entry);
  }

  const drivers = [...byDriver.values()].map((entry) => ({
    ...entry,
    ideal:
      entry.s1 !== null && entry.s2 !== null && entry.s3 !== null
        ? Math.round((entry.s1 + entry.s2 + entry.s3) * 1000) / 1000
        : null,
  }));

  return {
    drivers,
    best: {
      s1: drivers.reduce<number | null>((acc, d) => min(acc, d.s1), null),
      s2: drivers.reduce<number | null>((acc, d) => min(acc, d.s2), null),
      s3: drivers.reduce<number | null>((acc, d) => min(acc, d.s3), null),
    },
  };
}

function raceControlKind(entry: OpenF1RaceControl): RaceControlKind | null {
  const message = entry.message.toUpperCase();

  // Whole words: "CHEQUERED FLAG" also contains "RED FLAG".
  if (entry.flag === "RED" || /\bRED FLAG\b/.test(message)) {
    return "redFlag";
  }

  if (message.includes("VIRTUAL SAFETY CAR") && message.includes("DEPLOYED")) {
    return "virtualSafetyCar";
  }

  if (entry.category === "SafetyCar" && message.includes("DEPLOYED")) {
    return message.includes("VIRTUAL") ? "virtualSafetyCar" : "safetyCar";
  }

  if (message.includes("PENALTY") && !message.includes("SERVED")) {
    return "penalty";
  }

  if (message.includes("UNDER INVESTIGATION")) {
    return "investigation";
  }

  return null;
}

export function raceControlTimeline(
  entries: OpenF1RaceControl[],
): RaceControlEntry[] {
  const timeline: RaceControlEntry[] = [];

  for (const entry of [...entries].sort(
    (a, b) => time(a.date) - time(b.date),
  )) {
    const kind = raceControlKind(entry);

    if (kind) {
      timeline.push({ lap: entry.lap_number, kind, message: entry.message });
    }
  }

  return timeline;
}

export function countNeutralizations(timeline: RaceControlEntry[]) {
  return {
    safetyCars: timeline.filter((entry) => entry.kind === "safetyCar").length,
    virtualSafetyCars: timeline.filter(
      (entry) => entry.kind === "virtualSafetyCar",
    ).length,
    redFlags: timeline.filter((entry) => entry.kind === "redFlag").length,
  };
}

export function weatherSummary(
  weather: OpenF1Weather[],
): WeatherSummary | null {
  if (weather.length === 0) {
    return null;
  }

  const air = weather.map((entry) => entry.air_temperature);
  const track = weather.map((entry) => entry.track_temperature);

  return {
    airMin: round1(Math.min(...air)),
    airMax: round1(Math.max(...air)),
    trackMin: round1(Math.min(...track)),
    trackMax: round1(Math.max(...track)),
    humidity: Math.round(
      weather.reduce((sum, entry) => sum + entry.humidity, 0) / weather.length,
    ),
    windMax: round1(Math.max(...weather.map((entry) => entry.wind_speed))),
    // A single reading is usually sensor noise: it takes a few minutes.
    rain: weather.filter((entry) => entry.rainfall > 0).length >= 3,
  };
}

export function overtakeSummary(overtakes: OpenF1Overtake[]) {
  const counts = new Map<number, number>();

  for (const overtake of overtakes) {
    counts.set(
      overtake.overtaking_driver_number,
      (counts.get(overtake.overtaking_driver_number) ?? 0) + 1,
    );
  }

  let leader: { number: number; count: number } | null = null;

  for (const [number, count] of counts) {
    if (!leader || count > leader.count) {
      leader = { number, count };
    }
  }

  return { total: overtakes.length, leader };
}

export function topSpeed(
  laps: OpenF1Lap[],
): { number: number; speed: number } | null {
  let best: { number: number; speed: number } | null = null;

  for (const lap of laps) {
    if (lap.st_speed !== null && (!best || lap.st_speed > best.speed)) {
      best = { number: lap.driver_number, speed: lap.st_speed };
    }
  }

  return best;
}

// Only stops with a stationary time count: drive-throughs without a tyre
// change have none.
export function fastestStops(pit: OpenF1Pit[], limit = 3) {
  return pit
    .filter(
      (stop): stop is OpenF1Pit & { stop_duration: number } =>
        typeof stop.stop_duration === "number" && stop.stop_duration > 0,
    )
    .sort((a, b) => a.stop_duration - b.stop_duration)
    .slice(0, limit)
    .map((stop) => ({
      number: stop.driver_number,
      lap: stop.lap_number,
      duration: stop.stop_duration,
    }));
}

// Lap each radio message was sent on (null if it was before the start).
export function radioWithLaps(radio: OpenF1TeamRadio[], laps: OpenF1Lap[]) {
  const starts = new Map<number, Array<{ lap: number; at: number }>>();

  for (const lap of laps) {
    const at = time(lap.date_start);

    if (!Number.isNaN(at)) {
      const list = starts.get(lap.driver_number) ?? [];
      list.push({ lap: lap.lap_number, at });
      starts.set(lap.driver_number, list);
    }
  }

  for (const list of starts.values()) {
    list.sort((a, b) => a.at - b.at);
  }

  return [...radio]
    .sort((a, b) => time(a.date) - time(b.date))
    .map((entry) => {
      const at = time(entry.date);
      let lap: number | null = null;

      for (const start of starts.get(entry.driver_number) ?? []) {
        if (start.at <= at) {
          lap = start.lap;
        } else {
          break;
        }
      }

      return { number: entry.driver_number, lap, url: entry.recording_url };
    });
}

// Finishing order from the last lap and the last recorded position.
export function finishingOrder(
  positions: LapSeries,
  drivers: OpenF1Driver[],
): number[] {
  const last = positions.at(-1);
  const final = new Map<number, number>();

  for (const driver of drivers) {
    for (let index = positions.length - 1; index >= 0; index -= 1) {
      const value = positions[index][driverKey(driver.driver_number)];

      if (value !== undefined) {
        // Retired drivers rank behind those who finished.
        const lapsBehind = (last?.lap ?? 0) - positions[index].lap;
        final.set(driver.driver_number, lapsBehind * 100 + value);
        break;
      }
    }
  }

  return drivers
    .map((driver) => driver.driver_number)
    .sort(
      (a, b) =>
        (final.get(a) ?? Number.POSITIVE_INFINITY) -
        (final.get(b) ?? Number.POSITIVE_INFINITY),
    );
}

export function buildRaceInsights(raw: RawRaceData): RaceInsightsData | null {
  if (raw.laps.length === 0) {
    return null;
  }

  const positions = buildPositionChart(raw.positions, raw.laps);
  const order = finishingOrder(positions, raw.drivers);
  const paceDrivers = order.slice(0, 5);
  const timeline = raceControlTimeline(raw.raceControl);
  const sectors = bestSectors(raw.laps);

  return {
    drivers: raw.drivers,
    totalLaps: totalLaps(raw.laps),
    weather: weatherSummary(raw.weather),
    overtakes: overtakeSummary(raw.overtakes),
    neutralizations: countNeutralizations(timeline),
    topSpeed: topSpeed(raw.laps),
    fastestStops: fastestStops(raw.pit),
    strategy: buildStrategy(raw.stints),
    positions,
    pace: buildPace(raw.laps, raw.pit, paceDrivers),
    paceDrivers,
    sectors: sectors.drivers,
    bestSectors: sectors.best,
    raceControl: timeline,
    radio: radioWithLaps(raw.teamRadio, raw.laps),
  };
}
