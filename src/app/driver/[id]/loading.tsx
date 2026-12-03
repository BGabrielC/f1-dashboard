import {
  SkeletonBackLink,
  SkeletonChartWidget,
  SkeletonGroupedSection,
  SkeletonKeynote,
  SkeletonPicker,
  SkeletonStatRow,
  SkeletonWidget,
} from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { WidgetGrid } from "@/components/Widget";

export default function Loading() {
  return (
    <div className="flex flex-col gap-12">
      <SkeletonBackLink />

      <div className="flex flex-col items-center gap-6">
        <Skeleton className="size-28 shrink-0 rounded-full" />
        <SkeletonKeynote />
        <SkeletonPicker />
      </div>

      <SkeletonStatRow count={6} />

      <WidgetGrid>
        <SkeletonChartWidget />
        <SkeletonWidget size="full" className="min-h-64" rows={3} />
      </WidgetGrid>

      <SkeletonGroupedSection rows={10} />
    </div>
  );
}
