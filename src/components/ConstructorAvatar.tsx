"use client";

import { useState } from "react";
import { constructorInitials } from "@/lib/format";
import type { JolpicaConstructor } from "@/lib/jolpica";
import { constructorColor, onColorText } from "@/lib/teamColors";
import { cn } from "@/lib/utils";

interface ConstructorAvatarProps {
  team: JolpicaConstructor;
  src?: string | null;
  size?: "sm" | "lg" | "xl";
  className?: string;
}

export function ConstructorAvatar({
  team,
  src,
  size = "lg",
  className,
}: ConstructorAvatarProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;
  const color = constructorColor(team.constructorId);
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
        showImage ? "bg-white" : undefined,
        className,
      )}
      style={showImage ? undefined : { backgroundColor: color }}
    >
      {showImage ? (
        // biome-ignore lint/performance/noImgElement: remote Wikimedia images, no next/image config needed
        <img
          src={src ?? undefined}
          alt={team.name}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="size-full object-contain p-2"
        />
      ) : (
        <span
          className="font-semibold"
          style={{ color: onColorText(color) }}
          aria-hidden
        >
          {constructorInitials(team.name)}
        </span>
      )}
    </span>
  );
}
