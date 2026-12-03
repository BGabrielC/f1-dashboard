import type { CircuitLayoutShape } from "@/lib/circuitLayouts";
import { cn } from "@/lib/utils";

interface CircuitLayoutProps {
  layout: CircuitLayoutShape;
  label: string;
  strokeWidth?: number;
  className?: string;
  // Draws the track once on load (disabled with Reduce Motion).
  draw?: boolean;
  // Soft glow around the track, like a product shot on black.
  glow?: boolean;
}

export function CircuitLayout({
  layout,
  label,
  strokeWidth = 3,
  className,
  draw = false,
  glow = false,
}: CircuitLayoutProps) {
  // With vector-effect="non-scaling-stroke" Chrome measures dashes in screen
  // pixels and ignores pathLength, so when animating the stroke width is
  // converted to viewBox units (tuned for a drawing about 320 px tall).
  const [, , width, height] = layout.viewBox.split(/\s+/).map(Number);
  const drawWidth = (strokeWidth * Math.max(width, height)) / 320;

  return (
    <svg
      viewBox={layout.viewBox}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      fill="none"
      stroke="currentColor"
      strokeWidth={draw ? drawWidth : strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      overflow="visible"
      className={cn(
        "size-full",
        glow && "drop-shadow-[0_0_18px_rgb(255_255_255/0.2)]",
        className,
      )}
    >
      <path
        d={layout.d}
        vectorEffect={draw ? undefined : "non-scaling-stroke"}
        pathLength={draw ? 1 : undefined}
        className={
          draw
            ? "[stroke-dasharray:1] [stroke-dashoffset:1] animate-[track-draw_1.8s_cubic-bezier(.2,.7,.2,1)_0.15s_forwards] motion-reduce:animate-none motion-reduce:[stroke-dashoffset:0]"
            : undefined
        }
      />
    </svg>
  );
}
