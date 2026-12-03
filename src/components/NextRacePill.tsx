"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircuitLayout } from "@/components/CircuitLayout";
import { RaceCountdown } from "@/components/RaceCountdown";
import type { CircuitLayoutShape } from "@/lib/circuitLayouts";
import { useLocale } from "@/lib/i18n/LocaleProvider";

interface NextRacePillProps {
  season: number;
  round: number;
  circuitId: string;
  name: string;
  date: string;
  time?: string;
  layout: CircuitLayoutShape | null;
}

// Live activity capsule with the next race. Hidden on the home page, where
// the race already fills the header.
export function NextRacePill({
  season,
  round,
  circuitId,
  name,
  date,
  time,
  layout,
}: NextRacePillProps) {
  const { dict } = useLocale();
  const pathname = usePathname();

  if (pathname === "/") {
    return null;
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-3 sm:px-6">
      <Link
        href={`/circuits/${circuitId}?season=${season}`}
        className="mx-auto flex min-h-12 w-full max-w-[420px] items-center gap-3 rounded-full border-[0.5px] border-border bg-black py-1.5 pr-4 pl-3 transition-colors hover:bg-[#0d0d0e]"
      >
        {layout ? (
          <span className="h-8 w-6 shrink-0 text-foreground">
            <CircuitLayout layout={layout} label="" strokeWidth={2} />
          </span>
        ) : null}
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate text-[15px] font-semibold">{name}</span>
          <span className="text-[13px] text-muted-foreground">
            {dict.home.nextRace}, {dict.common.round.toLowerCase()} {round}
          </span>
        </span>
        <RaceCountdown
          date={date}
          time={time}
          variant="compact"
          className="font-heading text-[20px] font-bold text-sys-yellow"
        />
      </Link>
    </div>
  );
}
