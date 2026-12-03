import type { JolpicaLap, JolpicaResult } from "./jolpica";
import type { LapSeries } from "./raceInsights";

// OpenF1 keys its series by car number; Jolpica only has driver ids, so the
// two chart sources never share a key namespace.
export function lapKey(driverId: string): string {
  return `d_${driverId}`;
}

export function buildLapPositions(laps: JolpicaLap[]): LapSeries {
  return [...laps]
    .sort((a, b) => Number(a.number) - Number(b.number))
    .map((lap) => {
      const point: { lap: number } & Record<string, number> = {
        lap: Number(lap.number),
      };

      for (const timing of lap.Timings) {
        point[lapKey(timing.driverId)] = Number(timing.position);
      }

      return point;
    });
}

// Finishing order first, then anyone who ran but is missing from the results
// (excluded or not classified), so no line on the chart is unlabelled.
export function lapDriverOrder(
  results: JolpicaResult[],
  laps: JolpicaLap[],
): string[] {
  const ran = new Set<string>();

  for (const lap of laps) {
    for (const timing of lap.Timings) {
      ran.add(timing.driverId);
    }
  }

  const order: string[] = [];

  for (const result of results) {
    const id = result.Driver.driverId;

    if (ran.has(id) && !order.includes(id)) {
      order.push(id);
    }
  }

  for (const id of ran) {
    if (!order.includes(id)) {
      order.push(id);
    }
  }

  return order;
}
