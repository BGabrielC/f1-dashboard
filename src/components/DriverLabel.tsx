import Link from "next/link";
import { flagEmoji } from "@/lib/flags";
import { driverName } from "@/lib/format";
import type { JolpicaDriver } from "@/lib/jolpica";
import { cn } from "@/lib/utils";

interface DriverLabelProps {
  driver: JolpicaDriver;
  season?: number;
  className?: string;
  showFlag?: boolean;
}

export function DriverLabel({
  driver,
  season,
  className,
  showFlag = true,
}: DriverLabelProps) {
  const href = season
    ? `/driver/${driver.driverId}?season=${season}`
    : `/driver/${driver.driverId}`;

  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-1.5 font-medium hover:text-primary hover:underline",
        className,
      )}
    >
      {showFlag && flagEmoji(driver.nationality) ? (
        <span aria-hidden>{flagEmoji(driver.nationality)}</span>
      ) : null}
      {driverName(driver)}
    </Link>
  );
}
