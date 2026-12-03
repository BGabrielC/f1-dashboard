"use client";

import { useState } from "react";
import { driverName } from "@/lib/format";
import type { JolpicaDriver } from "@/lib/jolpica";
import { constructorColor, onColorText } from "@/lib/teamColors";
import { cn } from "@/lib/utils";

interface DriverAvatarProps {
  driver: JolpicaDriver;
  src?: string | null;
  constructorId?: string | null;
  size?: "sm" | "lg" | "xl";
  className?: string;
}

function initials(driver: JolpicaDriver): string {
  return `${driver.givenName.charAt(0)}${driver.familyName.charAt(0)}`.toUpperCase();
}

export function DriverAvatar({
  driver,
  src,
  constructorId,
  size = "lg",
  className,
}: DriverAvatarProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;
  const color = constructorColor(constructorId ?? "");
  const sizeClass =
    size === "xl"
      ? "size-28 text-3xl"
      : size === "lg"
        ? "size-20 text-xl"
        : "size-9 text-xs";

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-foreground/10",
        sizeClass,
        className,
      )}
      style={{ backgroundColor: color }}
    >
      {showImage ? (
        // biome-ignore lint/performance/noImgElement: remote Wikimedia images, no next/image config needed
        <img
          src={src ?? undefined}
          alt={driverName(driver)}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="size-full object-cover object-top"
        />
      ) : (
        <span
          className="font-semibold"
          style={{ color: onColorText(color) }}
          aria-hidden
        >
          {initials(driver)}
        </span>
      )}
    </span>
  );
}
