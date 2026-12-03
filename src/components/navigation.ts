import type { ComponentType, SVGProps } from "react";
import { House, QuestionCircle, TrackIcon, Trophy } from "@/components/icons";
import type { Dictionary } from "@/lib/i18n/types";

export interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

export function navItems(dict: Dictionary): NavItem[] {
  return [
    { href: "/", label: dict.nav.home, icon: House },
    { href: "/standings", label: dict.nav.standings, icon: Trophy },
    { href: "/circuits", label: dict.nav.circuits, icon: TrackIcon },
    { href: "/faq", label: dict.nav.faq, icon: QuestionCircle },
  ];
}

export function isActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }

  // Driver and constructor pages belong to their parent section.
  if (
    href === "/standings" &&
    (pathname.startsWith("/driver") || pathname.startsWith("/constructor"))
  ) {
    return true;
  }

  return pathname.startsWith(href);
}
