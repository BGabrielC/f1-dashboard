"use client";

import type { ReactNode } from "react";
import { ConstructorLabel } from "@/components/ConstructorLabel";
import { DriverAvatar } from "@/components/DriverAvatar";
import { GroupedRow, GroupedSection } from "@/components/Grouped";
import {
  PointsProgressionChart,
  TeammateCompare,
} from "@/components/LazyCharts";
import { BackLink, KeynoteTitle } from "@/components/PageTitle";
import type { ProgressionSeries } from "@/components/PointsProgressionChart";
import { SeasonPicker } from "@/components/SeasonPicker";
import { StatRow } from "@/components/StatRow";
import { Widget, WidgetGrid } from "@/components/Widget";
import { flagEmoji } from "@/lib/flags";
import {
  driverName,
  formatDate,
  formatPoints,
  statusLabel,
} from "@/lib/format";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type {
  JolpicaConstructor,
  JolpicaDriver,
  JolpicaRace,
} from "@/lib/jolpica";
import type { DriverSeasonStats, ProgressionPoint } from "@/lib/standings";
import { constructorColor } from "@/lib/teamColors";
import type { DriverPhoto } from "@/lib/thesportsdb";

interface TeammateData {
  driver: JolpicaDriver;
  stats: DriverSeasonStats;
}

interface DriverViewProps {
  season: number;
  seasons: number[];
  driver: JolpicaDriver;
  position: number | null;
  team: JolpicaConstructor | null;
  photo: DriverPhoto | null;
  stats: DriverSeasonStats;
  results: JolpicaRace[];
  progression: ProgressionPoint[];
  series: ProgressionSeries[];
  perRound: ProgressionPoint[];
  teammate: TeammateData | null;
  career?: ReactNode;
}

export function DriverView({
  season,
  seasons,
  driver,
  position,
  team,
  photo,
  stats,
  results,
  progression,
  series,
  perRound,
  teammate,
  career,
}: DriverViewProps) {
  const { locale, dict } = useLocale();
  const flag = flagEmoji(driver.nationality);
  const details = [
    driver.permanentNumber ? `#${driver.permanentNumber}` : null,
    driver.nationality,
    driver.dateOfBirth
      ? formatDate(driver.dateOfBirth, locale, { dateStyle: "long" })
      : null,
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-12">
      <BackLink
        href={`/standings?season=${season}`}
        label={dict.standings.title}
      />

      <div className="flex flex-col items-center gap-6">
        <DriverAvatar
          driver={driver}
          src={photo?.src}
          constructorId={team?.constructorId}
          size="xl"
        />
        <KeynoteTitle
          eyebrow={
            team ? (
              <ConstructorLabel
                team={team}
                season={season}
                showFlag={false}
                className="font-semibold text-muted-foreground"
              />
            ) : undefined
          }
          title={
            <>
              {flag ? (
                <span aria-hidden className="mr-3 align-middle text-[0.5em]">
                  {flag}
                </span>
              ) : null}
              {driverName(driver)}
            </>
          }
          subtitle={details.join(", ")}
        />
        {seasons.length > 1 ? (
          <SeasonPicker
            seasons={seasons}
            value={season}
            path={`/driver/${driver.driverId}`}
          />
        ) : null}
        {photo ? (
          <p className="max-w-md text-center text-[13px] text-muted-foreground">
            {dict.driver.photoCredit}: {photo.credit}
          </p>
        ) : null}
      </div>

      <StatRow
        className="sm:grid-cols-7"
        items={[
          {
            label: dict.common.position,
            value: position ? String(position) : "–",
          },
          { label: dict.common.points, value: formatPoints(stats.points) },
          { label: dict.common.wins, value: String(stats.wins) },
          { label: dict.driver.podiums, value: String(stats.podiums) },
          {
            label: dict.driver.fastestLaps,
            value: String(stats.fastestLaps),
          },
          {
            label: dict.driver.bestFinish,
            value: stats.bestFinish ? `P${stats.bestFinish}` : "–",
          },
          { label: dict.common.starts, value: String(stats.starts) },
        ]}
      />

      {(series.length > 0 && progression.length > 0) || teammate ? (
        <WidgetGrid>
          {series.length > 0 && progression.length > 0 ? (
            <Widget
              size="full"
              tint="green"
              title={dict.driver.pointsProgression}
              className="font-sans"
            >
              <PointsProgressionChart data={progression} series={series} />
            </Widget>
          ) : null}
          {teammate ? (
            <Widget
              size="full"
              tint="orange"
              title={`${dict.driver.comparison}: ${driverName(teammate.driver)}`}
              className="font-sans"
            >
              <dl className="grid grid-cols-3 gap-3 font-rounded">
                {[
                  {
                    label: dict.common.points,
                    mine: formatPoints(stats.points),
                    theirs: formatPoints(teammate.stats.points),
                  },
                  {
                    label: dict.common.wins,
                    mine: String(stats.wins),
                    theirs: String(teammate.stats.wins),
                  },
                  {
                    label: dict.driver.podiums,
                    mine: String(stats.podiums),
                    theirs: String(teammate.stats.podiums),
                  },
                ].map((item) => (
                  <div key={item.label} className="flex flex-col-reverse">
                    <dt className="text-[13px] font-semibold text-muted-foreground">
                      {item.label}
                    </dt>
                    <dd className="text-[26px] font-extrabold tabular-nums">
                      {item.mine}
                      <span className="text-[17px] text-muted-foreground">
                        {" "}
                        / {item.theirs}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
              <TeammateCompare data={perRound} series={series} />
            </Widget>
          ) : null}
        </WidgetGrid>
      ) : null}

      <GroupedSection title={dict.driver.seasonResults}>
        {results.length > 0 ? (
          results.map((race) => {
            const result = race.Results?.[0];

            if (!result) {
              return null;
            }

            const finished = /^\d+$/.test(result.positionText);

            return (
              <GroupedRow
                key={race.round}
                href={`/circuits/${race.Circuit.circuitId}?season=${season}&round=${race.round}`}
                inset={60}
                leading={
                  <span className="flex w-9 flex-col items-center gap-1">
                    <span className="font-rounded text-[17px] font-bold text-muted-foreground tabular-nums">
                      {race.round}
                    </span>
                    <span
                      aria-hidden
                      className="h-1 w-5 rounded-full"
                      style={{
                        backgroundColor: constructorColor(
                          result.Constructor.constructorId,
                        ),
                      }}
                    />
                  </span>
                }
                title={race.raceName}
                subtitle={`${dict.race.grid} ${result.grid}, ${
                  finished
                    ? `${result.points} ${dict.common.points.toLowerCase()}`
                    : statusLabel(result.status, dict)
                }`}
                trailing={
                  <span className="font-rounded text-[20px] font-extrabold text-foreground">
                    {finished ? `P${result.position}` : result.positionText}
                  </span>
                }
              />
            );
          })
        ) : (
          <p className="px-4 py-10 text-center text-[15px] text-muted-foreground">
            {dict.driver.noResults}
          </p>
        )}
      </GroupedSection>

      {career}
    </div>
  );
}
