import type { CSSProperties, ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { WIDGET_SIZES, WidgetGrid } from "@/components/Widget";
import { cn } from "@/lib/utils";

// Loading placeholders that mirror the real layouts: same containers, same
// row heights and the same grid, so nothing jumps when the content arrives.

function range(length: number): number[] {
  return Array.from({ length }, (_, index) => index);
}

// iOS back button (44 pt tall).
export function SkeletonBackLink() {
  return (
    <div className="flex min-h-11 items-center">
      <Skeleton className="h-5 w-24" />
    </div>
  );
}

// Season selector: label plus a rounded field.
export function SkeletonPicker() {
  return (
    <div className="flex items-center gap-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-9 w-24 rounded-lg pointer-coarse:h-11" />
    </div>
  );
}

// Large title with subtitle and, optionally, the season picker on the right.
export function SkeletonLargeTitle({ action = true }: { action?: boolean }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-4 w-44" />
      </div>
      {action ? <SkeletonPicker /> : null}
    </div>
  );
}

// Centered Keynote header: eyebrow, serif headline and subtitle. Extra
// content (track, picker, countdown) goes in as children.
export function SkeletonKeynote({
  eyebrow = true,
  subtitle = true,
  className,
  children,
}: {
  eyebrow?: boolean;
  subtitle?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col items-center", className)}>
      {eyebrow ? <Skeleton className="h-5 w-40" /> : null}
      <Skeleton className="my-2 h-[clamp(36px,7vw,72px)] w-[min(100%,40rem)] rounded-xl" />
      {subtitle ? <Skeleton className="mt-2 h-5 w-72 max-w-full" /> : null}
      {children}
    </div>
  );
}

// Circuit drawing area.
export function SkeletonTrack({ className }: { className?: string }) {
  return <Skeleton className={cn("w-full rounded-[40px]", className)} />;
}

// Countdown: four large figures with their unit underneath.
export function SkeletonCountdown({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex justify-center gap-[clamp(20px,5vw,56px)]",
        className,
      )}
    >
      {range(4).map((item) => (
        <div key={item} className="flex flex-col items-center">
          <Skeleton className="h-[clamp(40px,6vw,64px)] w-[clamp(40px,6vw,64px)]" />
          <Skeleton className="mt-2 h-4 w-10" />
        </div>
      ))}
    </div>
  );
}

// Home screen widget with the same sizes and padding as `Widget`.
export function SkeletonWidget({
  size = "sm",
  rows = 0,
  className,
  children,
}: {
  size?: keyof typeof WIDGET_SIZES;
  rows?: number;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-2 overflow-hidden rounded-2xl bg-card p-4",
        WIDGET_SIZES[size],
        className,
      )}
    >
      <Skeleton className="h-4 w-32" />
      {children}
      {rows > 0 ? (
        <div className="mt-1 flex flex-col gap-3.5">
          {range(rows).map((row) => (
            <Skeleton key={row} className="h-4 w-full" />
          ))}
        </div>
      ) : null}
      {!children && rows === 0 ? (
        <Skeleton className="mt-auto h-10 w-24" />
      ) : null}
    </div>
  );
}

// Widget with a chart inside.
export function SkeletonChartWidget({ className }: { className?: string }) {
  return (
    <SkeletonWidget size="full" className={className}>
      <Skeleton className="h-[280px] w-full" />
    </SkeletonWidget>
  );
}

// Segmented control (tabs).
export function SkeletonTabs() {
  return (
    <Skeleton className="h-9 w-full rounded-[9px] pointer-coarse:h-11 sm:w-80" />
  );
}

// Team-tinted rows (Apple Sports style).
export function SkeletonTeamRows({ rows = 10 }: { rows?: number }) {
  return (
    <ol className="flex flex-col gap-2">
      {range(rows).map((row) => (
        <li
          key={row}
          className="grid min-h-16 grid-cols-[44px_1fr_auto] items-center gap-3 rounded-2xl bg-card pr-4"
        >
          <Skeleton className="mx-auto h-6 w-6" />
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-40 max-w-full" />
            <Skeleton className="h-3 w-28 max-w-full" />
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <Skeleton className="h-6 w-14" />
            <Skeleton className="h-3 w-10" />
          </div>
        </li>
      ))}
    </ol>
  );
}

// Inset grouped list: small caption on top and rounded rows with separators.
export function SkeletonGroupedSection({
  rows = 5,
  title = true,
  className,
}: {
  rows?: number;
  title?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col", className)}>
      {title ? <Skeleton className="mx-4 mb-1.5 h-3.5 w-28" /> : null}
      <div className="overflow-hidden rounded-xl bg-card">
        {range(rows).map((row) => (
          <div
            key={row}
            className="inset-separator flex min-h-11 items-center gap-3 px-4 py-2.5"
            style={{ "--separator-inset": "60px" } as CSSProperties}
          >
            <Skeleton className="h-8 w-9 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-48 max-w-full" />
              <Skeleton className="h-3.5 w-32 max-w-full" />
            </div>
            <Skeleton className="hidden h-4 w-24 sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

// Row of large figures with their label underneath.
export function SkeletonStatRow({
  count = 6,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-3 gap-x-4 gap-y-8 text-center sm:grid-cols-6",
        className,
      )}
    >
      {range(count).map((item) => (
        <div key={item} className="flex flex-col items-center gap-2">
          <Skeleton className="h-[clamp(32px,5vw,48px)] w-16" />
          <Skeleton className="h-4 w-14" />
        </div>
      ))}
    </div>
  );
}

// Table inside a rounded container, like ui/table.
export function SkeletonTable({
  rows = 8,
  cols = 5,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-xl bg-card p-4">
      <div className="flex gap-4 border-b-[0.5px] border-border pb-3">
        {range(cols).map((col) => (
          <Skeleton key={col} className="h-3.5 flex-1" />
        ))}
      </div>
      {range(rows).map((row) => (
        <div key={row} className="flex gap-4">
          {range(cols).map((col) => (
            <Skeleton key={col} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

// Race details: three summary widgets plus tabs and the results table.
export function SkeletonRaceDetails({ rows = 10 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-6">
      <WidgetGrid className="auto-rows-[minmax(132px,auto)] md:grid-cols-3">
        <SkeletonWidget />
        <SkeletonWidget />
        <SkeletonWidget className="col-span-2 md:col-span-1" />
      </WidgetGrid>
      <div className="flex flex-col gap-4">
        <SkeletonTabs />
        <SkeletonTable rows={rows} cols={5} />
      </div>
    </div>
  );
}

// Generic card, used by the streamed sections.
export function SkeletonCard({
  rows = 3,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div
      className={cn("flex flex-col gap-3 rounded-2xl bg-card p-4", className)}
    >
      <Skeleton className="h-5 w-40" />
      {range(rows).map((row) => (
        <Skeleton key={row} className="h-4 w-full" />
      ))}
    </div>
  );
}

export function SkeletonChart({ className }: { className?: string }) {
  return (
    <div
      className={cn("flex flex-col gap-3 rounded-2xl bg-card p-4", className)}
    >
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-4 w-56" />
      <Skeleton className="h-[280px] w-full" />
    </div>
  );
}
