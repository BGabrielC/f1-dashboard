import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const IMG = "https://r2.thesportsdb.com/images/media";
const CREDIT = "By Jane Doe, CC BY-SA 4.0";

const players = {
  player: [
    {
      idPlayer: "1",
      strPlayer: "Jos Verstappen",
      strSport: "Motorsport",
      dateBorn: "1972-03-04",
    },
    {
      idPlayer: "2",
      strPlayer: "Max Verstappen",
      strSport: "Motorsport",
      dateBorn: "1997-09-30",
    },
  ],
};

const licensed = {
  strCutout: `${IMG}/player/cutout/max.png`,
  strThumb: `${IMG}/player/thumb/max.jpg`,
  strCreativeCommons: "Yes",
  strCreativeCommonsAttribution: CREDIT,
};

function api(
  lookup: Record<string, unknown> | null,
  search: unknown = players,
) {
  return async (input: RequestInfo | URL) =>
    jsonResponse(
      String(input).includes("lookupplayer")
        ? { players: lookup ? [lookup] : null }
        : search,
    );
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

async function loadModule() {
  vi.resetModules();
  return import("./thesportsdb");
}

const max = {
  givenName: "Max",
  familyName: "Verstappen",
  dateOfBirth: "1997-09-30",
};

describe("thesportsdb", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function settle<T>(promise: Promise<T>): Promise<T> {
    await vi.runAllTimersAsync();
    return promise;
  }

  describe("getDriverPhoto", () => {
    it("picks the driver by date of birth and returns the licensed cutout with its credit", async () => {
      fetchMock.mockImplementation(api(licensed));
      const { getDriverPhoto } = await loadModule();

      const photo = await settle(getDriverPhoto(max));
      const urls = fetchMock.mock.calls.map(([url]) => String(url));

      expect(photo).toEqual({
        src: `${IMG}/player/cutout/max.png/small`,
        credit: CREDIT,
      });
      expect(urls[1]).toContain("lookupplayer.php?id=2");
    });

    it("falls back to the thumbnail when there is no cutout", async () => {
      fetchMock.mockImplementation(api({ ...licensed, strCutout: null }));
      const { getDriverPhoto } = await loadModule();

      await expect(settle(getDriverPhoto(max))).resolves.toEqual({
        src: `${IMG}/player/thumb/max.jpg/small`,
        credit: CREDIT,
      });
    });

    it.each([
      ["not Creative Commons", { ...licensed, strCreativeCommons: "No" }],
      ["of unknown licence", { ...licensed, strCreativeCommons: "Unknown" }],
      ["without a licence field", { ...licensed, strCreativeCommons: null }],
      [
        "without attribution",
        { ...licensed, strCreativeCommonsAttribution: " " },
      ],
    ])("skips artwork %s", async (_label, lookup) => {
      fetchMock.mockImplementation(api(lookup));
      const { getDriverPhoto } = await loadModule();

      await expect(settle(getDriverPhoto(max))).resolves.toBeNull();
    });

    it("retries with the family name and strips accents from queries", async () => {
      fetchMock.mockImplementation(async (input) =>
        jsonResponse(
          String(input).includes("lookupplayer")
            ? { players: [licensed] }
            : String(input).includes("p=perez")
              ? players
              : { player: null },
        ),
      );
      const { getDriverPhoto } = await loadModule();

      const photo = await settle(
        getDriverPhoto({
          givenName: "Sergio",
          familyName: "Pérez",
          dateOfBirth: "1997-09-30",
        }),
      );

      const urls = fetchMock.mock.calls.map(([url]) => String(url));

      expect(urls[0]).toContain("p=sergio%20perez");
      expect(urls[1]).toContain("p=perez");
      expect(photo?.src).toBe(`${IMG}/player/cutout/max.png/small`);
    });

    it("ignores people from other sports or with another birth date", async () => {
      fetchMock.mockImplementation(
        api(licensed, {
          player: [
            {
              idPlayer: "3",
              strPlayer: "Max Verstappen",
              strSport: "Soccer",
              dateBorn: "1997-09-30",
            },
            {
              idPlayer: "4",
              strPlayer: "Max Verstappen",
              strSport: "Motorsport",
              dateBorn: "2001-01-01",
            },
          ],
        }),
      );
      const { getDriverPhoto } = await loadModule();

      await expect(settle(getDriverPhoto(max))).resolves.toBeNull();
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("shares requests between concurrent calls and caches the result", async () => {
      fetchMock.mockImplementation(api(licensed));
      const { getDriverPhoto } = await loadModule();

      const both = Promise.all([getDriverPhoto(max), getDriverPhoto(max)]);
      const [first, second] = await settle(both);
      await getDriverPhoto(max);

      expect(second).toEqual(first);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
  });

  describe("failures", () => {
    it.each([
      429, 500,
    ])("resolves null on HTTP %i and pauses further requests", async (status) => {
      fetchMock.mockImplementation(async () => new Response("", { status }));
      const { getDriverPhoto } = await loadModule();

      await expect(settle(getDriverPhoto(max))).resolves.toBeNull();
      await expect(
        settle(getDriverPhoto({ ...max, givenName: "Other" })),
      ).resolves.toBeNull();

      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("resolves null on network errors", async () => {
      fetchMock.mockRejectedValue(new Error("offline"));
      const { getDriverPhoto } = await loadModule();

      await expect(settle(getDriverPhoto(max))).resolves.toBeNull();
    });

    it("skips lookups instead of queueing past the free-tier budget", async () => {
      fetchMock.mockImplementation(async () => jsonResponse({ player: null }));
      const { getDriverPhoto } = await loadModule();

      const results = Promise.all(
        ["A", "B", "C", "D", "E"].map((givenName) =>
          getDriverPhoto({
            givenName,
            familyName: "Nobody",
            dateOfBirth: "2000-01-01",
          }),
        ),
      );
      await settle(results);

      expect(fetchMock.mock.calls.length).toBeLessThanOrEqual(3);
    });
  });
});
