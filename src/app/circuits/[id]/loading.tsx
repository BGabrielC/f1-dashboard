import {
  SkeletonBackLink,
  SkeletonKeynote,
  SkeletonPicker,
  SkeletonRaceDetails,
  SkeletonTrack,
} from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="flex flex-col gap-12">
      <SkeletonBackLink />

      <SkeletonKeynote>
        <div className="mt-6">
          <SkeletonPicker />
        </div>
        <SkeletonTrack className="mt-12 h-[min(360px,70vw)] max-w-md" />
      </SkeletonKeynote>

      <section className="flex flex-col gap-6">
        <header className="flex flex-col gap-2">
          <Skeleton className="h-8 w-72 max-w-full" />
          <Skeleton className="h-4 w-56" />
        </header>
        <SkeletonRaceDetails />
      </section>
    </div>
  );
}
