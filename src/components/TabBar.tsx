"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActive, navItems } from "@/components/navigation";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

// Floating glass tab bar (iOS 26), small screens only.
export function TabBar() {
  const { dict } = useLocale();
  const pathname = usePathname();

  return (
    <nav
      aria-label={dict.app.name}
      className="glass fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+12px)] z-40 mx-auto flex max-w-md justify-between rounded-full p-1.5 md:hidden"
    >
      {navItems(dict).map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[10px] font-semibold text-muted-foreground transition-colors",
              active && "bg-white/[0.14] text-foreground",
            )}
          >
            <Icon className="size-[22px]" />
            <span className="max-w-full truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
