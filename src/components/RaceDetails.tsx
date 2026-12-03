"use client";

import { ConstructorLabel } from "@/components/ConstructorLabel";
import { DriverLabel } from "@/components/DriverLabel";
import { Stopwatch } from "@/components/icons";
import { ResultTimeLabel } from "@/components/ResultTimeLabel";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Widget, WidgetGrid, WidgetValue } from "@/components/Widget";
import {
  driverName,
  driverShortName,
  formatDuration,
  formatGap,
  formatSpeed,
} from "@/lib/format";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type {
  JolpicaPitStop,
  JolpicaQualifyingResult,
  JolpicaResult,
} from "@/lib/jolpica";
import type { RaceMover } from "@/lib/positions";
import { raceMovers, startedFromPitLane } from "@/lib/positions";
import {
  eliminatedIn,
  gapToPole,
  hasSegments,
  qualiDuel,
} from "@/lib/qualifying";
import { constructorColor } from "@/lib/teamColors";
import { cn } from "@/lib/utils";

interface RaceDetailsProps {
  season: number;
  results: JolpicaResult[];
  qualifying: JolpicaQualifyingResult[];
  pitStops: JolpicaPitStop[];
}

function TeamBar({ constructorId }: { constructorId: string }) {
  return (
    <span
      aria-hidden
      className="inline-block h-5 w-1 shrink-0 rounded-full"
      style={{ backgroundColor: constructorColor(constructorId) }}
    />
  );
}

function Empty({ children }: { children: string }) {
  return (
    <p className="rounded-xl bg-card px-4 py-10 text-center text-[15px] text-muted-foreground">
      {children}
    </p>
  );
}

// Grid to flag, as a bar per driver. The number is always written out, so the
// colour is never the only cue.
function MoverList({
  title,
  movers,
  season,
  scale,
}: {
  title: string;
  movers: RaceMover[];
  season: number;
  scale: number;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-[13px] text-muted-foreground">{title}</h4>
      <ol className="flex flex-col gap-2.5">
        {movers.map((mover) => (
          <li key={mover.driver.driverId} className="flex flex-col gap-1">
            <span className="flex items-baseline justify-between gap-3 text-[15px]">
              <span className="flex min-w-0 items-center gap-2.5">
                <TeamBar constructorId={mover.constructor.constructorId} />
                <DriverLabel driver={mover.driver} season={season} />
              </span>
              <span className="shrink-0 font-semibold tabular-nums">
                {mover.gained > 0 ? "+" : ""}
                {mover.gained}
              </span>
            </span>
            <span className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <span
                aria-hidden
                className="h-2 rounded-full"
                style={{
                  width: `${(Math.abs(mover.gained) / scale) * 100}%`,
                  minWidth: mover.gained === 0 ? 0 : "0.5rem",
                  backgroundColor:
                    mover.gained >= 0 ? "var(--sys-green)" : "var(--sys-red)",
                }}
              />
              <span className="shrink-0 tabular-nums">
                P{mover.grid} → P{mover.finish}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

// Race data: winner, fastest lap and fastest pit stop as widgets, plus
// results, qualifying and pit stops in tabs. Shared by the race and circuit
// pages.
export function RaceDetails({
  season,
  results,
  qualifying,
  pitStops,
}: RaceDetailsProps) {
  const { dict } = useLocale();
  const winner = results[0];
  const fastestLap = results.find((result) => result.FastestLap?.rank === "1");
  const fastestPit = pitStops.reduce<JolpicaPitStop | null>((best, stop) => {
    if (!best) {
      return stop;
    }
    return Number(stop.duration) < Number(best.duration) ? stop : best;
  }, null);
  const pitDriver = fastestPit
    ? results.find((result) => result.Driver.driverId === fastestPit.driverId)
    : undefined;
  const namesById = new Map(
    results.map((result) => [result.Driver.driverId, result]),
  );
  const movers = raceMovers(results);
  const gainers = movers.filter((mover) => mover.gained > 0).slice(0, 5);
  const losers = movers
    .filter((mover) => mover.gained < 0)
    .slice(-5)
    .reverse();
  const pitLane = startedFromPitLane(results);
  const poleGaps = new Map(
    gapToPole(qualifying).map((entry) => [entry.driverId, entry.gap]),
  );
  const segments = hasSegments(qualifying);
  const duels = qualiDuel(qualifying);
  const scale = Math.max(1, ...movers.map((mover) => Math.abs(mover.gained)));

  return (
    <>
      <WidgetGrid className="auto-rows-[minmax(132px,auto)] md:grid-cols-3">
        <Widget tint="yellow" title={dict.race.winner} size="sm">
          {winner ? (
            <>
              <p className="text-[13px] font-semibold text-muted-foreground">
                {winner.Constructor.name}
              </p>
              <WidgetValue
                value={winner.Driver.familyName}
                className="truncate text-[28px]"
              />
            </>
          ) : (
            <p className="mt-auto text-[15px] text-muted-foreground">
              {dict.common.empty}
            </p>
          )}
        </Widget>
        <Widget tint="purple" title={dict.race.fastestLap} size="sm">
          {fastestLap?.FastestLap?.Time?.time ? (
            <>
              <p className="text-[13px] font-semibold text-muted-foreground">
                {driverName(fastestLap.Driver)}, {dict.race.lap.toLowerCase()}{" "}
                {fastestLap.FastestLap.lap}
              </p>
              <WidgetValue
                value={fastestLap.FastestLap.Time.time}
                className="text-[28px]"
              />
              {fastestLap.FastestLap.AverageSpeed ? (
                <p className="text-[13px] text-muted-foreground">
                  {dict.race.averageSpeed}:{" "}
                  {formatSpeed(
                    fastestLap.FastestLap.AverageSpeed.speed,
                    fastestLap.FastestLap.AverageSpeed.units,
                  )}
                </p>
              ) : null}
            </>
          ) : (
            <p className="mt-auto text-[15px] text-muted-foreground">
              {dict.common.empty}
            </p>
          )}
        </Widget>
        <Widget
          tint="blue"
          title={dict.race.fastestPit}
          size="sm"
          className="col-span-2 md:col-span-1"
        >
          {fastestPit ? (
            <>
              <p className="text-[13px] font-semibold text-muted-foreground">
                {pitDriver ? driverName(pitDriver.Driver) : fastestPit.driverId}
                , {dict.race.lap.toLowerCase()} {fastestPit.lap}
              </p>
              <WidgetValue
                value={formatDuration(fastestPit.duration)}
                className="text-[28px]"
              />
            </>
          ) : (
            <p className="mt-auto text-[15px] text-muted-foreground">
              {dict.race.noPitStops}
            </p>
          )}
        </Widget>
      </WidgetGrid>

      {gainers.length > 0 || losers.length > 0 ? (
        <section className="flex flex-col gap-4 rounded-2xl bg-card p-4 sm:p-5">
          <h3 className="text-[17px] font-semibold">
            {dict.race.placesGained}
          </h3>
          <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {gainers.length > 0 ? (
              <MoverList
                title={dict.race.gained}
                movers={gainers}
                season={season}
                scale={scale}
              />
            ) : null}
            {losers.length > 0 ? (
              <MoverList
                title={dict.race.lost}
                movers={losers}
                season={season}
                scale={scale}
              />
            ) : null}
          </div>
          {pitLane.length > 0 ? (
            <p className="text-[13px] text-muted-foreground">
              {dict.race.fromPitLane}:{" "}
              {pitLane.map((result) => driverName(result.Driver)).join(", ")}
            </p>
          ) : null}
        </section>
      ) : null}

      <Tabs defaultValue="results" className="gap-4">
        <TabsList>
          <TabsTrigger value="results">{dict.race.results}</TabsTrigger>
          <TabsTrigger value="qualifying">{dict.race.qualifying}</TabsTrigger>
          <TabsTrigger value="pitstops">{dict.race.pitStops}</TabsTrigger>
        </TabsList>

        <TabsContent value="results">
          {results.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">{dict.common.pos}</TableHead>
                  <TableHead>{dict.common.driver}</TableHead>
                  <TableHead className="hidden sm:table-cell">
                    {dict.common.team}
                  </TableHead>
                  <TableHead className="hidden text-right sm:table-cell">
                    {dict.race.grid}
                  </TableHead>
                  <TableHead className="hidden text-right md:table-cell">
                    {dict.race.laps}
                  </TableHead>
                  <TableHead className="text-right">{dict.race.time}</TableHead>
                  <TableHead className="text-right">
                    {dict.common.points}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map((result) => {
                  const isFastest = result.FastestLap?.rank === "1";

                  return (
                    <TableRow key={result.Driver.driverId}>
                      <TableCell className="font-semibold">
                        {result.position}
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-2.5">
                          <TeamBar
                            constructorId={result.Constructor.constructorId}
                          />
                          <DriverLabel driver={result.Driver} season={season} />
                          {isFastest ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sys-purple/15 px-2 py-0.5 text-[12px] font-semibold text-sys-purple">
                              <Stopwatch className="size-3.5" />
                              {dict.race.fastestLap}
                            </span>
                          ) : null}
                        </span>
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground sm:table-cell">
                        <ConstructorLabel
                          team={result.Constructor}
                          season={season}
                          showColor={false}
                          className="font-normal"
                        />
                      </TableCell>
                      <TableCell className="hidden text-right text-muted-foreground sm:table-cell">
                        {result.grid}
                      </TableCell>
                      <TableCell className="hidden text-right text-muted-foreground md:table-cell">
                        {result.laps}
                      </TableCell>
                      <TableCell className="text-right">
                        <ResultTimeLabel
                          result={result}
                          leaderLaps={Number(winner?.laps)}
                        />
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {result.points}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <Empty>{dict.race.noResults}</Empty>
          )}
        </TabsContent>

        <TabsContent value="qualifying">
          {qualifying.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">{dict.common.pos}</TableHead>
                  <TableHead>{dict.common.driver}</TableHead>
                  <TableHead className="hidden sm:table-cell">
                    {dict.common.team}
                  </TableHead>
                  <TableHead className="hidden text-right md:table-cell">
                    {dict.race.q1}
                  </TableHead>
                  <TableHead className="hidden text-right md:table-cell">
                    {dict.race.q2}
                  </TableHead>
                  <TableHead className="text-right">{dict.race.q3}</TableHead>
                  <TableHead className="text-right">
                    {dict.race.gapToPole}
                  </TableHead>
                  {segments ? (
                    <TableHead className="hidden text-right sm:table-cell">
                      {dict.race.eliminatedIn}
                    </TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {qualifying.map((result) => (
                  <TableRow key={result.Driver.driverId}>
                    <TableCell className="font-semibold">
                      {result.position}
                    </TableCell>
                    <TableCell>
                      <span className="flex items-center gap-2.5">
                        <TeamBar
                          constructorId={result.Constructor.constructorId}
                        />
                        <DriverLabel driver={result.Driver} season={season} />
                      </span>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                      <ConstructorLabel
                        team={result.Constructor}
                        season={season}
                        showColor={false}
                        className="font-normal"
                      />
                    </TableCell>
                    <TableCell className="hidden text-right text-muted-foreground md:table-cell">
                      {result.Q1 ?? "—"}
                    </TableCell>
                    <TableCell className="hidden text-right text-muted-foreground md:table-cell">
                      {result.Q2 ?? "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      {result.Q3 ?? result.Q2 ?? result.Q1 ?? "—"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {poleGaps.get(result.Driver.driverId)
                        ? formatGap(poleGaps.get(result.Driver.driverId) ?? 0)
                        : "—"}
                    </TableCell>
                    {segments ? (
                      <TableCell className="hidden text-right text-muted-foreground sm:table-cell">
                        {eliminatedIn(result)}
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Empty>{dict.race.noQualifying}</Empty>
          )}

          {duels.length > 0 ? (
            <div className="mt-4 flex flex-col gap-3 rounded-2xl bg-card p-4 sm:p-5">
              <h3 className="text-[17px] font-semibold">
                {dict.race.qualiDuel}
              </h3>
              <ul className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
                {duels.map((duel) => (
                  <li
                    key={duel.constructorId}
                    className="flex items-center justify-between gap-3 text-[15px]"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <TeamBar constructorId={duel.constructorId} />
                      <DriverLabel
                        driver={duel.faster.Driver}
                        season={season}
                      />
                      <span className="truncate text-[13px] text-muted-foreground">
                        {dict.home.over} {driverShortName(duel.slower.Driver)}
                      </span>
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {formatGap(duel.gap)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </TabsContent>

        <TabsContent value="pitstops">
          {pitStops.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{dict.common.driver}</TableHead>
                  <TableHead className="text-right">{dict.race.lap}</TableHead>
                  <TableHead className="text-right">{dict.race.stop}</TableHead>
                  <TableHead className="text-right">
                    {dict.race.duration}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pitStops.map((stop) => {
                  const entry = namesById.get(stop.driverId);
                  const isFastest = fastestPit === stop;

                  return (
                    <TableRow key={`${stop.driverId}-${stop.stop}`}>
                      <TableCell>
                        <span className="flex items-center gap-2.5">
                          {entry ? (
                            <TeamBar
                              constructorId={entry.Constructor.constructorId}
                            />
                          ) : null}
                          {entry ? driverName(entry.Driver) : stop.driverId}
                        </span>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {stop.lap}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {stop.stop}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-right",
                          isFastest && "font-semibold text-sys-blue",
                        )}
                      >
                        {formatDuration(stop.duration)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <Empty>{dict.race.noPitStops}</Empty>
          )}
        </TabsContent>
      </Tabs>
    </>
  );
}
