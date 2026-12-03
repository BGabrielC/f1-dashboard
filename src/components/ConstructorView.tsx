"use client";

import { ConstructorAvatar } from "@/components/ConstructorAvatar";
import { GroupedRow, GroupedSection } from "@/components/Grouped";
import { BackLink, KeynoteTitle } from "@/components/PageTitle";
import { SeasonPicker } from "@/components/SeasonPicker";
import { StatRow } from "@/components/StatRow";
import { TeamRow } from "@/components/TeamRow";
import { Widget, WidgetGrid, WidgetValue } from "@/components/Widget";
import { flagEmoji } from "@/lib/flags";
import { driverName, formatPoints, statusLabel } from "@/lib/format";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type {
  JolpicaConstructor,
  JolpicaDriver,
  JolpicaRace,
} from "@/lib/jolpica";
import { dnfReasons, reliabilitySummary } from "@/lib/reliability";
import { constructorColor } from "@/lib/teamColors";

interface ConstructorViewProps {
  season: number;
  seasons: number[];
  team: JolpicaConstructor;
  position: number | null;
  points: string;
  wins: string;
  drivers: JolpicaDriver[];
  results: JolpicaRace[];
}

export function ConstructorView({
  season,
  seasons,
  team,
  position,
  points,
  wins,
  drivers,
  results,
}: ConstructorViewProps) {
  const { dict } = useLocale();
  const color = constructorColor(team.constructorId);
  const flag = flagEmoji(team.nationality);

  // Races started with the team this season (these results lack sprint
  // points, so points are not summed here).
  const startsByDriver = new Map<string, number>();
  for (const race of results) {
    for (const result of race.Results ?? []) {
      startsByDriver.set(
        result.Driver.driverId,
        (startsByDriver.get(result.Driver.driverId) ?? 0) + 1,
      );
    }
  }

  const finishes = results.flatMap((race) => race.Results ?? []);
  const reliability = reliabilitySummary(finishes);
  const retirements = dnfReasons(finishes).slice(0, 4);
  const segments = [
    {
      key: "finished",
      label: dict.race.statuses.Finished,
      count: reliability.finished,
      color: "var(--sys-green)",
    },
    {
      key: "mechanical",
      label: dict.constructor.mechanical,
      count: reliability.mechanical,
      color: "var(--sys-orange)",
    },
    {
      key: "collision",
      label: dict.constructor.collision,
      count: reliability.collision,
      color: "var(--sys-red)",
    },
    {
      key: "other",
      label: dict.constructor.otherReasons,
      count: reliability.other,
      color: "var(--muted-foreground)",
    },
  ].filter((segment) => segment.count > 0);

  return (
    <div className="flex flex-col gap-12">
      <BackLink
        href={`/standings?season=${season}`}
        label={dict.standings.title}
      />

      <div className="flex flex-col items-center gap-6">
        <ConstructorAvatar team={team} size="xl" />
        <KeynoteTitle
          eyebrow={
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden
                className="size-2.5 rounded-full"
                style={{ backgroundColor: color }}
              />
              {dict.common.constructor}
            </span>
          }
          title={
            <>
              {flag ? (
                <span aria-hidden className="mr-3 align-middle text-[0.5em]">
                  {flag}
                </span>
              ) : null}
              {team.name}
            </>
          }
          subtitle={team.nationality}
        />
        {seasons.length > 1 ? (
          <SeasonPicker
            seasons={seasons}
            value={season}
            path={`/constructor/${team.constructorId}`}
          />
        ) : null}
      </div>

      <StatRow
        className="sm:grid-cols-3"
        items={[
          {
            label: dict.common.position,
            value: position ? String(position) : "–",
          },
          { label: dict.constructor.totalPoints, value: formatPoints(points) },
          { label: dict.constructor.totalWins, value: wins },
        ]}
      />

      {reliability.starts > 0 ? (
        <WidgetGrid className="auto-rows-[minmax(0,auto)]">
          <Widget
            tint="green"
            title={dict.constructor.reliability}
            size="full"
            className="gap-4"
          >
            <div className="flex flex-wrap items-baseline gap-x-3">
              <WidgetValue
                value={`${Math.round(reliability.finishRate * 100)}%`}
                className="mt-0"
              />
              <p className="text-[13px] text-muted-foreground">
                {dict.constructor.finishRate}: {reliability.finished}/
                {reliability.starts}
              </p>
            </div>

            <div
              aria-hidden
              className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full"
            >
              {segments.map((segment) => (
                <span
                  key={segment.key}
                  className="h-full"
                  style={{
                    width: `${(segment.count / reliability.starts) * 100}%`,
                    backgroundColor: segment.color,
                  }}
                />
              ))}
            </div>

            <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13px]">
              {segments.map((segment) => (
                <li key={segment.key} className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: segment.color }}
                  />
                  <span className="text-muted-foreground">{segment.label}</span>
                  <span className="font-bold tabular-nums">
                    {segment.count}
                  </span>
                </li>
              ))}
            </ul>

            {retirements.length > 0 ? (
              <p className="text-[13px] text-muted-foreground">
                {dict.constructor.dnfReasons}:{" "}
                {retirements
                  .map(
                    (reason) =>
                      `${statusLabel(reason.status, dict)} (${reason.count})`,
                  )
                  .join(" · ")}
              </p>
            ) : null}
          </Widget>
        </WidgetGrid>
      ) : null}

      {drivers.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h2 className="mx-4 mb-1 text-[13px] text-muted-foreground">
            {dict.constructor.drivers}
          </h2>
          {drivers.map((driver) => (
            <TeamRow
              key={driver.driverId}
              href={`/driver/${driver.driverId}?season=${season}`}
              position={driver.permanentNumber ?? "–"}
              color={color}
              title={driverName(driver)}
              subtitle={driver.nationality}
              value={startsByDriver.get(driver.driverId) ?? 0}
              caption={dict.common.starts}
            />
          ))}
        </section>
      ) : null}

      <GroupedSection title={dict.constructor.seasonResults}>
        {results.length > 0 ? (
          results.map((race) => {
            const racePoints = (race.Results ?? []).reduce(
              (total, result) => total + Number(result.points),
              0,
            );

            return (
              <GroupedRow
                key={race.round}
                href={`/circuits/${race.Circuit.circuitId}?season=${season}&round=${race.round}`}
                inset={60}
                leading={
                  <span className="w-9 text-center font-rounded text-[17px] font-bold text-muted-foreground tabular-nums">
                    {race.round}
                  </span>
                }
                title={race.raceName}
                subtitle={(race.Results ?? [])
                  .map(
                    (result) =>
                      `${result.Driver.familyName} ${
                        /^\d+$/.test(result.positionText)
                          ? `P${result.position}`
                          : result.positionText
                      }`,
                  )
                  .join(", ")}
                trailing={
                  <span className="font-rounded text-[20px] font-extrabold text-foreground">
                    {racePoints}
                  </span>
                }
              />
            );
          })
        ) : (
          <p className="px-4 py-10 text-center text-[15px] text-muted-foreground">
            {dict.constructor.noResults}
          </p>
        )}
      </GroupedSection>
    </div>
  );
}
