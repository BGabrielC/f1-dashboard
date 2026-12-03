import {
  SkeletonChartWidget,
  SkeletonCountdown,
  SkeletonKeynote,
  SkeletonTrack,
  SkeletonWidget,
} from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { WidgetGrid } from "@/components/Widget";

export default function Loading() {
  return (
    <div className="flex flex-col gap-12">
      <SkeletonKeynote className="pt-4">
        <SkeletonTrack className="mt-10 h-[min(340px,60vw)] max-w-[420px]" />
        <SkeletonCountdown className="mt-10" />
        <Skeleton className="mt-8 h-5 w-24" />
      </SkeletonKeynote>

      <WidgetGrid>
        <SkeletonWidget size="lg" rows={5} />
        <SkeletonWidget size="lg" rows={5} />
        <SkeletonWidget size="md" />
        <SkeletonWidget />
        <SkeletonWidget />
        <SkeletonWidget size="full" rows={2} />
        <SkeletonChartWidget />
      </WidgetGrid>
    </div>
  );
}
