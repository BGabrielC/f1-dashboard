import { SkeletonLargeTitle, SkeletonTrack } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="flex flex-col gap-6">
      <SkeletonLargeTitle />
      <Skeleton className="h-6 w-28" />
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 12 }, (_, index) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
            key={index}
            className="flex h-full flex-col gap-3 rounded-2xl bg-card p-4"
          >
            <Skeleton className="h-4 w-12" />
            <SkeletonTrack className="mx-auto h-28 max-w-24 rounded-2xl" />
            <div className="mt-auto flex flex-col gap-1.5">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-3.5 w-3/4" />
              <Skeleton className="h-3.5 w-24" />
            </div>
            <Skeleton className="mt-1 h-4 w-3/4" />
          </li>
        ))}
      </ul>
    </div>
  );
}
