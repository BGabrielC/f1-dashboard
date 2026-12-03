import { describe, expect, it } from "vitest";
import { normalizeText, type SearchItem, searchIndex } from "./search";

function item(partial: Partial<SearchItem> & { name: string }): SearchItem {
  return {
    type: "driver",
    id: partial.name.toLowerCase(),
    subtitle: "",
    flag: "",
    href: "/",
    haystack: normalizeText(partial.name),
    ...partial,
  };
}

const items: SearchItem[] = [
  item({ name: "Ayrton Senna", type: "driver", id: "senna" }),
  item({ name: "Bruno Senna", type: "driver", id: "bruno_senna" }),
  item({ name: "Mercedes", type: "constructor", id: "mercedes" }),
  item({ name: "Circuit de Spa-Francorchamps", type: "circuit", id: "spa" }),
  item({ name: "Sergio Pérez", type: "driver", id: "perez" }),
];

describe("normalizeText", () => {
  it("lowercases and strips diacritics", () => {
    expect(normalizeText("Sergio Pérez")).toBe("sergio perez");
  });
});

describe("searchIndex", () => {
  it("returns an empty list for an empty query", () => {
    expect(searchIndex(items, "   ")).toEqual([]);
  });

  it("matches regardless of accents and case", () => {
    const results = searchIndex(items, "PERÉZ");
    expect(results[0]?.id).toBe("perez");
  });

  it("ranks prefix matches first", () => {
    const results = searchIndex(items, "senna");
    expect(results.map((entry) => entry.id)).toEqual(["senna", "bruno_senna"]);
  });

  it("matches on secondary fields like location", () => {
    const results = searchIndex(items, "spa");
    expect(results[0]?.id).toBe("spa");
  });

  it("respects the limit", () => {
    expect(searchIndex(items, "e", 2)).toHaveLength(2);
  });

  it("returns nothing when there is no match", () => {
    expect(searchIndex(items, "zzzzz")).toEqual([]);
  });
});
