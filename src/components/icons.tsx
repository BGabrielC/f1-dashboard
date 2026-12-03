import type { SVGProps } from "react";
import { cn } from "@/lib/utils";

// Custom icons with rounded strokes in the style of SF Symbols. They inherit
// the text color and are 1em unless a size is given.
type IconProps = SVGProps<SVGSVGElement>;

function Icon({ className, children, ...props }: IconProps) {
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: decorative, always aria-hidden
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn("size-[1em] shrink-0", className)}
      {...props}
    >
      {children}
    </svg>
  );
}

export function ChevronRight(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9.5 5.5 16 12l-6.5 6.5" strokeWidth={2.2} />
    </Icon>
  );
}

export function ChevronLeft(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M14.5 5.5 8 12l6.5 6.5" strokeWidth={2.2} />
    </Icon>
  );
}

export function ChevronDown(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5.5 9.5 12 16l6.5-6.5" strokeWidth={2.2} />
    </Icon>
  );
}

export function ChevronUp(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5.5 14.5 12 8l6.5 6.5" strokeWidth={2.2} />
    </Icon>
  );
}

export function Checkmark(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m5 12.5 4.5 4.5L19 7.5" strokeWidth={2.2} />
    </Icon>
  );
}

export function MagnifyingGlass(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="m15 15 5 5" strokeWidth={2.2} />
    </Icon>
  );
}

export function House(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />
    </Icon>
  );
}

export function Trophy(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0zM7.5 6H4.5c0 3 1.3 4.5 3.3 4.8M16.5 6h3c0 3-1.3 4.5-3.3 4.8M12 13.5V17M8.5 20h7M9.5 17h5v3h-5z" />
    </Icon>
  );
}

export function TrackIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5.5 18c-2-2.2-1.6-6.2.8-8.4 2.2-2 4.4-.8 6.6-2.6 1.8-1.5 2.4-3.4 4.6-2.6 2.6 1 2.2 5.1.6 8.2-1.7 3.3-5.2 6.9-8.6 7.3-1.6.2-3-.4-4-1.9Z" />
    </Icon>
  );
}

export function QuestionCircle(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.6 9.4a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1.1.9-1.1 1.6v.4" />
      <path d="M12 16.8v.2" strokeWidth={2.4} />
    </Icon>
  );
}

export function Stopwatch(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="13.5" r="7" />
      <path d="M12 13.5V10M10 3h4M18.5 7l1.2-1.2" />
    </Icon>
  );
}

export function MapPin(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 20.5s6-5.4 6-10.5a6 6 0 1 0-12 0c0 5.1 6 10.5 6 10.5Z" />
      <circle cx="12" cy="10" r="2" />
    </Icon>
  );
}

export function Spinner({ className, ...props }: IconProps) {
  return (
    <Icon className={cn("animate-spin", className)} {...props}>
      <path d="M12 3.5a8.5 8.5 0 1 1-8.5 8.5" strokeWidth={2.2} />
    </Icon>
  );
}

export function InfoCircle(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5" strokeWidth={2.2} />
      <path d="M12 7.6v.2" strokeWidth={2.6} />
    </Icon>
  );
}

export function ExclamationTriangle(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M10.3 4.6a2 2 0 0 1 3.4 0l7 12.2A2 2 0 0 1 19 19.8H5a2 2 0 0 1-1.7-3z" />
      <path d="M12 9.5v4" strokeWidth={2.2} />
      <path d="M12 16.6v.2" strokeWidth={2.6} />
    </Icon>
  );
}

export function XmarkCircle(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m9 9 6 6m0-6-6 6" strokeWidth={2} />
    </Icon>
  );
}

export function Calendar(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="5" width="17" height="15" rx="3.5" />
      <path d="M3.5 9.5h17M8 3.5V6m8-2.5V6" />
    </Icon>
  );
}

export function Ticket(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3.5 9.4V7.5a1.5 1.5 0 0 1 1.5-1.5h14a1.5 1.5 0 0 1 1.5 1.5v1.9a2.6 2.6 0 0 0 0 5.2v1.9a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-1.9a2.6 2.6 0 0 0 0-5.2" />
      <path d="M14 9v6" strokeDasharray="2 2.2" />
    </Icon>
  );
}

export function ArrowUpRight(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M8 16 16 8" strokeWidth={2.2} />
      <path d="M9.2 8H16v6.8" strokeWidth={2.2} />
    </Icon>
  );
}
