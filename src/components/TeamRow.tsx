import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Row tinted with the team color, like Apple Sports. The team name is always
// written out, so color is never the only cue.

interface TeamRowProps {
  position: ReactNode;
  color: string;
  title: ReactNode;
  subtitle?: ReactNode;
  value: ReactNode;
  caption?: ReactNode;
  href?: string;
  className?: string;
}

export function TeamRow({
  position,
  color,
  title,
  subtitle,
  value,
  caption,
  href,
  className,
}: TeamRowProps) {
  const classes = cn(
    "relative grid min-h-16 grid-cols-[44px_1fr_auto] items-center gap-3 overflow-hidden rounded-2xl bg-card pr-4",
    href && "transition-[filter] hover:brightness-125",
    className,
  );
  const content = (
    <>
      <span
        aria-hidden
        className="absolute inset-0 opacity-40"
        style={{
          background: `linear-gradient(90deg, ${color} 0%, transparent 62%)`,
        }}
      />
      <span className="relative text-center font-heading text-[22px] font-extrabold tabular-nums">
        {position}
      </span>
      <span className="relative flex min-w-0 flex-col">
        <span className="truncate text-[17px] font-bold">{title}</span>
        {subtitle ? (
          <span className="truncate text-[13px] font-medium text-muted-foreground">
            {subtitle}
          </span>
        ) : null}
      </span>
      <span className="relative flex flex-col items-end">
        <span className="font-heading text-[28px] leading-none font-extrabold tabular-nums">
          {value}
        </span>
        {caption ? (
          <span className="mt-1 text-[12px] font-semibold text-muted-foreground tabular-nums">
            {caption}
          </span>
        ) : null}
      </span>
    </>
  );

  return href ? (
    <Link href={href} className={classes}>
      {content}
    </Link>
  ) : (
    <div className={classes}>{content}</div>
  );
}
