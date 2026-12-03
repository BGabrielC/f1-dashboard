"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useRouter } from "next/navigation";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { MagnifyingGlass } from "@/components/icons";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type { SearchItem } from "@/lib/search";
import { cn } from "@/lib/utils";

// Magnifying glass button that opens a Spotlight-style search dialog.
// Shortcuts: "/" and ⌘K (Ctrl+K) open it, Escape closes it.
export function SearchBox() {
  const { dict } = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const trimmed = query.trim();

    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal },
        );
        const data = (await response.json()) as { results?: SearchItem[] };
        setResults(data.results ?? []);
        setActiveIndex(0);
      } catch {
        // aborted or failed
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (
        (event.key === "/" && !typing) ||
        ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k")
      ) {
        event.preventDefault();
        setOpen(true);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const changeOpen = (next: boolean) => {
    setOpen(next);

    if (!next) {
      setQuery("");
      setResults([]);
      setActiveIndex(0);
    }
  };

  const select = (item: SearchItem) => {
    changeOpen(false);
    router.push(item.href);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();

      if (results.length > 0) {
        setActiveIndex((index) =>
          event.key === "ArrowDown"
            ? Math.min(index + 1, results.length - 1)
            : Math.max(index - 1, 0),
        );
      }
      return;
    }

    if (event.key === "Enter") {
      const item = results[activeIndex];

      if (item) {
        event.preventDefault();
        select(item);
      }
    }
  };

  const hasQuery = query.trim().length > 0;

  return (
    <Dialog.Root open={open} onOpenChange={changeOpen}>
      <Dialog.Trigger
        aria-label={dict.search.hint}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-white/[0.08]"
      >
        <MagnifyingGlass className="size-[22px]" />
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/60 transition-opacity duration-150 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup
          initialFocus={inputRef}
          className="glass fixed top-[max(env(safe-area-inset-top),12vh)] left-1/2 z-50 flex max-h-[70vh] w-[min(40rem,calc(100vw-2rem))] -translate-x-1/2 flex-col overflow-hidden rounded-3xl transition-[opacity,transform] duration-150 data-[ending-style]:scale-[0.98] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0"
        >
          <Dialog.Title className="sr-only">{dict.search.hint}</Dialog.Title>

          <div className="flex items-center gap-3 px-4">
            <MagnifyingGlass className="size-5 text-muted-foreground" />
            <input
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onKeyDown}
              placeholder={dict.search.placeholder}
              aria-label={dict.search.hint}
              role="combobox"
              aria-expanded={hasQuery}
              aria-controls="search-results"
              aria-autocomplete="list"
              aria-activedescendant={
                results[activeIndex] ? `search-item-${activeIndex}` : undefined
              }
              className="h-14 min-w-0 flex-1 bg-transparent text-[20px] outline-none placeholder:text-muted-foreground"
            />
            <Dialog.Close className="shrink-0 rounded-full px-3 py-1.5 text-[15px] text-sys-blue hover:bg-white/[0.08]">
              {dict.search.close}
            </Dialog.Close>
          </div>

          {hasQuery ? (
            <div
              id="search-results"
              role="listbox"
              aria-label={dict.search.hint}
              className="overflow-y-auto border-t-[0.5px] border-border p-2"
            >
              {results.length > 0 ? (
                results.map((item, index) => (
                  <div
                    key={`${item.type}-${item.id}`}
                    id={`search-item-${index}`}
                    role="option"
                    tabIndex={-1}
                    aria-selected={index === activeIndex}
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      select(item);
                    }}
                    className={cn(
                      "flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left",
                      index === activeIndex && "bg-white/[0.12]",
                    )}
                  >
                    <span aria-hidden className="w-5 shrink-0 text-center">
                      {item.flag}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[17px]">
                        {item.name}
                      </span>
                      {item.subtitle ? (
                        <span className="block truncate text-[13px] text-muted-foreground">
                          {item.subtitle}
                        </span>
                      ) : null}
                    </span>
                    <span className="shrink-0 rounded-full bg-fill px-2 py-0.5 text-[12px] text-muted-foreground">
                      {dict.search.types[item.type]}
                    </span>
                  </div>
                ))
              ) : (
                <p className="px-3 py-6 text-center text-[15px] text-muted-foreground">
                  {loading ? dict.common.loading : dict.search.empty}
                </p>
              )}
            </div>
          ) : null}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
