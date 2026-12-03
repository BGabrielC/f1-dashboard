import Link from "next/link";
import { flagEmoji } from "@/lib/flags";
import type { JolpicaConstructor } from "@/lib/jolpica";
import { constructorColor } from "@/lib/teamColors";
import { cn } from "@/lib/utils";

interface ConstructorLabelProps {
  team: JolpicaConstructor;
  season?: number;
  className?: string;
  showColor?: boolean;
  showFlag?: boolean;
}

export function ConstructorLabel({
  team,
  season,
  className,
  showColor = true,
  showFlag = true,
}: ConstructorLabelProps) {
  const href = season
    ? `/constructor/${team.constructorId}?season=${season}`
    : `/constructor/${team.constructorId}`;
  const flag = flagEmoji(team.nationality);

  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-1.5 font-medium hover:text-primary hover:underline",
        className,
      )}
    >
      {showColor ? (
        <span
          aria-hidden
          className="inline-block size-2.5 rounded-full"
          style={{
            backgroundColor: constructorColor(team.constructorId),
          }}
        />
      ) : null}
      {showFlag && flag ? <span aria-hidden>{flag}</span> : null}
      {team.name}
    </Link>
  );
}
