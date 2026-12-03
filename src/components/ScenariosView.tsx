"use client";

import { useState } from "react";
import { BackLink, LargeTitle } from "@/components/PageTitle";
import { SeasonPicker } from "@/components/SeasonPicker";
import { StatRow } from "@/components/StatRow";
import { TeamRow } from "@/components/TeamRow";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  type ChampionshipScenario,
  RACE_POINTS,
  simulateRace,
} from "@/lib/championship";
import { formatPoints } from "@/lib/format";
import { useLocale } from "@/lib/i18n/LocaleProvider";

interface ScenariosViewProps {
  season: number;
  seasons: number[];
  round: number;
  drivers: ChampionshipScenario;
  constructors: ChampionshipScenario;
  colors: Record<string, string>;
  hrefs: Record<string, string>;
  nextRaceName: string | null;
}

const SIMULATED = 6;
const POSITIONS = RACE_POINTS.map((_, index) => index + 1);

function Clinch({
  scenario,
  nextRaceName,
}: {
  scenario: ChampionshipScenario;
  nextRaceName: string | null;
}) {
  const { dict } = useLocale();
  const t = dict.scenarios;
  const leader = scenario.contenders[0];

  if (!leader) {
    return null;
  }

  let text: string;

  if (scenario.remainingRounds === 0) {
    text = t.seasonOver;
  } else if (scenario.decided) {
    text = t.decided;
  } else if (!scenario.clinch) {
    text = t.noClinch;
  } else {
    text = `${leader.name} ${t.clinchNeeds} ${formatPoints(
      scenario.clinch.pointsNeeded,
    )} ${dict.common.points.toLowerCase()} ${nextRaceName ? `— ${nextRaceName}` : ""}.`;
  }

  return (
    <section className="flex flex-col gap-1 rounded-2xl bg-card p-4 font-rounded">
      <h2 className="text-[15px] font-bold text-sys-purple">{t.clinchTitle}</h2>
      <p className="text-[17px] font-semibold">{text}</p>
    </section>
  );
}

function Contenders({
  scenario,
  colors,
  hrefs,
}: {
  scenario: ChampionshipScenario;
  colors: Record<string, string>;
  hrefs: Record<string, string>;
}) {
  const { dict } = useLocale();
  const t = dict.scenarios;

  return (
    <ol className="flex flex-col gap-2">
      {scenario.contenders.map((entry, index) => (
        <li key={entry.id} className={entry.alive ? undefined : "opacity-55"}>
          <TeamRow
            href={hrefs[entry.id]}
            position={String(index + 1)}
            color={colors[entry.id] ?? "#8b8b8b"}
            title={entry.name}
            subtitle={
              entry.alive
                ? `${t.inContention} · ${t.maxShort} ${formatPoints(entry.maxPossible)}`
                : t.eliminated
            }
            value={formatPoints(entry.points)}
            caption={
              entry.gapToLeader > 0
                ? `−${formatPoints(entry.gapToLeader)}`
                : dict.common.leader
            }
          />
        </li>
      ))}
    </ol>
  );
}

function Simulator({
  scenario,
  colors,
}: {
  scenario: ChampionshipScenario;
  colors: Record<string, string>;
}) {
  const { dict } = useLocale();
  const t = dict.scenarios;
  const [positions, setPositions] = useState<Record<string, number>>({});
  const entrants = scenario.contenders.slice(0, SIMULATED);
  const projected = simulateRace(entrants, positions);

  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-card p-4 font-rounded">
      <header className="flex flex-col gap-1">
        <h2 className="text-[15px] font-bold text-sys-blue">{t.simulator}</h2>
        <p className="text-[13px] text-muted-foreground">
          {t.simulatorDescription} {t.simulatorNote}
        </p>
      </header>

      <ul className="flex flex-col gap-2">
        {entrants.map((entry) => (
          <li
            key={entry.id}
            className="flex min-h-11 items-center justify-between gap-3"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden
                className="h-5 w-1 shrink-0 rounded-full"
                style={{ backgroundColor: colors[entry.id] ?? "#8b8b8b" }}
              />
              <span className="truncate text-[16px] font-bold">
                {entry.name}
              </span>
            </span>
            <label className="flex shrink-0 items-center gap-2 text-[13px] text-muted-foreground">
              <span>{t.finishing}</span>
              <select
                value={positions[entry.id] ?? 0}
                onChange={(event) =>
                  setPositions((current) => ({
                    ...current,
                    [entry.id]: Number(event.target.value),
                  }))
                }
                className="h-9 rounded-full bg-fill px-3 text-[15px] font-semibold text-foreground outline-none focus-visible:outline-2 focus-visible:outline-sys-blue pointer-coarse:h-11"
              >
                <option value={0}>{t.noPoints}</option>
                {POSITIONS.map((position) => (
                  <option key={position} value={position}>
                    {position}
                  </option>
                ))}
              </select>
            </label>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-2 border-t-[0.5px] border-border pt-4">
        <h3 className="text-[13px] font-bold text-muted-foreground">
          {t.projected}
        </h3>
        <ol className="flex flex-col gap-1.5">
          {projected.map((row, index) => (
            <li
              key={row.id}
              className="flex min-h-9 items-center gap-2.5 text-[16px] font-semibold tabular-nums"
            >
              <span className="w-5 text-muted-foreground">{index + 1}</span>
              <span className="truncate">{row.name}</span>
              <span className="ml-auto">{formatPoints(row.points)}</span>
              {row.gained > 0 ? (
                <span className="w-12 text-right text-[13px] text-sys-green">
                  +{formatPoints(row.gained)}
                </span>
              ) : (
                <span className="w-12" />
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function ScenariosView({
  season,
  seasons,
  round,
  drivers,
  constructors,
  colors,
  hrefs,
  nextRaceName,
}: ScenariosViewProps) {
  const { dict } = useLocale();
  const t = dict.scenarios;
  const empty = drivers.contenders.length === 0;

  return (
    <div className="flex flex-col gap-6">
      <BackLink
        href={`/standings?season=${season}`}
        label={dict.standings.title}
      />

      <LargeTitle
        title={t.title}
        subtitle={
          round > 0
            ? `${dict.common.season} ${season}, ${dict.standings.afterRound.toLowerCase()} ${round}`
            : `${dict.common.season} ${season}`
        }
        action={
          <SeasonPicker
            seasons={seasons}
            value={season}
            path="/standings/scenarios"
          />
        }
      />

      {empty ? (
        <p className="rounded-xl bg-card px-4 py-10 text-center text-[15px] text-muted-foreground">
          {dict.standings.noData}
        </p>
      ) : (
        <>
          <StatRow
            items={[
              { label: t.roundsLeft, value: String(drivers.remainingRounds) },
              {
                label: t.pointsAvailable,
                value: formatPoints(drivers.maxRemaining),
              },
              {
                label: t.inContention,
                value: String(
                  drivers.contenders.filter((entry) => entry.alive).length,
                ),
              },
            ]}
          />

          <Tabs defaultValue="drivers" className="gap-4">
            <TabsList>
              <TabsTrigger value="drivers">
                {dict.standings.driversTab}
              </TabsTrigger>
              <TabsTrigger value="constructors">
                {dict.standings.constructorsTab}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="drivers" className="flex flex-col gap-4">
              <Clinch scenario={drivers} nextRaceName={nextRaceName} />
              <Contenders scenario={drivers} colors={colors} hrefs={hrefs} />
              {drivers.remainingRounds > 0 ? (
                <Simulator scenario={drivers} colors={colors} />
              ) : null}
            </TabsContent>

            <TabsContent value="constructors" className="flex flex-col gap-4">
              <Clinch scenario={constructors} nextRaceName={nextRaceName} />
              <Contenders
                scenario={constructors}
                colors={colors}
                hrefs={hrefs}
              />
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}
