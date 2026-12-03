"use client";

import { useEffect, useState } from "react";
import { Widget } from "@/components/Widget";
import { formatSessionTime } from "@/lib/format";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type { RaceWeather, WeatherCondition } from "@/lib/weather";

// Conditions that put water on the track get a tinted rule. The label below
// always spells the condition out, so the color is never the only cue.
const WET: Set<WeatherCondition> = new Set([
  "drizzle",
  "rain",
  "snow",
  "thunderstorm",
]);

export function WeatherWidget({ weather }: { weather: RaceWeather }) {
  const { locale, dict } = useLocale();
  // The server has no way to know the viewer's zone, so the first render uses
  // UTC and the effect corrects it after hydration.
  const [timeZone, setTimeZone] = useState<string | undefined>("UTC");

  useEffect(() => {
    setTimeZone(undefined);
  }, []);

  return (
    <Widget size="full" tint="blue" title={dict.weather.title}>
      <p className="text-[13px] text-muted-foreground">
        {dict.weather.description}
      </p>

      <ol className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
        {weather.sessions.map((session) => (
          <li
            key={session.key}
            className={`flex min-w-0 flex-col border-t-[3px] pt-2 ${
              WET.has(session.condition) ? "border-sys-blue" : "border-white/15"
            }`}
          >
            <span className="truncate text-[15px] font-bold">
              {dict.weather.sessions[session.key]}
            </span>
            <span className="text-[13px] font-semibold text-muted-foreground tabular-nums">
              {formatSessionTime(session.at, locale, timeZone)}
            </span>
            <span className="mt-2 text-[28px] leading-none font-extrabold tabular-nums">
              {session.temperature}°
            </span>
            <span className="mt-1 truncate text-[13px] font-semibold">
              {dict.weather.conditions[session.condition]}
            </span>
            <span className="truncate text-[13px] font-semibold text-muted-foreground tabular-nums">
              {dict.weather.rainChance} {session.rainChance}% ·{" "}
              {dict.weather.wind} {session.wind} km/h
            </span>
          </li>
        ))}
      </ol>

      <p className="mt-3 text-[13px] text-muted-foreground">
        {dict.weather.credit}
      </p>
    </Widget>
  );
}
