import { RaceInsightsView } from "@/components/RaceInsightsView";
import { SkeletonCard, SkeletonWidget } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { WidgetGrid } from "@/components/Widget";
import type { JolpicaResult } from "@/lib/jolpica";
import { getRaceInsights } from "@/lib/openf1";

interface RaceInsightsProps {
  season: number;
  date: string;
  results: JolpicaResult[];
}

// Race analysis from OpenF1. Without data (before 2023, race not run yet or
// API down) nothing is rendered and the page stays as it was.
export async function RaceInsights({
  season,
  date,
  results,
}: RaceInsightsProps) {
  const data = await getRaceInsights(season, date);

  if (!data) {
    return null;
  }

  return <RaceInsightsView data={data} results={results} />;
}

export function RaceInsightsSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden>
      <Skeleton className="h-8 w-56" />
      <WidgetGrid className="auto-rows-[minmax(140px,auto)] md:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
          <SkeletonWidget key={index} />
        ))}
      </WidgetGrid>
      <SkeletonCard rows={6} />
    </div>
  );
}
