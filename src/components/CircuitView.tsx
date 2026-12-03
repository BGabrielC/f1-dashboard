"use client";

import type { ReactNode } from "react";
import { CircuitLayout } from "@/components/CircuitLayout";
import { ArrowUpRight, Calendar, Ticket } from "@/components/icons";
import { BackLink, KeynoteTitle } from "@/components/PageTitle";
import { PillLink } from "@/components/PillLink";
import { RaceCountdown } from "@/components/RaceCountdown";
import { RaceDetails } from "@/components/RaceDetails";
import { SeasonPicker } from "@/components/SeasonPicker";
import { WeatherWidget } from "@/components/WeatherWidget";
import { WidgetGrid } from "@/components/Widget";
import type { CircuitLayoutShape } from "@/lib/circuitLayouts";
import { ticketUrl } from "@/lib/circuitTickets";
import { flagEmoji } from "@/lib/flags";
import { formatDate } from "@/lib/format";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type {
  JolpicaCircuit,
  JolpicaPitStop,
  JolpicaQualifyingResult,
  JolpicaResult,
} from "@/lib/jolpica";
import type { RaceWeather } from "@/lib/weather";

interface CircuitViewProps {
  season: number;
  seasons: number[];
  circuit: JolpicaCircuit;
  circuitLayout: CircuitLayoutShape | null;
  raceName: string | null;
  date: string | null;
  time?: string;
  round: number | null;
  results: JolpicaResult[];
  qualifying: JolpicaQualifyingResult[];
  pitStops: JolpicaPitStop[];
  weather: RaceWeather | null;
  insights?: ReactNode;
  firstSeason: number | null;
  lastSeason: number | null;
}

export function CircuitView({
  season,
  seasons,
  circuit,
  circuitLayout,
  raceName,
  date,
  time,
  round,
  results,
  qualifying,
  pitStops,
  weather,
  insights,
  firstSeason,
  lastSeason,
}: CircuitViewProps) {
  const { locale, dict } = useLocale();
  const flag = flagEmoji(circuit.Location.country);
  const layoutLabel = `${dict.circuits.layout}: ${circuit.circuitName}`;
  const isFuture = date
    ? new Date(`${date}T${time ?? "00:00:00Z"}`).getTime() > Date.now()
    : false;
  const tickets = isFuture ? ticketUrl(circuit.circuitId) : null;
  const calendar =
    isFuture && round ? `/api/calendar/${season}/${round}` : null;
  const credits = [circuitLayout ? dict.circuits.layoutCredit : null].filter(
    Boolean,
  );

  return (
    <div className="flex flex-col gap-12">
      <BackLink
        href={`/circuits?season=${season}`}
        label={dict.circuits.title}
      />

      <KeynoteTitle
        eyebrow={
          <>
            {flag ? (
              <span aria-hidden className="mr-2">
                {flag}
              </span>
            ) : null}
            {circuit.Location.locality}, {circuit.Location.country}
          </>
        }
        title={circuit.circuitName}
        subtitle={
          firstSeason && lastSeason
            ? `${dict.circuits.yearsActive}: ${firstSeason}–${lastSeason}`
            : undefined
        }
      >
        {seasons.length > 1 ? (
          <div className="mt-6">
            <SeasonPicker
              seasons={seasons}
              value={season}
              path={`/circuits/${circuit.circuitId}`}
            />
          </div>
        ) : null}
        {tickets || calendar ? (
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {tickets ? (
              <PillLink href={tickets} external>
                <Ticket className="size-[1.15em]" />
                {dict.circuits.buyTickets}
                <ArrowUpRight className="size-[0.95em] opacity-70" />
                <span className="sr-only">{dict.circuits.ticketsExternal}</span>
              </PillLink>
            ) : null}
            {calendar ? (
              <PillLink href={calendar} tone="muted" download>
                <Calendar className="size-[1.15em]" />
                {dict.circuits.addToCalendar}
              </PillLink>
            ) : null}
          </div>
        ) : null}
        {circuitLayout ? (
          <div className="mt-12 h-[min(360px,70vw)] w-full max-w-md text-foreground">
            <CircuitLayout
              layout={circuitLayout}
              label={layoutLabel}
              strokeWidth={4}
              draw
              glow
            />
          </div>
        ) : null}
      </KeynoteTitle>

      <section className="flex flex-col gap-6">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-[28px] leading-tight font-bold">
            {raceName ?? `${dict.common.season} ${season}`}
          </h2>
          <p className="text-[15px] text-muted-foreground">
            {date
              ? `${formatDate(date, locale, { dateStyle: "long" })}${round ? `, ${dict.common.round.toLowerCase()} ${round}` : ""}`
              : `${dict.common.season} ${season}`}
          </p>
        </header>

        {weather ? (
          <WidgetGrid>
            <WeatherWidget weather={weather} />
          </WidgetGrid>
        ) : null}

        {results.length > 0 ? (
          <RaceDetails
            season={season}
            results={results}
            qualifying={qualifying}
            pitStops={pitStops}
          />
        ) : (
          <div className="flex flex-col items-center gap-6 rounded-xl bg-card px-4 py-10 text-center">
            <div className="flex flex-col gap-1">
              <p className="text-[17px] font-semibold">
                {raceName ? dict.circuits.noDataYet : dict.circuits.noResults}
              </p>
              {raceName ? (
                <p className="text-[15px] text-muted-foreground">
                  {isFuture
                    ? dict.circuits.raceStartsIn
                    : dict.circuits.resultsSoon}
                </p>
              ) : null}
            </div>
            {date && isFuture ? (
              <RaceCountdown date={date} time={time} />
            ) : null}
          </div>
        )}
      </section>

      {insights}

      {credits.length > 0 ? (
        <p className="text-center text-[13px] text-muted-foreground">
          {credits.join(" ")}
        </p>
      ) : null}
    </div>
  );
}
