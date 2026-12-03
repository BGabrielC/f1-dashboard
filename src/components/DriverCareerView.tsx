"use client";

import { GroupedRow, GroupedSection } from "@/components/Grouped";
import { StatRow } from "@/components/StatRow";
import type { CareerRace, CareerTeam, CareerTotals } from "@/lib/career";
import { formatDate, formatPoints } from "@/lib/format";
import { useLocale } from "@/lib/i18n/LocaleProvider";

interface DriverCareerViewProps {
  totals: CareerTotals;
  teams: CareerTeam[];
  championships: { count: number; years: number[] } | null;
  first: CareerRace | null;
  last: CareerRace | null;
}

function seasonRange(seasons: number[]): string {
  const first = seasons[0];
  const last = seasons.at(-1);

  if (first === undefined || last === undefined) {
    return "–";
  }

  return first === last ? String(first) : `${first}–${last}`;
}

export function DriverCareerView({
  totals,
  teams,
  championships,
  first,
  last,
}: DriverCareerViewProps) {
  const { locale, dict } = useLocale();

  const raceRow = (race: CareerRace, label: string) => (
    <GroupedRow
      key={label}
      href={`/circuits/${race.circuitId}?season=${race.season}&round=${race.round}`}
      title={race.raceName}
      subtitle={formatDate(race.date, locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}
      trailing={
        <span className="text-[13px] text-muted-foreground">{label}</span>
      }
    />
  );

  return (
    <section className="flex flex-col gap-6">
      <h2 className="font-heading text-[28px] leading-tight font-bold">
        {dict.driver.career}
      </h2>

      <StatRow
        className="grid-cols-2 sm:grid-cols-4"
        items={[
          { label: dict.common.starts, value: String(totals.starts) },
          { label: dict.common.wins, value: String(totals.wins) },
          { label: dict.driver.podiums, value: String(totals.podiums) },
          { label: dict.driver.poles, value: String(totals.poles) },
          {
            label: dict.driver.fastestLaps,
            value: String(totals.fastestLaps),
          },
          { label: dict.common.points, value: formatPoints(totals.points) },
          {
            label: dict.driver.championships,
            value: championships ? String(championships.count) : "–",
          },
          { label: dict.driver.retirements, value: String(totals.dnfs) },
        ]}
      />

      {championships && championships.count > 0 ? (
        <p className="text-center text-[15px] text-muted-foreground">
          {dict.driver.championships}: {championships.years.join(", ")}
        </p>
      ) : null}

      {teams.length > 0 ? (
        <GroupedSection title={dict.driver.teams}>
          {teams.map((team) => (
            <GroupedRow
              key={team.constructorId}
              href={`/constructor/${team.constructorId}?season=${team.seasons.at(-1)}`}
              title={team.name}
              subtitle={seasonRange(team.seasons)}
              trailing={
                <span className="text-[13px] text-muted-foreground tabular-nums">
                  {team.starts} {dict.common.starts.toLowerCase()} · {team.wins}{" "}
                  {dict.common.wins.toLowerCase()}
                </span>
              }
            />
          ))}
        </GroupedSection>
      ) : null}

      {first || last ? (
        <GroupedSection>
          {first ? raceRow(first, dict.driver.firstRace) : null}
          {last && last.date !== first?.date
            ? raceRow(last, dict.driver.lastRace)
            : null}
        </GroupedSection>
      ) : null}
    </section>
  );
}
