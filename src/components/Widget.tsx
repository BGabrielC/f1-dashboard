import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Home screen style widgets: small (1×1), medium (2×1) and large (2×2). The
// title uses a system color to tell widgets apart.

const TINTS = {
  red: "text-sys-red",
  blue: "text-sys-blue",
  green: "text-sys-green",
  purple: "text-sys-purple",
  yellow: "text-sys-yellow",
  orange: "text-sys-orange",
  plain: "text-muted-foreground",
} as const;

export const WIDGET_SIZES = {
  sm: "col-span-1",
  md: "col-span-2",
  lg: "col-span-2 row-span-2",
  full: "col-span-2 md:col-span-4",
} as const;

interface WidgetProps {
  title: ReactNode;
  tint?: keyof typeof TINTS;
  size?: keyof typeof WIDGET_SIZES;
  href?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function Widget({
  title,
  tint = "plain",
  size = "sm",
  href,
  action,
  className,
  children,
}: WidgetProps) {
  const classes = cn(
    "flex min-w-0 flex-col gap-2 overflow-hidden rounded-2xl bg-card p-4 font-rounded",
    WIDGET_SIZES[size],
    href && "transition-colors hover:bg-[#232326]",
    className,
  );
  const header = (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className={cn("text-[15px] font-bold", TINTS[tint])}>{title}</h2>
      {action}
    </div>
  );

  return href ? (
    <Link href={href} className={classes}>
      {header}
      {children}
    </Link>
  ) : (
    <section className={classes}>
      {header}
      {children}
    </section>
  );
}

export function WidgetGrid({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "grid auto-rows-[minmax(150px,auto)] grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4",
        className,
      )}
    >
      {children}
    </div>
  );
}

// Large rounded figure with an optional smaller unit.
export function WidgetValue({
  value,
  unit,
  className,
}: {
  value: ReactNode;
  unit?: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "mt-auto text-[40px] leading-none font-extrabold tabular-nums",
        className,
      )}
    >
      {value}
      {unit ? (
        <span className="ml-0.5 text-[17px] font-bold text-muted-foreground">
          {unit}
        </span>
      ) : null}
    </p>
  );
}
