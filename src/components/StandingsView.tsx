"use client";

import Link from "next/link";
import { ChevronRight } from "@/components/icons";
import { PointsProgressionChart } from "@/components/LazyCharts";
import { LargeTitle } from "@/components/PageTitle";
import type { ProgressionSeries } from "@/components/PointsProgressionChart";
import { SeasonPicker } from "@/components/SeasonPicker";
import { TeamRow } from "@/components/TeamRow";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { driverName, formatPoints } from "@/lib/format";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type {
  JolpicaConstructorStanding,
  JolpicaDriverStanding,
} from "@/lib/jolpica";
import type { ProgressionPoint } from "@/lib/standings";
import { constructorColor } from "@/lib/teamColors";

interface StandingsViewProps {
  season: number;
  seasons: number[];
  round: number;
  driverStandings: JolpicaDriverStanding[];
  constructorStandings: JolpicaConstructorStanding[];
  progression: ProgressionPoint[];
  series: ProgressionSeries[];
}

export function StandingsView({
  season,
  seasons,
  round,
  driverStandings,
  constructorStandings,
  progression,
  series,
}: StandingsViewProps) {
  const { dict } = useLocale();
  const empty = driverStandings.length === 0;
  const driverLeader = Number(driverStandings[0]?.points ?? 0);
  const teamLeader = Number(constructorStandings[0]?.points ?? 0);

  const winsLabel = (wins: string) =>
    `${wins} ${wins === "1" ? dict.common.winOne : dict.common.winMany}`;

  const gapLabel = (leader: number, points: string) => {
    const gap = leader - Number(points);
    return gap > 0 ? `−${formatPoints(gap)}` : dict.common.leader;
  };

  return (
    <div className="flex flex-col gap-6">
      <LargeTitle
        title={dict.standings.title}
        subtitle={
          round > 0
            ? `${dict.common.season} ${season}, ${dict.standings.afterRound.toLowerCase()} ${round}`
            : `${dict.common.season} ${season}`
        }
        action={
          <SeasonPicker seasons={seasons} value={season} path="/standings" />
        }
      />

      {!empty ? (
        <Link
          href={`/standings/scenarios?season=${season}`}
          className="flex min-h-11 items-center justify-between gap-3 rounded-2xl bg-card px-4 py-3 font-rounded transition-colors hover:bg-[#232326]"
        >
          <span className="flex min-w-0 flex-col">
            <span className="text-[16px] font-bold">
              {dict.scenarios.title}
            </span>
            <span className="truncate text-[13px] text-muted-foreground">
              {dict.scenarios.description}
            </span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      ) : null}

      {empty ? (
        <p className="rounded-xl bg-card px-4 py-10 text-center text-[15px] text-muted-foreground">
          {dict.standings.noData}
        </p>
      ) : (
        <>
          <Tabs defaultValue="drivers" className="gap-4">
            <TabsList>
              <TabsTrigger value="drivers">
                {dict.standings.driversTab}
              </TabsTrigger>
              <TabsTrigger value="constructors">
                {dict.standings.constructorsTab}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="drivers">
              <ol className="flex flex-col gap-2">
                {driverStandings.map((row) => {
                  const team = row.Constructors.at(-1);

                  return (
                    <li key={row.Driver.driverId}>
                      <TeamRow
                        href={`/driver/${row.Driver.driverId}?season=${season}`}
                        position={row.position}
                        color={constructorColor(team?.constructorId ?? "")}
                        title={driverName(row.Driver)}
                        subtitle={
                          team
                            ? `${team.name}, ${winsLabel(row.wins)}`
                            : undefined
                        }
                        value={formatPoints(row.points)}
                        caption={gapLabel(driverLeader, row.points)}
                      />
                    </li>
                  );
                })}
              </ol>
            </TabsContent>

            <TabsContent value="constructors">
              <ol className="flex flex-col gap-2">
                {constructorStandings.map((row) => (
                  <li key={row.Constructor.constructorId}>
                    <TeamRow
                      href={`/constructor/${row.Constructor.constructorId}?season=${season}`}
                      position={row.position}
                      color={constructorColor(row.Constructor.constructorId)}
                      title={row.Constructor.name}
                      subtitle={winsLabel(row.wins)}
                      value={formatPoints(row.points)}
                      caption={gapLabel(teamLeader, row.points)}
                    />
                  </li>
                ))}
              </ol>
            </TabsContent>
          </Tabs>

          {series.length > 0 && progression.length > 0 ? (
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle>{dict.standings.progression}</CardTitle>
                <CardDescription>
                  {dict.standings.progressionDescription}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <PointsProgressionChart data={progression} series={series} />
              </CardContent>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
