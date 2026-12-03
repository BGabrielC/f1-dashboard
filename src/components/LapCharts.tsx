"use client";

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { dashPatterns } from "@/components/PointsProgressionChart";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type { LapSeries } from "@/lib/raceInsights";

export interface LapChartDriver {
  key: string;
  acronym: string;
  name: string;
  color: string;
}

interface LapChartProps {
  data: LapSeries;
  drivers: LapChartDriver[];
  summary: string;
}

function lapTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = (seconds - minutes * 60).toFixed(3).padStart(6, "0");
  return `${minutes}:${rest}`;
}

// Round tick values (every 0.5, 1 or 2 s depending on the spread) so the
// axis reads 1:14, 1:15, 1:16 instead of arbitrary offsets.
export function paceTicks(values: number[]): number[] {
  if (values.length === 0) {
    return [];
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const spread = max - min;
  const step = spread > 8 ? 2 : spread > 3 ? 1 : 0.5;
  const ticks: number[] = [];

  for (
    let tick = Math.floor(min / step) * step;
    tick <= Math.ceil(max / step) * step + 1e-9;
    tick += step
  ) {
    ticks.push(Math.round(tick * 10) / 10);
  }

  return ticks;
}

function tickLabel(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  const text = Number.isInteger(rest) ? String(rest) : rest.toFixed(1);
  return `${minutes}:${text.padStart(Number.isInteger(rest) ? 2 : 4, "0")}`;
}

function Legend({
  drivers,
  dashes,
}: {
  drivers: LapChartDriver[];
  dashes: ReturnType<typeof dashPatterns>;
}) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[12px]">
      {drivers.map((driver, index) => (
        <li key={driver.key} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className="w-4 shrink-0 border-t-2"
            style={{
              borderColor: driver.color,
              borderTopStyle: dashes[index].border,
            }}
          />
          {driver.acronym}
        </li>
      ))}
    </ul>
  );
}

function chartConfig(drivers: LapChartDriver[]): ChartConfig {
  return Object.fromEntries(
    drivers.map((driver) => [
      driver.key,
      { label: driver.name, color: driver.color },
    ]),
  );
}

// Position at the end of each lap: the axis runs from P1 (top) downwards.
export function PositionChart({ data, drivers, summary }: LapChartProps) {
  const { dict } = useLocale();
  const dashes = dashPatterns(drivers);
  const maxPosition = Math.max(drivers.length, 1);

  return (
    <figure className="flex flex-col gap-3">
      <div role="img" aria-label={summary}>
        <ChartContainer
          config={chartConfig(drivers)}
          className="h-[440px] w-full"
        >
          <LineChart data={data} margin={{ left: 0, right: 12, top: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="lap"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={24}
            />
            <YAxis
              reversed
              domain={[1, maxPosition]}
              ticks={[1, 5, 10, 15, 20].filter((tick) => tick <= maxPosition)}
              tickFormatter={(value) => `P${value}`}
              tickLine={false}
              axisLine={false}
              width={36}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(value) => `${dict.insights.lap} ${value}`}
                  formatter={(value, name, item) => (
                    <span className="flex w-full justify-between gap-3">
                      <span className="flex items-center gap-1.5">
                        <span
                          aria-hidden
                          className="size-2 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {drivers.find((driver) => driver.key === name)
                          ?.acronym ?? name}
                      </span>
                      <span className="font-semibold tabular-nums">
                        P{value}
                      </span>
                    </span>
                  )}
                  itemSorter={(item) => Number(item.value)}
                />
              }
            />
            {drivers.map((driver, index) => (
              <Line
                key={driver.key}
                type="linear"
                dataKey={driver.key}
                stroke={driver.color}
                strokeWidth={1.75}
                strokeDasharray={dashes[index].dasharray}
                dot={false}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ChartContainer>
      </div>
      <figcaption>
        <Legend drivers={drivers} dashes={dashes} />
      </figcaption>
    </figure>
  );
}

// Lap times in m:ss.
export function PaceChart({ data, drivers, summary }: LapChartProps) {
  const { dict } = useLocale();
  const dashes = dashPatterns(drivers);
  const ticks = paceTicks(
    data.flatMap((point) =>
      drivers
        .map((driver) => point[driver.key])
        .filter((value): value is number => typeof value === "number"),
    ),
  );

  return (
    <figure className="flex flex-col gap-3">
      <div role="img" aria-label={summary}>
        <ChartContainer
          config={chartConfig(drivers)}
          className="h-[340px] w-full"
        >
          <LineChart data={data} margin={{ left: 4, right: 12, top: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="lap"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={24}
            />
            <YAxis
              domain={
                ticks.length > 0
                  ? [ticks[0], ticks[ticks.length - 1]]
                  : ["auto", "auto"]
              }
              ticks={ticks}
              tickFormatter={(value) => tickLabel(Number(value))}
              tickLine={false}
              axisLine={false}
              width={52}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(value) => `${dict.insights.lap} ${value}`}
                  formatter={(value, name, item) => (
                    <span className="flex w-full justify-between gap-3">
                      <span className="flex items-center gap-1.5">
                        <span
                          aria-hidden
                          className="size-2 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {drivers.find((driver) => driver.key === name)
                          ?.acronym ?? name}
                      </span>
                      <span className="font-semibold tabular-nums">
                        {lapTime(Number(value))}
                      </span>
                    </span>
                  )}
                />
              }
            />
            {drivers.map((driver, index) => (
              <Line
                key={driver.key}
                type="linear"
                dataKey={driver.key}
                stroke={driver.color}
                strokeWidth={2}
                strokeDasharray={dashes[index].dasharray}
                dot={{ r: 1.5, fill: driver.color, strokeWidth: 0 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ChartContainer>
      </div>
      <figcaption>
        <Legend drivers={drivers} dashes={dashes} />
      </figcaption>
    </figure>
  );
}
