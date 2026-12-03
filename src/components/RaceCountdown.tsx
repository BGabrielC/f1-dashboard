"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

interface RaceCountdownProps {
  date: string;
  time?: string;
  // "hero": large figures with their unit underneath (home page).
  // "compact": a short single line, for the live activity.
  variant?: "hero" | "compact";
  className?: string;
}

interface Remaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getRemaining(target: number): Remaining {
  const diff = Math.max(0, target - Date.now());
  const totalSeconds = Math.floor(diff / 1000);

  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

export function RaceCountdown({
  date,
  time,
  variant = "hero",
  className,
}: RaceCountdownProps) {
  const { dict } = useLocale();
  const target = new Date(`${date}T${time ?? "00:00:00Z"}`).getTime();
  const [remaining, setRemaining] = useState<Remaining | null>(null);

  useEffect(() => {
    setRemaining(getRemaining(target));
    const id = setInterval(() => setRemaining(getRemaining(target)), 1000);
    return () => clearInterval(id);
  }, [target]);

  if (variant === "compact") {
    if (!remaining) {
      return <span className={className}>–</span>;
    }

    const { days, hours, minutes } = remaining;
    const text =
      days > 0
        ? `${days}${dict.countdown.dayShort} ${hours}${dict.countdown.hourShort}`
        : `${hours}${dict.countdown.hourShort} ${String(minutes).padStart(2, "0")}${dict.countdown.minuteShort}`;

    return <span className={cn("tabular-nums", className)}>{text}</span>;
  }

  const items = [
    { label: dict.countdown.days, value: remaining?.days },
    { label: dict.countdown.hours, value: remaining?.hours },
    { label: dict.countdown.minutes, value: remaining?.minutes },
    { label: dict.countdown.seconds, value: remaining?.seconds },
  ];

  return (
    <div
      className={cn(
        "flex justify-center gap-[clamp(20px,5vw,56px)]",
        className,
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="flex flex-col items-center">
          <span className="font-heading text-[clamp(40px,6vw,64px)] leading-none font-semibold tracking-tight tabular-nums">
            {item.value === undefined
              ? "–"
              : String(item.value).padStart(2, "0")}
          </span>
          <span className="mt-2 text-[15px] text-muted-foreground">
            {item.label}
          </span>
        </div>
      ))}
    </div>
  );
}
