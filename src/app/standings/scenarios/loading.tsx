import {
  SkeletonBackLink,
  SkeletonLargeTitle,
  SkeletonStatRow,
  SkeletonTabs,
  SkeletonTeamRows,
} from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="flex flex-col gap-6">
      <SkeletonBackLink />
      <SkeletonLargeTitle />
      <SkeletonStatRow />
      <SkeletonTabs />
      <SkeletonTeamRows />
    </div>
  );
}
