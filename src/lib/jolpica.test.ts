import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const driverBody = {
  MRData: {
    total: "1",
    DriverTable: { Drivers: [{ driverId: "max_verstappen" }] },
  },
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

async function loadModule() {
  vi.resetModules();
  return import("./jolpica");
}

describe("jolpica fetchers", () => {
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

  it("shares one request between concurrent calls for the same path", async () => {
    fetchMock.mockImplementation(async () => jsonResponse(driverBody));
    const { getDriver } = await loadModule();

    const calls = Promise.all([
      getDriver("max_verstappen"),
      getDriver("max_verstappen"),
    ]);
    await vi.runAllTimersAsync();
    const [first, second] = await calls;

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first?.driverId).toBe("max_verstappen");
    expect(second).toBe(first);
  });

  it("serves later calls from the in-memory cache", async () => {
    fetchMock.mockImplementation(async () => jsonResponse(driverBody));
    const { getDriver } = await loadModule();

    const first = getDriver("max_verstappen");
    await vi.runAllTimersAsync();
    await first;
    await getDriver("max_verstappen");

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("returns null and an empty list on 404", async () => {
    fetchMock.mockImplementation(async () => new Response("", { status: 404 }));
    const { getDriver, getSchedule } = await loadModule();

    const driver = getDriver("nobody");
    const schedule = getSchedule(1900);
    await vi.runAllTimersAsync();

    await expect(driver).resolves.toBeNull();
    await expect(schedule).resolves.toEqual([]);
  });

  it("throws on persistent 5xx instead of returning empty data", async () => {
    fetchMock.mockImplementation(async () => new Response("", { status: 503 }));
    const { getSchedule, getSeasons } = await loadModule();

    const schedule = expect(getSchedule(2024)).rejects.toThrow("503");
    const seasons = expect(getSeasons()).rejects.toThrow("503");
    await vi.runAllTimersAsync();

    await schedule;
    await seasons;
  });

  it("throws when rate limited and nothing is cached", async () => {
    fetchMock.mockImplementation(async () => new Response("", { status: 429 }));
    const { getDriver } = await loadModule();

    const driver = expect(getDriver("max_verstappen")).rejects.toMatchObject({
      message: expect.stringContaining("rate limited"),
      digest: "JOLPICA_RATE_LIMITED",
    });
    await vi.runAllTimersAsync();

    await driver;
  });

  it("retries a transient 5xx and recovers", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response("", { status: 502 }))
      .mockResolvedValueOnce(jsonResponse(driverBody));
    const { getDriver } = await loadModule();

    const driver = getDriver("max_verstappen");
    await vi.runAllTimersAsync();

    await expect(driver).resolves.toMatchObject({ driverId: "max_verstappen" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("falls back to the stale cached value when the API fails", async () => {
    fetchMock.mockImplementationOnce(async () => jsonResponse(driverBody));
    const { getDriver } = await loadModule();

    const fresh = getDriver("max_verstappen");
    await vi.runAllTimersAsync();
    await fresh;

    vi.setSystemTime(Date.now() + 3600 * 1000);
    fetchMock.mockImplementation(async () => new Response("", { status: 500 }));

    const stale = getDriver("max_verstappen");
    await vi.runAllTimersAsync();

    await expect(stale).resolves.toMatchObject({ driverId: "max_verstappen" });
  });

  it("caches finished seasons and static entities longer", async () => {
    fetchMock.mockImplementation(async (input) =>
      jsonResponse(
        String(input).includes("/drivers/")
          ? driverBody
          : { MRData: { total: "0", RaceTable: { season: "x", Races: [] } } },
      ),
    );
    const { getDriver, getSchedule } = await loadModule();
    const year = new Date().getUTCFullYear();

    const calls = Promise.all([
      getSchedule(year - 1),
      getSchedule(year),
      getDriver("max_verstappen"),
    ]);
    await vi.runAllTimersAsync();
    await calls;

    const revalidateFor = (fragment: string) =>
      (
        fetchMock.mock.calls.find(([url]) =>
          String(url).includes(fragment),
        )?.[1] as { next?: { revalidate?: number } } | undefined
      )?.next?.revalidate;

    expect(revalidateFor(`/${year - 1}.json`)).toBe(604800);
    expect(revalidateFor(`/${year}.json`)).toBe(1800);
    expect(revalidateFor("/drivers/max_verstappen.json")).toBe(86400);
  });

  it("does not duplicate results of a race split across pages on repeated calls", async () => {
    const row = (id: string) => ({ position: "1", Driver: { driverId: id } });
    const page = (rows: string[], offset: number) => ({
      MRData: {
        limit: "100",
        offset: String(offset),
        total: "150",
        RaceTable: {
          season: "2026",
          Races: [{ season: "2026", round: "1", Results: rows.map(row) }],
        },
      },
    });
    fetchMock.mockImplementation(async (input) =>
      jsonResponse(
        String(input).includes("offset=0")
          ? page(["a", "b"], 0)
          : page(["c", "d"], 100),
      ),
    );
    const { getSeasonResults } = await loadModule();

    const first = getSeasonResults(2026);
    await vi.runAllTimersAsync();
    const second = getSeasonResults(2026);
    await vi.runAllTimersAsync();

    const ids = (races: Awaited<typeof first>) =>
      races[0].Results?.map((result) => result.Driver.driverId);

    expect(ids(await first)).toEqual(["a", "b", "c", "d"]);
    expect(ids(await second)).toEqual(["a", "b", "c", "d"]);
  });

  it("joins the timings of a lap split across pages", async () => {
    const timing = (id: string, position: number) => ({
      driverId: id,
      position: String(position),
      time: "1:30.000",
    });
    // The page fills up mid-lap, so lap 1 continues on the next one.
    const firstPage = Array.from({ length: 100 }, (_, index) =>
      timing(`d${index}`, index + 1),
    );
    const body = (laps: unknown[], offset: number) => ({
      MRData: {
        limit: "100",
        offset: String(offset),
        total: "102",
        RaceTable: { Races: [{ round: "1", Laps: laps }] },
      },
    });

    fetchMock.mockImplementation(async (input) =>
      jsonResponse(
        String(input).includes("offset=0")
          ? body([{ number: "1", Timings: firstPage }], 0)
          : body(
              [
                { number: "1", Timings: [timing("last", 101)] },
                { number: "2", Timings: [timing("d0", 1)] },
              ],
              100,
            ),
      ),
    );
    const { getLaps } = await loadModule();

    const call = getLaps(2020, 1);
    await vi.runAllTimersAsync();
    const laps = await call;

    expect(laps).toHaveLength(2);
    expect(laps[0].Timings).toHaveLength(101);
    expect(laps[0].Timings.at(-1)?.driverId).toBe("last");
    expect(laps[1].Timings.map((t) => t.driverId)).toEqual(["d0"]);
  });

  it("gives up on laps rather than drawing half a race", async () => {
    fetchMock.mockImplementation(async (input) =>
      String(input).includes("offset=0")
        ? jsonResponse({
            MRData: {
              limit: "100",
              offset: "0",
              total: "150",
              RaceTable: {
                Races: [
                  {
                    round: "1",
                    Laps: [
                      {
                        number: "1",
                        Timings: [
                          { driverId: "a", position: "1", time: "1:30.000" },
                        ],
                      },
                    ],
                  },
                ],
              },
            },
          })
        : new Response("", { status: 429 }),
    );
    const { getLaps } = await loadModule();

    const call = getLaps(2020, 1);
    await vi.runAllTimersAsync();

    await expect(call).resolves.toEqual([]);
  });

  it("does not let a lap failure take the page down", async () => {
    fetchMock.mockImplementation(async () => new Response("", { status: 429 }));
    const { getLaps } = await loadModule();

    const call = getLaps(2020, 1);
    await vi.runAllTimersAsync();

    await expect(call).resolves.toEqual([]);
  });

  it("does not ask for laps of seasons the API has none for", async () => {
    const { getLaps } = await loadModule();

    await expect(getLaps(1995, 1)).resolves.toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not keep a failed request in flight", async () => {
    fetchMock.mockImplementation(async () => new Response("", { status: 500 }));
    const { getDriver } = await loadModule();

    const failed = expect(getDriver("max_verstappen")).rejects.toThrow();
    await vi.runAllTimersAsync();
    await failed;

    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => jsonResponse(driverBody));

    const retry = getDriver("max_verstappen");
    await vi.runAllTimersAsync();

    await expect(retry).resolves.toMatchObject({ driverId: "max_verstappen" });
  });
});
