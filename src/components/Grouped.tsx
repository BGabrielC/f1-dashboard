import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ChevronRight } from "@/components/icons";
import { cn } from "@/lib/utils";

// Inset grouped lists with rounded corners, like Settings or Health.

interface GroupedSectionProps {
  title?: ReactNode;
  footer?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function GroupedSection({
  title,
  footer,
  className,
  children,
}: GroupedSectionProps) {
  return (
    <section className={cn("flex flex-col", className)}>
      {title ? (
        <h2 className="mx-4 mb-1.5 text-[13px] text-muted-foreground">
          {title}
        </h2>
      ) : null}
      <div className="overflow-hidden rounded-xl bg-card">{children}</div>
      {footer ? (
        <p className="mx-4 mt-1.5 text-[13px] text-muted-foreground">
          {footer}
        </p>
      ) : null}
    </section>
  );
}

interface GroupedRowProps {
  href?: string;
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  // Separator inset: lines up with the text when there is a leading element.
  inset?: number;
  className?: string;
}

export function GroupedRow({
  href,
  leading,
  title,
  subtitle,
  trailing,
  inset,
  className,
}: GroupedRowProps) {
  const content = (
    <>
      {leading ? (
        <span className="flex shrink-0 items-center">{leading}</span>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate">{title}</span>
        {subtitle ? (
          <span className="truncate text-[15px] text-muted-foreground">
            {subtitle}
          </span>
        ) : null}
      </span>
      {trailing ? (
        <span className="flex shrink-0 items-center gap-2 text-right text-muted-foreground tabular-nums">
          {trailing}
        </span>
      ) : null}
      {href ? (
        <ChevronRight className="size-3.5 text-[rgb(235_235_245/0.3)]" />
      ) : null}
    </>
  );

  const classes = cn(
    "inset-separator flex min-h-11 items-center gap-3 px-4 py-2.5",
    href && "transition-colors hover:bg-white/[0.04] active:bg-white/[0.08]",
    className,
  );
  const style = {
    "--separator-inset": `${inset ?? (leading ? 56 : 16)}px`,
  } as CSSProperties;

  return href ? (
    <Link href={href} className={classes} style={style}>
      {content}
    </Link>
  ) : (
    <div className={classes} style={style}>
      {content}
    </div>
  );
}
