import { flagEmoji } from "./flags";
import { getAllCircuits, getAllConstructors, getAllDrivers } from "./jolpica";

export type SearchType = "driver" | "constructor" | "circuit";

export interface SearchItem {
  type: SearchType;
  id: string;
  name: string;
  subtitle: string;
  flag: string;
  href: string;
  haystack: string;
}

export const SEARCH_TYPE_ORDER: SearchType[] = [
  "driver",
  "constructor",
  "circuit",
];

export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

function scoreMatch(haystack: string, query: string, name: string): number {
  const normalizedName = normalizeText(name);

  if (normalizedName.startsWith(query)) {
    return 100;
  }

  if (normalizedName.split(/\s+/).some((word) => word.startsWith(query))) {
    return 80;
  }

  if (normalizedName.includes(query)) {
    return 60;
  }

  if (haystack.includes(query)) {
    return 40;
  }

  return 0;
}

export function searchIndex(
  items: SearchItem[],
  query: string,
  limit = 8,
): SearchItem[] {
  const normalized = normalizeText(query);

  if (!normalized) {
    return [];
  }

  return items
    .map((item) => ({
      item,
      score: scoreMatch(item.haystack, normalized, item.name),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name))
    .slice(0, limit)
    .map((entry) => entry.item);
}

export async function buildSearchIndex(): Promise<SearchItem[]> {
  const [drivers, constructors, circuits] = await Promise.all([
    getAllDrivers(),
    getAllConstructors(),
    getAllCircuits(),
  ]);

  const items: SearchItem[] = [];

  for (const driver of drivers) {
    const name = `${driver.givenName} ${driver.familyName}`;
    const nationality = driver.nationality ?? "";

    items.push({
      type: "driver",
      id: driver.driverId,
      name,
      subtitle: nationality,
      flag: flagEmoji(nationality),
      href: `/driver/${driver.driverId}`,
      haystack: normalizeText(
        `${name} ${driver.familyName} ${driver.code ?? ""} ${nationality}`,
      ),
    });
  }

  for (const team of constructors) {
    const nationality = team.nationality ?? "";

    items.push({
      type: "constructor",
      id: team.constructorId,
      name: team.name,
      subtitle: nationality,
      flag: flagEmoji(nationality),
      href: `/constructor/${team.constructorId}`,
      haystack: normalizeText(`${team.name} ${nationality}`),
    });
  }

  for (const circuit of circuits) {
    const location = `${circuit.Location.locality}, ${circuit.Location.country}`;

    items.push({
      type: "circuit",
      id: circuit.circuitId,
      name: circuit.circuitName,
      subtitle: location,
      flag: flagEmoji(circuit.Location.country),
      href: `/circuits/${circuit.circuitId}`,
      haystack: normalizeText(`${circuit.circuitName} ${location}`),
    });
  }

  return items;
}

const INDEX_TTL_MS = 86400000;

let cachedIndex: { at: number; items: SearchItem[] } | null = null;

export async function getSearchIndex(): Promise<SearchItem[]> {
  if (cachedIndex && Date.now() - cachedIndex.at < INDEX_TTL_MS) {
    return cachedIndex.items;
  }

  const items = await buildSearchIndex();
  cachedIndex = { at: Date.now(), items };

  return items;
}
