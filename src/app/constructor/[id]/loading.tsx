import {
  SkeletonBackLink,
  SkeletonGroupedSection,
  SkeletonKeynote,
  SkeletonPicker,
  SkeletonStatRow,
  SkeletonTeamRows,
} from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="flex flex-col gap-12">
      <SkeletonBackLink />

      <div className="flex flex-col items-center gap-6">
        <Skeleton className="size-28 shrink-0 rounded-full" />
        <SkeletonKeynote />
        <SkeletonPicker />
      </div>

      <SkeletonStatRow count={3} className="sm:grid-cols-3" />

      <section className="flex flex-col gap-2">
        <Skeleton className="mx-4 mb-1 h-3.5 w-20" />
        <SkeletonTeamRows rows={2} />
      </section>

      <SkeletonGroupedSection rows={10} />
    </div>
  );
}
