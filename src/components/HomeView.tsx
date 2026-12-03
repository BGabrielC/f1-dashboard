"use client";

import Link from "next/link";
import { CircuitLayout } from "@/components/CircuitLayout";
import { Calendar } from "@/components/icons";
import { PointsProgressionChart } from "@/components/LazyCharts";
import { KeynoteTitle } from "@/components/PageTitle";
import { PillLink } from "@/components/PillLink";
import type { ProgressionSeries } from "@/components/PointsProgressionChart";
import { RaceCountdown } from "@/components/RaceCountdown";
import { WeatherWidget } from "@/components/WeatherWidget";
import { Widget, WidgetGrid, WidgetValue } from "@/components/Widget";
import type { CircuitLayoutShape } from "@/lib/circuitLayouts";
import { formatDate, formatPoints } from "@/lib/format";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type {
  JolpicaConstructorStanding,
  JolpicaDriverStanding,
  JolpicaRace,
} from "@/lib/jolpica";
import type { ProgressionPoint } from "@/lib/standings";
import { constructorColor } from "@/lib/teamColors";
import type { RaceWeather } from "@/lib/weather";

interface HomeViewProps {
  season: number;
  nextRace: JolpicaRace | null;
  nextLayout: CircuitLayoutShape | null;
  lastRace: JolpicaRace | null;
  driverStandings: JolpicaDriverStanding[];
  constructorStandings: JolpicaConstructorStanding[];
  progression: ProgressionPoint[];
  series: ProgressionSeries[];
  totalRaces: number;
  weather: RaceWeather | null;
}

const NAME_LINK =
  "truncate underline-offset-2 hover:text-sys-blue hover:underline";

function RankRow({
  position,
  color,
  name,
  href,
  points,
}: {
  position: string;
  color: string;
  name: string;
  href: string;
  points: string;
}) {
  return (
    <li className="inset-separator grid min-h-11 grid-cols-[22px_4px_1fr_auto] items-center gap-2.5 text-[16px] font-bold [--separator-inset:0px]">
      <span className="text-muted-foreground tabular-nums">{position}</span>
      <span
        aria-hidden
        className="h-5 rounded-full"
        style={{ backgroundColor: color }}
      />
      <Link href={href} className={NAME_LINK}>
        {name}
      </Link>
      <span className="tabular-nums">{formatPoints(points)}</span>
    </li>
  );
}

interface MarginEntry {
  name: string;
  href: string;
  points: string;
}

// Points between first and second in a championship.
function MarginWidget({
  title,
  tint,
  leader,
  runnerUp,
}: {
  title: string;
  tint: "green" | "red";
  leader: MarginEntry | null;
  runnerUp: MarginEntry | null;
}) {
  const { dict } = useLocale();

  return (
    <Widget tint={tint} title={title}>
      {leader && runnerUp ? (
        <>
          <p className="line-clamp-2 text-[13px] font-semibold text-muted-foreground">
            <Link href={leader.href} className={NAME_LINK}>
              {leader.name}
            </Link>{" "}
            {dict.home.over}{" "}
            <Link href={runnerUp.href} className={NAME_LINK}>
              {runnerUp.name}
            </Link>
          </p>
          <WidgetValue
            value={`+${formatPoints(Number(leader.points) - Number(runnerUp.points))}`}
            unit={` ${dict.home.pointsShort}`}
          />
        </>
      ) : (
        <p className="mt-auto text-[15px] text-muted-foreground">
          {dict.common.empty}
        </p>
      )}
    </Widget>
  );
}

export function HomeView({
  season,
  nextRace,
  nextLayout,
  lastRace,
  driverStandings,
  constructorStandings,
  progression,
  series,
  totalRaces,
  weather,
}: HomeViewProps) {
  const { locale, dict } = useLocale();
  const podium = lastRace?.Results?.slice(0, 3) ?? [];
  const [leader, runnerUp] = driverStandings;
  const [teamLeader, teamRunnerUp] = constructorStandings;
  const driverHref = (id: string) => `/driver/${id}?season=${season}`;
  const teamHref = (id: string) => `/constructor/${id}?season=${season}`;

  return (
    <div className="flex flex-col gap-12">
      {nextRace ? (
        <KeynoteTitle
          className="pt-4"
          eyebrow={`${dict.common.round} ${nextRace.round} ${dict.common.of} ${totalRaces}`}
          title={nextRace.raceName}
          subtitle={`${formatDate(nextRace.date, locale, { weekday: "long", day: "numeric", month: "long" })}, ${nextRace.Circuit.circuitName}`}
        >
          {nextLayout ? (
            <div className="mt-10 h-[min(340px,60vw)] w-full max-w-[420px] text-foreground">
              <CircuitLayout
                layout={nextLayout}
                label={`${dict.circuits.layout}: ${nextRace.Circuit.circuitName}`}
                strokeWidth={4}
                draw
                glow
              />
            </div>
          ) : null}
          <RaceCountdown
            date={nextRace.date}
            time={nextRace.time}
            className="mt-10"
          />
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
            <Link
              href={`/circuits/${nextRace.Circuit.circuitId}?season=${season}&round=${nextRace.round}`}
              className="inline-flex min-h-11 items-center text-[17px] text-sys-blue hover:underline"
            >
              {dict.common.viewRace}
            </Link>
            <PillLink
              href={`/api/calendar/${season}/${nextRace.round}`}
              tone="muted"
              download
            >
              <Calendar className="size-[1.15em]" />
              {dict.circuits.addToCalendar}
            </PillLink>
          </div>
        </KeynoteTitle>
      ) : (
        <KeynoteTitle
          className="pt-4"
          eyebrow={`${dict.common.season} ${season}`}
          title={dict.app.name}
          subtitle={dict.home.noUpcoming}
        />
      )}

      <WidgetGrid>
        <Widget
          size="lg"
          tint="blue"
          title={dict.home.driversChampionship}
          action={
            <Link
              href={`/standings?season=${season}`}
              className="text-[15px] font-semibold text-sys-blue hover:underline"
            >
              {dict.common.viewAll}
            </Link>
          }
        >
          <ol className="mt-1 flex flex-col">
            {driverStandings.slice(0, 5).map((row) => (
              <RankRow
                key={row.Driver.driverId}
                position={row.position}
                color={constructorColor(
                  row.Constructors.at(-1)?.constructorId ?? "",
                )}
                name={row.Driver.familyName}
                href={driverHref(row.Driver.driverId)}
                points={row.points}
              />
            ))}
          </ol>
        </Widget>

        <Widget
          size="lg"
          tint="orange"
          title={dict.home.constructorsChampionship}
        >
          <ol className="mt-1 flex flex-col">
            {constructorStandings.slice(0, 5).map((row) => (
              <RankRow
                key={row.Constructor.constructorId}
                position={row.position}
                color={constructorColor(row.Constructor.constructorId)}
                name={row.Constructor.name}
                href={teamHref(row.Constructor.constructorId)}
                points={row.points}
              />
            ))}
          </ol>
        </Widget>

        {lastRace ? (
          <Widget
            size="md"
            tint="yellow"
            title={`${dict.home.lastRace}: ${lastRace.Circuit.Location.locality}`}
            action={
              <Link
                href={`/circuits/${lastRace.Circuit.circuitId}?season=${season}&round=${lastRace.round}`}
                className="text-[15px] font-semibold text-sys-blue hover:underline"
              >
                {dict.common.viewRace}
              </Link>
            }
          >
            {podium.length > 0 ? (
              <ol className="mt-auto grid grid-cols-3 gap-3">
                {podium.map((result) => (
                  <li
                    key={result.Driver.driverId}
                    className="flex min-w-0 flex-col border-t-[3px] pt-2"
                    style={{
                      borderColor: constructorColor(
                        result.Constructor.constructorId,
                      ),
                    }}
                  >
                    <span className="text-[26px] leading-none font-extrabold tabular-nums">
                      {result.position}
                    </span>
                    <Link
                      href={driverHref(result.Driver.driverId)}
                      className={`mt-1 text-[15px] font-bold ${NAME_LINK}`}
                    >
                      {result.Driver.familyName}
                    </Link>
                    <span className="truncate text-[13px] font-semibold text-muted-foreground tabular-nums">
                      {result.Time?.time ?? result.status}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-auto text-[15px] text-muted-foreground">
                {dict.race.noResults}
              </p>
            )}
          </Widget>
        ) : null}

        <MarginWidget
          title={dict.home.driversMargin}
          tint="green"
          leader={
            leader
              ? {
                  name: leader.Driver.familyName,
                  href: driverHref(leader.Driver.driverId),
                  points: leader.points,
                }
              : null
          }
          runnerUp={
            runnerUp
              ? {
                  name: runnerUp.Driver.familyName,
                  href: driverHref(runnerUp.Driver.driverId),
                  points: runnerUp.points,
                }
              : null
          }
        />

        <MarginWidget
          title={dict.home.constructorsMargin}
          tint="red"
          leader={
            teamLeader
              ? {
                  name: teamLeader.Constructor.name,
                  href: teamHref(teamLeader.Constructor.constructorId),
                  points: teamLeader.points,
                }
              : null
          }
          runnerUp={
            teamRunnerUp
              ? {
                  name: teamRunnerUp.Constructor.name,
                  href: teamHref(teamRunnerUp.Constructor.constructorId),
                  points: teamRunnerUp.points,
                }
              : null
          }
        />

        {weather ? <WeatherWidget weather={weather} /> : null}

        {series.length > 0 && progression.length > 0 ? (
          <Widget
            size="full"
            tint="green"
            title={dict.standings.progression}
            className="font-sans"
          >
            <p className="text-[13px] text-muted-foreground">
              {dict.standings.progressionDescription}
            </p>
            <PointsProgressionChart data={progression} series={series} />
          </Widget>
        ) : null}
      </WidgetGrid>
    </div>
  );
}
