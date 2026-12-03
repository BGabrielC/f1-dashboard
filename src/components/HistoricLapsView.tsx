"use client";

import type { LapChartDriver } from "@/components/LapCharts";
import { PositionChart } from "@/components/LazyCharts";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type { LapSeries } from "@/lib/raceInsights";

interface HistoricLapsViewProps {
  data: LapSeries;
  drivers: LapChartDriver[];
}

export function HistoricLapsView({ data, drivers }: HistoricLapsViewProps) {
  const { dict } = useLocale();
  const t = dict.lapChart;
  const last = data.at(-1);

  const summary = `${t.description} ${t.lap} ${last?.lap ?? ""}: ${drivers
    .slice(0, 5)
    .map((driver) => `${driver.acronym} P${last?.[driver.key] ?? "–"}`)
    .join(", ")}.`;

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h2 className="font-heading text-[28px] leading-tight font-bold">
          {t.title}
        </h2>
        <p className="text-[15px] text-muted-foreground">{t.description}</p>
      </header>

      <PositionChart data={data} drivers={drivers} summary={summary} />

      <p className="text-center text-[13px] text-muted-foreground">
        {t.credit}
      </p>
    </section>
  );
}
