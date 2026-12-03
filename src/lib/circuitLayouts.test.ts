import { describe, expect, it } from "vitest";
import { CIRCUIT_LAYOUTS } from "./circuitLayouts";

describe("CIRCUIT_LAYOUTS", () => {
  const entries = Object.entries(CIRCUIT_LAYOUTS);

  it("covers the 40 circuits of the dataset", () => {
    expect(entries).toHaveLength(40);
  });

  it("uses the current Las Vegas circuit id and not the old one", () => {
    expect(CIRCUIT_LAYOUTS.vegas).toBeDefined();
    expect(CIRCUIT_LAYOUTS.las_vegas).toBeUndefined();
  });

  it.each(entries)("%s has a valid path inside its viewBox", (_id, layout) => {
    expect(layout.d).toMatch(/^M[\d. L-]+Z?$/);

    const [, , width, height] = layout.viewBox.split(" ").map(Number);
    const points = [...layout.d.matchAll(/[ML]([\d.]+) ([\d.]+)/g)];

    expect(points.length).toBeGreaterThan(10);

    for (const [, x, y] of points) {
      expect(Number(x)).toBeGreaterThanOrEqual(0);
      expect(Number(x)).toBeLessThanOrEqual(width);
      expect(Number(y)).toBeGreaterThanOrEqual(0);
      expect(Number(y)).toBeLessThanOrEqual(height);
    }
  });
});
