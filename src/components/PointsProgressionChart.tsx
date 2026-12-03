"use client";

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type { ProgressionPoint } from "@/lib/standings";

export interface ProgressionSeries {
  id: string;
  name: string;
  color: string;
}

interface PointsProgressionChartProps {
  data: ProgressionPoint[];
  series: ProgressionSeries[];
}

const DASH_PATTERNS = [
  { dasharray: undefined, border: "solid" },
  { dasharray: "6 4", border: "dashed" },
  { dasharray: "2 3", border: "dotted" },
] as const;

// Teammates share a team color, so repeated colors get a dash pattern to
// avoid telling series apart by color alone.
export function dashPatterns(series: Array<{ color: string }>) {
  const seen = new Map<string, number>();

  return series.map((item) => {
    const count = seen.get(item.color) ?? 0;
    seen.set(item.color, count + 1);
    return DASH_PATTERNS[count % DASH_PATTERNS.length];
  });
}

export function PointsProgressionChart({
  data,
  series,
}: PointsProgressionChartProps) {
  const { dict } = useLocale();
  const config: ChartConfig = Object.fromEntries(
    series.map((item) => [item.id, { label: item.name, color: item.color }]),
  );
  const dashes = dashPatterns(series);
  const last = data.at(-1);
  const summary = last
    ? `${dict.charts.progressionLabel}. ${dict.common.round} ${last.round}: ${series
        .map((item) => `${item.name} ${last[item.id] ?? 0}`)
        .join(", ")}.`
    : dict.charts.progressionLabel;

  return (
    <figure className="flex flex-col gap-3">
      <div role="img" aria-label={summary}>
        <ChartContainer config={config} className="h-[320px] w-full">
          <LineChart data={data} margin={{ left: 4, right: 12, top: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="round"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => `${dict.charts.roundShort}${value}`}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={36}
              tickMargin={4}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(value) => `${dict.common.round} ${value}`}
                />
              }
            />
            {series.map((item, index) => (
              <Line
                key={item.id}
                type="monotone"
                dataKey={item.id}
                stroke={item.color}
                strokeWidth={2}
                strokeDasharray={dashes[index].dasharray}
                dot={false}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ChartContainer>
      </div>
      <figcaption>
        <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs">
          {series.map((item, index) => (
            <li key={item.id} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden
                className="w-4 shrink-0 border-t-2"
                style={{
                  borderColor: item.color,
                  borderTopStyle: dashes[index].border,
                }}
              />
              {item.name}
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}
