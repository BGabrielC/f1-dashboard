import { describe, expect, it } from "vitest";
import { CIRCUIT_LAYOUTS } from "./circuitLayouts";
import { ticketUrl } from "./circuitTickets";

describe("ticketUrl", () => {
  const ids = [
    "albert_park",
    "americas",
    "bahrain",
    "baku",
    "catalunya",
    "hungaroring",
    "interlagos",
    "jeddah",
    "losail",
    "madring",
    "marina_bay",
    "miami",
    "monaco",
    "monza",
    "red_bull_ring",
    "rodriguez",
    "sepang",
    "shanghai",
    "silverstone",
    "spa",
    "suzuka",
    "vegas",
    "villeneuve",
    "yas_marina",
    "zandvoort",
  ];

  it("returns null for a circuit we have no page for", () => {
    expect(ticketUrl("estoril")).toBeNull();
    expect(ticketUrl("")).toBeNull();
  });

  it("does not use the old Las Vegas circuit id", () => {
    expect(ticketUrl("vegas")).not.toBeNull();
    expect(ticketUrl("las_vegas")).toBeNull();
  });

  it.each(ids)("%s points at an absolute https page", (id) => {
    const url = ticketUrl(id);
    expect(url).not.toBeNull();

    const parsed = new URL(url as string);
    expect(parsed.protocol).toBe("https:");
    expect(parsed.hostname).not.toBe("");
  });

  it("has no year in any url, so entries survive a new season", () => {
    for (const id of ids) {
      expect(ticketUrl(id)).not.toMatch(/20\d\d/);
    }
  });

  it("only covers circuits we can also draw a layout for", () => {
    for (const id of ids) {
      expect(CIRCUIT_LAYOUTS[id]).toBeDefined();
    }
  });
});
