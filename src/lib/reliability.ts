import type { JolpicaResult } from "./jolpica";

export type ReliabilityBucket =
  | "finished"
  | "mechanical"
  | "collision"
  | "disqualified"
  | "other";

export interface ReliabilitySummary {
  starts: number;
  finished: number;
  mechanical: number;
  collision: number;
  other: number;
  finishRate: number;
}

export interface DnfReason {
  status: string;
  count: number;
}

// Jolpica reports the status as free text with inconsistent casing ("Power
// Unit" and "Power unit" both exist), so every lookup is lowercased.
const FINISHED = new Set(["finished", "lapped"]);

const COLLISION = new Set([
  "accident",
  "broken wing",
  "fatal accident",
  "collision",
  "collision damage",
  "damage",
  "debris",
  "spun off",
]);

const DISQUALIFIED = new Set(["disqualified", "excluded", "underweight"]);

const MECHANICAL = new Set([
  "alternator",
  "axle",
  "battery",
  "brake duct",
  "brakes",
  "chassis",
  "clutch",
  "cooling",
  "differential",
  "distributor",
  "driveshaft",
  "electrical",
  "electronics",
  "engine",
  "ers",
  "exhaust",
  "fire",
  "floor",
  "front wing",
  "fuel",
  "fuel leak",
  "fuel pipe",
  "fuel pressure",
  "fuel pump",
  "fuel system",
  "gearbox",
  "halfshaft",
  "handling",
  "heat shield fire",
  "hydraulics",
  "ignition",
  "injection",
  "magneto",
  "mechanical",
  "oil leak",
  "oil pipe",
  "oil pressure",
  "oil pump",
  "out of fuel",
  "overheating",
  "pneumatics",
  "power loss",
  "power unit",
  "puncture",
  "radiator",
  "rear wing",
  "seat",
  "spark plugs",
  "stalled",
  "steering",
  "supercharger",
  "suspension",
  "technical",
  "throttle",
  "transmission",
  "turbo",
  "tyre",
  "undertray",
  "vibrations",
  "water leak",
  "water pressure",
  "water pump",
  "wheel",
  "wheel bearing",
  "wheel nut",
]);

// "+1 Lap" and "+2 Laps" are classified finishes, not retirements.
const LAPPED = /^\+\d+\s+laps?$/;

export function classifyStatus(status: string): ReliabilityBucket {
  const key = status.trim().toLowerCase();

  if (FINISHED.has(key) || LAPPED.test(key)) {
    return "finished";
  }

  if (COLLISION.has(key)) {
    return "collision";
  }

  if (DISQUALIFIED.has(key)) {
    return "disqualified";
  }

  if (MECHANICAL.has(key)) {
    return "mechanical";
  }

  return "other";
}

// Disqualifications are rare enough that the widget groups them with the rest
// instead of giving them their own segment.
export function reliabilitySummary(
  results: JolpicaResult[],
): ReliabilitySummary {
  const summary: ReliabilitySummary = {
    starts: results.length,
    finished: 0,
    mechanical: 0,
    collision: 0,
    other: 0,
    finishRate: 0,
  };

  for (const result of results) {
    const bucket = classifyStatus(result.status);

    if (bucket === "disqualified") {
      summary.other += 1;
    } else {
      summary[bucket] += 1;
    }
  }

  summary.finishRate = summary.starts ? summary.finished / summary.starts : 0;

  return summary;
}

export function dnfReasons(results: JolpicaResult[]): DnfReason[] {
  const counts = new Map<string, number>();

  for (const result of results) {
    if (classifyStatus(result.status) === "finished") {
      continue;
    }

    counts.set(result.status, (counts.get(result.status) ?? 0) + 1);
  }

  return [...counts]
    .map(([status, count]) => ({ status, count }))
    .sort((a, b) => b.count - a.count || a.status.localeCompare(b.status));
}
