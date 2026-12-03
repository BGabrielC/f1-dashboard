"use client";

import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";

function ChartPlaceholder({ className }: { className: string }) {
  return (
    <div
      className={cn(
        "w-full animate-pulse rounded-md motion-reduce:animate-none bg-muted/40",
        className,
      )}
      aria-hidden
    />
  );
}

export const PointsProgressionChart = dynamic(
  () =>
    import("@/components/PointsProgressionChart").then(
      (module) => module.PointsProgressionChart,
    ),
  { ssr: false, loading: () => <ChartPlaceholder className="h-[320px]" /> },
);

export const TeammateCompare = dynamic(
  () =>
    import("@/components/TeammateCompare").then(
      (module) => module.TeammateCompare,
    ),
  { ssr: false, loading: () => <ChartPlaceholder className="h-[280px]" /> },
);

export const PositionChart = dynamic(
  () => import("@/components/LapCharts").then((module) => module.PositionChart),
  { ssr: false, loading: () => <ChartPlaceholder className="h-[440px]" /> },
);

export const PaceChart = dynamic(
  () => import("@/components/LapCharts").then((module) => module.PaceChart),
  { ssr: false, loading: () => <ChartPlaceholder className="h-[340px]" /> },
);
