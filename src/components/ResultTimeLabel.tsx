"use client";

import { resultTime, statusLabel } from "@/lib/format";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type { JolpicaResult } from "@/lib/jolpica";
import { cn } from "@/lib/utils";

interface ResultTimeLabelProps {
  result: JolpicaResult;
  leaderLaps?: number;
  className?: string;
}

export function ResultTimeLabel({
  result,
  leaderLaps,
  className,
}: ResultTimeLabelProps) {
  const { dict } = useLocale();
  const time = resultTime(result, leaderLaps);

  if (time.kind === "status") {
    return (
      <span className={cn("text-[13px] text-muted-foreground", className)}>
        {statusLabel(time.value, dict)}
      </span>
    );
  }

  return <span className={cn("tabular-nums", className)}>{time.value}</span>;
}
