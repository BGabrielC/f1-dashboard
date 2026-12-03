"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import type { ProgressionSeries } from "@/components/PointsProgressionChart";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type { ProgressionPoint } from "@/lib/standings";

interface TeammateCompareProps {
  data: ProgressionPoint[];
  series: ProgressionSeries[];
}

export function TeammateCompare({ data, series }: TeammateCompareProps) {
  const { dict } = useLocale();
  const config: ChartConfig = Object.fromEntries(
    series.map((item) => [item.id, { label: item.name, color: item.color }]),
  );
  const summary = `${dict.charts.compareLabel}. ${series
    .map(
      (item) =>
        `${item.name} ${data.reduce((sum, point) => sum + (point[item.id] ?? 0), 0)} ${dict.common.points.toLowerCase()}`,
    )
    .join(", ")}.`;

  return (
    <div role="img" aria-label={summary}>
      <ChartContainer config={config} className="h-[280px] w-full">
        <BarChart data={data} margin={{ left: 4, right: 12, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="round"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tickFormatter={(value) => `${dict.charts.roundShort}${value}`}
          />
          <YAxis tickLine={false} axisLine={false} width={32} tickMargin={4} />
          <ChartTooltip
            content={
              <ChartTooltipContent
                labelFormatter={(value) => `${dict.common.round} ${value}`}
              />
            }
          />
          <ChartLegend content={<ChartLegendContent />} />
          {series.map((item) => (
            <Bar
              key={item.id}
              dataKey={item.id}
              fill={item.color}
              radius={[3, 3, 0, 0]}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ChartContainer>
    </div>
  );
}
