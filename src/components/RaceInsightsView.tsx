"use client";

import type { ReactNode } from "react";
import type { LapChartDriver } from "@/components/LapCharts";
import { PaceChart, PositionChart } from "@/components/LazyCharts";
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
import { driverName } from "@/lib/format";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type { JolpicaResult } from "@/lib/jolpica";
import {
  driverKey,
  type RaceControlKind,
  type RaceInsightsData,
} from "@/lib/raceInsights";
import { constructorColor } from "@/lib/teamColors";
import { cn } from "@/lib/utils";

interface RaceInsightsViewProps {
  data: RaceInsightsData;
  results: JolpicaResult[];
}

interface DriverMeta extends LapChartDriver {
  number: number;
  team: string;
}

// Pirelli compound colors, with the initial written on top so color is not
// the only cue.
const COMPOUNDS: Record<
  string,
  { color: string; text: string; short: string }
> = {
  SOFT: { color: "#e8322c", text: "#ffffff", short: "S" },
  MEDIUM: { color: "#ffd426", text: "#000000", short: "M" },
  HARD: { color: "#f2f2f7", text: "#000000", short: "H" },
  INTERMEDIATE: { color: "#30db5b", text: "#000000", short: "I" },
  WET: { color: "#409cff", text: "#000000", short: "W" },
  UNKNOWN: { color: "#636366", text: "#ffffff", short: "?" },
};

const KIND_COLORS: Record<RaceControlKind, string> = {
  safetyCar: "bg-sys-yellow",
  virtualSafetyCar: "bg-sys-yellow",
  redFlag: "bg-sys-red",
  penalty: "bg-sys-orange",
  investigation: "bg-sys-blue",
};

function titleCase(value: string): string {
  return value
    .toLowerCase()
    .replace(/(^|[\s-])\p{L}/gu, (match) => match.toUpperCase());
}

function seconds(value: number | null): string {
  return value === null ? "–" : value.toFixed(3);
}

function lapTime(value: number | null): string {
  if (value === null) {
    return "–";
  }

  const minutes = Math.floor(value / 60);
  return `${minutes}:${(value - minutes * 60).toFixed(3).padStart(6, "0")}`;
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-card p-4 sm:p-5">
      <div>
        <h3 className="text-[17px] font-semibold">{title}</h3>
        <p className="text-[13px] text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}

export function RaceInsightsView({ data, results }: RaceInsightsViewProps) {
  const { dict } = useLocale();
  const t = dict.insights;

  const openf1 = new Map(data.drivers.map((d) => [d.driver_number, d]));
  const jolpica = new Map(
    results
      .filter((result) => result.number)
      .map((result) => [Number(result.number), result]),
  );

  const meta = (number: number): DriverMeta => {
    const result = jolpica.get(number);
    const driver = openf1.get(number);

    return {
      number,
      key: driverKey(number),
      acronym: driver?.name_acronym ?? result?.Driver.code ?? `#${number}`,
      name: result
        ? driverName(result.Driver)
        : driver
          ? titleCase(driver.full_name)
          : `#${number}`,
      color: result
        ? constructorColor(result.Constructor.constructorId)
        : driver?.team_colour
          ? `#${driver.team_colour}`
          : "#8e8e93",
      team: result?.Constructor.name ?? driver?.team_name ?? "",
    };
  };

  // Jolpica finishing order; drivers only present in OpenF1 go last.
  const order = [
    ...results
      .map((result) => Number(result.number))
      .filter((number) => Number.isFinite(number) && openf1.has(number)),
  ];
  for (const driver of data.drivers) {
    if (!order.includes(driver.driver_number)) {
      order.push(driver.driver_number);
    }
  }
  const drivers = order.map(meta);
  const strategyByNumber = new Map(
    data.strategy.map((entry) => [entry.number, entry.stints]),
  );
  const sectorsByNumber = new Map(
    data.sectors.map((entry) => [entry.number, entry]),
  );
  const paceDrivers = data.paceDrivers.map(meta);
  const lastPositions = data.positions.at(-1);
  const usedCompounds = [
    ...new Set(
      data.strategy.flatMap((entry) =>
        entry.stints.map((stint) => stint.compound),
      ),
    ),
  ].filter((compound) => COMPOUNDS[compound]);
  const lapTicks = [1, 10, 20, 30, 40, 50, 60, 70, 80].filter(
    (lap) => lap <= data.totalLaps,
  );

  const { safetyCars, virtualSafetyCars, redFlags } = data.neutralizations;
  const neutralizationItems = [
    safetyCars ? `${safetyCars} × ${t.safetyCar}` : null,
    virtualSafetyCars ? `${virtualSafetyCars} × ${t.virtualSafetyCar}` : null,
    redFlags ? `${redFlags} × ${t.redFlag}` : null,
  ].filter(Boolean);
  const topStop = data.fastestStops[0];

  return (
    <section id="race-analysis" className="flex scroll-mt-20 flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h2 className="font-heading text-[28px] leading-tight font-bold">
          {t.title}
        </h2>
        <p className="text-[15px] text-muted-foreground">{t.description}</p>
      </header>

      <WidgetGrid className="auto-rows-[minmax(140px,auto)] md:grid-cols-3 lg:grid-cols-5">
        {data.weather ? (
          <Widget tint="blue" title={t.weather}>
            <p className="text-[13px] font-semibold text-muted-foreground">
              {t.air} {data.weather.airMin}–{data.weather.airMax} °C
            </p>
            <WidgetValue
              value={`${Math.round(data.weather.trackMax)}°`}
              unit={` ${t.track}`}
              className="text-[34px]"
            />
            <p className="text-[13px] font-semibold text-muted-foreground">
              {data.weather.rain ? t.rain : t.dry}
            </p>
          </Widget>
        ) : null}

        <Widget tint="green" title={t.overtakes}>
          {data.overtakes.leader ? (
            <p className="truncate text-[13px] font-semibold text-muted-foreground">
              {t.mostOvertakes}: {meta(data.overtakes.leader.number).name} (
              {data.overtakes.leader.count})
            </p>
          ) : null}
          <WidgetValue value={data.overtakes.total} className="text-[34px]" />
        </Widget>

        <Widget tint="yellow" title={t.neutralizations}>
          {neutralizationItems.length > 0 ? (
            <ul className="mt-auto flex flex-col text-[15px] font-bold">
              {neutralizationItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : (
            <WidgetValue value={t.none} className="text-[26px]" />
          )}
        </Widget>

        {data.topSpeed ? (
          <Widget tint="red" title={t.topSpeed}>
            <p className="truncate text-[13px] font-semibold text-muted-foreground">
              {meta(data.topSpeed.number).name}
            </p>
            <WidgetValue
              value={data.topSpeed.speed}
              unit=" km/h"
              className="text-[34px]"
            />
          </Widget>
        ) : null}

        {topStop ? (
          <Widget tint="purple" title={t.fastestStop}>
            <p className="truncate text-[13px] font-semibold text-muted-foreground">
              {meta(topStop.number).team}, {t.lap.toLowerCase()} {topStop.lap}
            </p>
            <WidgetValue
              value={topStop.duration.toFixed(1)}
              unit={` s ${t.stationary}`}
              className="text-[34px]"
            />
          </Widget>
        ) : null}
      </WidgetGrid>

      <Tabs defaultValue="strategy" className="gap-4">
        <TabsList>
          <TabsTrigger value="strategy">{t.strategy}</TabsTrigger>
          <TabsTrigger value="positions">{t.positions}</TabsTrigger>
          <TabsTrigger value="pace">{t.pace}</TabsTrigger>
          <TabsTrigger value="sectors">{t.sectors}</TabsTrigger>
          <TabsTrigger value="control">{t.raceControl}</TabsTrigger>
          <TabsTrigger value="radio">{t.radio}</TabsTrigger>
        </TabsList>

        <TabsContent value="strategy">
          <Section title={t.strategy} description={t.strategyDescription}>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
              {usedCompounds.map((compound) => (
                <li key={compound} className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden
                    className="grid size-4 place-items-center rounded-full text-[10px] font-bold"
                    style={{
                      backgroundColor: COMPOUNDS[compound].color,
                      color: COMPOUNDS[compound].text,
                    }}
                  >
                    {COMPOUNDS[compound].short}
                  </span>
                  {t.compounds[compound] ?? compound}
                </li>
              ))}
            </ul>

            <ol className="flex flex-col gap-1.5">
              {drivers.map((driver) => {
                const stints = strategyByNumber.get(driver.number) ?? [];

                return (
                  <li
                    key={driver.key}
                    className="grid grid-cols-[44px_1fr] items-center gap-2"
                  >
                    <span className="flex items-center gap-1.5 text-[13px] font-semibold">
                      <span
                        aria-hidden
                        className="h-4 w-1 rounded-full"
                        style={{ backgroundColor: driver.color }}
                      />
                      {driver.acronym}
                    </span>
                    <span className="sr-only">
                      {driver.name}:{" "}
                      {stints
                        .map(
                          (stint) =>
                            `${t.compounds[stint.compound] ?? stint.compound} ${stint.lapStart}–${stint.lapEnd}`,
                        )
                        .join(", ")}
                    </span>
                    <span
                      aria-hidden
                      className="relative h-6 overflow-hidden rounded-md bg-elevated"
                    >
                      {stints.map((stint) => {
                        const style =
                          COMPOUNDS[stint.compound] ?? COMPOUNDS.UNKNOWN;
                        const left =
                          ((stint.lapStart - 1) / data.totalLaps) * 100;
                        const width =
                          ((stint.lapEnd - stint.lapStart + 1) /
                            data.totalLaps) *
                          100;

                        return (
                          <span
                            key={`${stint.lapStart}-${stint.compound}`}
                            title={`${t.compounds[stint.compound] ?? stint.compound}: ${t.lap.toLowerCase()} ${stint.lapStart}–${stint.lapEnd}`}
                            className="absolute inset-y-0 flex items-center justify-center border-r-2 border-card text-[11px] font-bold"
                            style={{
                              left: `${left}%`,
                              width: `${width}%`,
                              backgroundColor: style.color,
                              color: style.text,
                            }}
                          >
                            {width > 4 ? style.short : ""}
                          </span>
                        );
                      })}
                    </span>
                  </li>
                );
              })}
            </ol>

            <div
              aria-hidden
              className="relative ml-[52px] h-4 text-[11px] text-muted-foreground"
            >
              {lapTicks.map((lap) => (
                <span
                  key={lap}
                  className="absolute -translate-x-1/2 tabular-nums"
                  style={{
                    left: `${((lap - 0.5) / data.totalLaps) * 100}%`,
                  }}
                >
                  {lap}
                </span>
              ))}
            </div>
          </Section>
        </TabsContent>

        <TabsContent value="positions">
          <Section title={t.positions} description={t.positionsDescription}>
            <PositionChart
              data={data.positions}
              drivers={drivers}
              summary={`${t.positionsDescription} ${t.lap} ${lastPositions?.lap ?? ""}: ${drivers
                .slice(0, 5)
                .map(
                  (driver) =>
                    `${driver.acronym} P${lastPositions?.[driver.key] ?? "–"}`,
                )
                .join(", ")}.`}
            />
          </Section>
        </TabsContent>

        <TabsContent value="pace">
          <Section title={t.pace} description={t.paceDescription}>
            <PaceChart
              data={data.pace}
              drivers={paceDrivers}
              summary={`${t.paceDescription} ${paceDrivers
                .map((driver) => driver.name)
                .join(", ")}.`}
            />
          </Section>
        </TabsContent>

        <TabsContent value="sectors">
          <div className="flex flex-col gap-2">
            <p className="mx-4 text-[13px] text-muted-foreground">
              {t.sectorsDescription}
            </p>
            <Table className="text-[14px] sm:text-[15px] [&_td]:px-1.5 [&_td]:first:pl-3 [&_td]:last:pr-3 [&_th]:px-1.5 [&_th]:first:pl-3 [&_th]:last:pr-3 sm:[&_td]:px-3 sm:[&_td]:first:pl-4 sm:[&_td]:last:pr-4 sm:[&_th]:px-3 sm:[&_th]:first:pl-4 sm:[&_th]:last:pr-4">
              <TableHeader>
                <TableRow>
                  <TableHead>{dict.common.driver}</TableHead>
                  <TableHead className="text-right">S1</TableHead>
                  <TableHead className="text-right">S2</TableHead>
                  <TableHead className="text-right">S3</TableHead>
                  <TableHead className="text-right">
                    <span className="sm:hidden">{t.idealShort}</span>
                    <span className="hidden sm:inline">{t.ideal}</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {drivers.map((driver) => {
                  const entry = sectorsByNumber.get(driver.number);

                  if (!entry) {
                    return null;
                  }

                  const cell = (value: number | null, best: number | null) =>
                    cn(
                      "text-right",
                      value !== null && value === best
                        ? "font-bold text-sys-purple"
                        : "text-muted-foreground",
                    );

                  return (
                    <TableRow key={driver.key}>
                      <TableCell>
                        <span className="flex items-center gap-2.5">
                          <span
                            aria-hidden
                            className="h-5 w-1 shrink-0 rounded-full"
                            style={{ backgroundColor: driver.color }}
                          />
                          <span className="sm:hidden">{driver.acronym}</span>
                          <span className="hidden sm:inline">
                            {driver.name}
                          </span>
                        </span>
                      </TableCell>
                      <TableCell
                        className={cell(entry.s1, data.bestSectors.s1)}
                      >
                        {seconds(entry.s1)}
                      </TableCell>
                      <TableCell
                        className={cell(entry.s2, data.bestSectors.s2)}
                      >
                        {seconds(entry.s2)}
                      </TableCell>
                      <TableCell
                        className={cell(entry.s3, data.bestSectors.s3)}
                      >
                        {seconds(entry.s3)}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {lapTime(entry.ideal)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="control">
          {data.raceControl.length > 0 ? (
            <ol className="overflow-hidden rounded-xl bg-card">
              {data.raceControl.map((entry, index) => (
                <li
                  // biome-ignore lint/suspicious/noArrayIndexKey: messages can repeat
                  key={index}
                  className="inset-separator grid grid-cols-[52px_1fr] gap-3 px-4 py-3 [--separator-inset:68px]"
                >
                  <span className="font-rounded text-[15px] font-bold text-muted-foreground tabular-nums">
                    {entry.lap ? `${t.lap.charAt(0)}${entry.lap}` : "–"}
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="flex items-center gap-2 text-[15px] font-semibold">
                      <span
                        aria-hidden
                        className={cn(
                          "size-2.5 shrink-0 rounded-full",
                          KIND_COLORS[entry.kind],
                        )}
                      />
                      {t.kinds[entry.kind]}
                    </span>
                    <span className="text-[13px] break-words text-muted-foreground">
                      {entry.message}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="rounded-xl bg-card px-4 py-10 text-center text-[15px] text-muted-foreground">
              {t.raceControlEmpty}
            </p>
          )}
        </TabsContent>

        <TabsContent value="radio">
          {data.radio.length > 0 ? (
            <ol className="overflow-hidden rounded-xl bg-card">
              {data.radio.map((entry) => {
                const driver = meta(entry.number);

                return (
                  <li
                    key={entry.url}
                    className="inset-separator flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4"
                  >
                    <span className="flex min-w-0 flex-1 items-center gap-3">
                      <span
                        aria-hidden
                        className="h-8 w-1 shrink-0 rounded-full"
                        style={{ backgroundColor: driver.color }}
                      />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-[17px]">
                          {driver.name}
                        </span>
                        <span className="text-[13px] text-muted-foreground">
                          {entry.lap ? `${t.lap} ${entry.lap}` : t.beforeStart}
                        </span>
                      </span>
                    </span>
                    {/* biome-ignore lint/a11y/useMediaCaption: F1 publishes no transcripts */}
                    <audio
                      controls
                      preload="none"
                      src={entry.url}
                      aria-label={`${t.radio}: ${driver.name}`}
                      className="h-10 w-full sm:w-72"
                    />
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="rounded-xl bg-card px-4 py-10 text-center text-[15px] text-muted-foreground">
              {t.radioEmpty}
            </p>
          )}
        </TabsContent>
      </Tabs>

      <p className="text-[13px] text-muted-foreground">{t.credit}</p>
    </section>
  );
}
