"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActive, navItems } from "@/components/navigation";
import { SearchBox } from "@/components/SearchBox";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

// Glass top bar: brand at the left edge, nav centered (desktop), search
// button at the right edge. On mobile the navigation moves to the floating
// tab bar (TabBar).
export function Header() {
  const { dict } = useLocale();
  const pathname = usePathname();

  return (
    <header className="glass sticky top-0 z-40 rounded-none pt-[env(safe-area-inset-top)] shadow-[inset_0_-0.5px_0_rgb(84_84_88/0.65)]">
      <div className="flex w-full items-center gap-3 px-4 py-2 sm:px-6">
        <Link
          href="/"
          className="flex min-h-11 flex-1 shrink-0 items-center font-heading text-[17px] font-semibold"
        >
          {dict.app.name}
        </Link>

        <nav
          aria-label={dict.app.name}
          className="hidden items-center gap-1 rounded-full bg-fill p-1 md:flex"
        >
          {navItems(dict).map((item) => {
            const active = isActive(pathname, item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-[15px] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
                  active && "bg-white/[0.14] text-foreground",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex flex-1 items-center justify-end">
          <SearchBox />
        </div>
      </div>
    </header>
  );
}
