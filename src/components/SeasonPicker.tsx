"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Spinner } from "@/components/icons";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

interface SeasonPickerProps {
  seasons: number[];
  value: number;
  path: string;
}

export function SeasonPicker({ seasons, value, path }: SeasonPickerProps) {
  const { dict } = useLocale();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selected, setSelected] = useState(String(value));

  useEffect(() => {
    setSelected(String(value));
  }, [value]);

  const handleChange = (next: string) => {
    if (next === selected && !isPending) {
      return;
    }

    setSelected(next);
    startTransition(() => {
      router.push(`${path}?season=${next}`);
    });
  };

  return (
    <>
      {isPending ? (
        <div
          aria-hidden
          className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-sys-blue/20"
        >
          <div className="h-full w-1/3 animate-[progress-bar_1.1s_ease-in-out_infinite] bg-sys-blue motion-reduce:w-full motion-reduce:animate-none" />
        </div>
      ) : null}

      {isPending ? (
        <div
          aria-live="polite"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
        >
          <div className="glass flex items-center gap-2 rounded-full px-4 py-2.5 text-[15px] font-medium">
            <Spinner className="size-4 text-sys-blue motion-reduce:animate-none" />
            {dict.common.loading}
          </div>
        </div>
      ) : null}

      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2 text-[15px] text-muted-foreground">
          <span className={cn(isPending && "text-foreground")}>
            {dict.standings.selectSeason}
          </span>
          <select
            value={selected}
            disabled={isPending}
            onChange={(event) => handleChange(event.target.value)}
            aria-busy={isPending}
            className={cn(
              "h-9 rounded-full bg-fill px-3.5 text-[15px] font-semibold text-foreground outline-none focus-visible:outline-2 focus-visible:outline-sys-blue disabled:cursor-progress pointer-coarse:h-11",
              isPending && "opacity-70",
            )}
          >
            {seasons.map((season) => (
              <option key={season} value={season}>
                {season}
              </option>
            ))}
          </select>
        </label>
      </div>
    </>
  );
}
