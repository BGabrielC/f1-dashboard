import {
  SkeletonChart,
  SkeletonLargeTitle,
  SkeletonTabs,
  SkeletonTeamRows,
} from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="flex flex-col gap-6">
      <SkeletonLargeTitle />
      <div className="flex flex-col gap-4">
        <SkeletonTabs />
        <SkeletonTeamRows rows={10} />
      </div>
      <SkeletonChart />
    </div>
  );
}
