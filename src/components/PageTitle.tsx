import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft } from "@/components/icons";
import { cn } from "@/lib/utils";

// iOS large title (34 pt) with a subtitle and a trailing action.
export function LargeTitle({
  title,
  subtitle,
  action,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-x-4 gap-y-3",
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="font-heading text-[34px] leading-tight font-bold tracking-[0.01em]">
          {title}
        </h1>
        {subtitle ? (
          <p className="text-[15px] text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

// Keynote-style header: centered, New York headline and plenty of space.
export function KeynoteTitle({
  eyebrow,
  title,
  subtitle,
  className,
  children,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <header className={cn("flex flex-col items-center text-center", className)}>
      {eyebrow ? (
        <p className="text-[17px] font-semibold text-muted-foreground">
          {eyebrow}
        </p>
      ) : null}
      <h1 className="mt-2 font-serif text-[clamp(40px,8vw,88px)] leading-none font-semibold tracking-[-0.02em] text-balance">
        {title}
      </h1>
      {subtitle ? (
        <p className="mt-4 text-[17px] text-muted-foreground sm:text-[19px]">
          {subtitle}
        </p>
      ) : null}
      {children}
    </header>
  );
}

// iOS back button: chevron plus the name of the previous screen.
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="-ml-1.5 inline-flex min-h-11 w-fit items-center gap-0.5 pr-2 text-[17px] text-sys-blue"
    >
      <ChevronLeft className="size-5" />
      {label}
    </Link>
  );
}
