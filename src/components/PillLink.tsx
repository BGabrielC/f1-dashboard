import type { ReactNode } from "react";

const TONES = {
  blue: "bg-sys-blue text-background",
  muted: "bg-card text-foreground",
};

// Pill-shaped call to action under a Keynote header (tickets, calendar).
export function PillLink({
  href,
  children,
  tone = "blue",
  download,
  external,
}: {
  href: string;
  children: ReactNode;
  tone?: keyof typeof TONES;
  download?: boolean;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      download={download}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={`inline-flex min-h-11 items-center gap-2 rounded-full ${TONES[tone]} px-5 font-rounded text-[15px] font-bold transition-opacity hover:opacity-90`}
    >
      {children}
    </a>
  );
}
