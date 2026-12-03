"use client";

import Link from "next/link";
import { CircuitLayout } from "@/components/CircuitLayout";
import { MapPin } from "@/components/icons";
import { LargeTitle } from "@/components/PageTitle";
import { SeasonPicker } from "@/components/SeasonPicker";
import type { CircuitLayoutShape } from "@/lib/circuitLayouts";
import type { SeasonCircuit } from "@/lib/circuits";
import { formatDate } from "@/lib/format";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { constructorColor } from "@/lib/teamColors";

interface CircuitsViewProps {
  season: number;
  seasons: number[];
  circuits: SeasonCircuit[];
  layouts: Record<string, CircuitLayoutShape>;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function CircuitsView({
  season,
  seasons,
  circuits,
  layouts,
}: CircuitsViewProps) {
  const { locale, dict } = useLocale();

  const months: { label: string; items: SeasonCircuit[] }[] = [];

  for (const item of circuits) {
    const label = capitalize(formatDate(item.date, locale, { month: "long" }));
    const last = months.at(-1);

    if (last?.label === label) {
      last.items.push(item);
    } else {
      months.push({ label, items: [item] });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <LargeTitle
        title={dict.circuits.title}
        subtitle={`${dict.common.season} ${season}`}
        action={
          <SeasonPicker seasons={seasons} value={season} path="/circuits" />
        }
      />

      {months.map((month) => (
        <section key={month.label} className="flex flex-col gap-3">
          <h2 className="px-1 font-rounded text-[20px] font-bold text-muted-foreground">
            {month.label}
          </h2>

          <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {month.items.map((item) => {
              const winner = item.topThree[0];

              return (
                <li key={item.round}>
                  <Link
                    href={`/circuits/${item.circuitId}?season=${season}&round=${item.round}`}
                    className="flex h-full flex-col gap-3 rounded-2xl bg-card p-4 font-rounded transition-colors hover:bg-[#232326]"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[13px] font-bold text-muted-foreground">
                        {formatDate(item.date, locale, {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                      {!item.completed ? (
                        <span className="text-[13px] font-bold text-sys-yellow">
                          {dict.circuits.upcoming}
                        </span>
                      ) : null}
                    </div>

                    <div className="mx-auto h-28 w-full max-w-24 text-foreground">
                      {layouts[item.circuitId] ? (
                        <CircuitLayout
                          layout={layouts[item.circuitId]}
                          label={`${dict.circuits.layout}: ${item.circuit.circuitName}`}
                          strokeWidth={2.5}
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center rounded-lg bg-white text-muted-foreground">
                          <MapPin className="size-6" />
                        </div>
                      )}
                    </div>

                    <div className="mt-auto flex min-w-0 flex-col">
                      <span className="line-clamp-2 text-[16px] leading-tight font-bold">
                        {item.raceName}
                      </span>
                      <span className="mt-0.5 line-clamp-2 text-[13px] leading-tight font-semibold">
                        {item.circuit.circuitName}
                      </span>
                      <span className="truncate text-[13px] font-semibold text-muted-foreground">
                        {item.circuit.Location.locality},{" "}
                        {item.circuit.Location.country}
                      </span>
                    </div>

                    {winner ? (
                      <span className="flex items-center gap-2 border-t-[0.5px] border-border pt-2.5 text-[14px] font-bold">
                        <span
                          aria-hidden
                          className="h-4 w-1 shrink-0 rounded-full"
                          style={{
                            backgroundColor: constructorColor(
                              winner.constructor.constructorId,
                            ),
                          }}
                        />
                        <span className="truncate">
                          {winner.driver.familyName}
                        </span>
                        <span className="ml-auto text-[12px] font-semibold text-muted-foreground">
                          {dict.race.winner}
                        </span>
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <p className="text-[13px] text-muted-foreground">
        {dict.circuits.layoutCredit}
      </p>
    </div>
  );
}
