"use client";

import { LargeTitle } from "@/components/PageTitle";
import { Widget, WidgetGrid } from "@/components/Widget";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type { FaqSection } from "@/lib/i18n/types";

// Points scale drawn as bars: height is proportional to the points and each
// bar has its position and value written out. `max` is shared by every scale
// in the question so they can be compared.
function PointsScale({
  scale,
  max,
  unit,
}: {
  scale: number[];
  max: number;
  unit: string;
}) {
  return (
    <ol className="mt-auto grid auto-cols-fr grid-flow-col items-end gap-1.5 pt-4 sm:gap-3">
      {scale.map((points, index) => (
        <li
          key={`P${index + 1}`}
          className="flex flex-col items-center gap-1.5"
        >
          <span className="text-[15px] font-extrabold tabular-nums sm:text-[17px]">
            {points}
            <span className="sr-only"> {unit}</span>
          </span>
          <span
            aria-hidden
            className="w-full rounded-t-md bg-current opacity-90"
            style={{ height: `${Math.max((points / max) * 120, 6)}px` }}
          />
          <span className="text-[12px] font-bold text-muted-foreground tabular-nums sm:text-[13px]">
            P{index + 1}
          </span>
        </li>
      ))}
    </ol>
  );
}

const TINT_TEXT = {
  blue: "text-sys-blue",
  orange: "text-sys-orange",
  red: "text-sys-red",
  purple: "text-sys-purple",
} as const;

function sectionTint(
  section: FaqSection,
  scaleIndex: number,
): keyof typeof TINT_TEXT {
  if (section.scale) {
    return scaleIndex === 0 ? "blue" : "orange";
  }

  // A stopped race is a red flag; the fastest lap is purple.
  return section.split ? "red" : "purple";
}

export function FaqView() {
  const { dict } = useLocale();

  return (
    <div className="flex flex-col gap-10">
      <LargeTitle title={dict.faq.title} subtitle={dict.faq.description} />

      {dict.faq.items.map((item) => {
        let scaleCount = 0;
        const maxPoints = Math.max(
          ...item.sections.flatMap((section) => section.scale ?? [0]),
        );

        return (
          <article key={item.question} className="flex flex-col gap-6">
            <header className="flex max-w-2xl flex-col gap-3">
              <h2 className="font-serif text-[clamp(30px,5vw,44px)] leading-tight font-semibold tracking-[-0.01em] text-balance">
                {item.question}
              </h2>
              <p className="text-[17px] text-muted-foreground">{item.intro}</p>
            </header>

            <WidgetGrid className="auto-rows-auto">
              {item.sections.map((section) => {
                const tint = sectionTint(section, scaleCount);

                if (section.scale) {
                  scaleCount += 1;
                }

                return (
                  <Widget
                    key={section.title}
                    title={section.title}
                    tint={tint}
                    size={
                      (section.scale && section.scale.length > 8) ||
                      (!section.scale && !section.split)
                        ? "full"
                        : "md"
                    }
                  >
                    {section.text ? (
                      <p className="font-sans text-[15px] text-muted-foreground">
                        {section.text}
                      </p>
                    ) : null}

                    {section.scale ? (
                      <div className={TINT_TEXT[tint]}>
                        <PointsScale
                          scale={section.scale}
                          max={maxPoints}
                          unit={dict.home.pointsShort}
                        />
                      </div>
                    ) : null}

                    {section.split ? (
                      <dl className="mt-auto grid grid-cols-2 gap-3 pt-3">
                        {section.split.map((entry) => (
                          <div
                            key={entry.label}
                            className="flex flex-col-reverse gap-1 rounded-xl bg-elevated p-3"
                          >
                            <dt className="text-[13px] font-semibold text-muted-foreground">
                              {entry.label}
                            </dt>
                            <dd className="text-[20px] leading-tight font-extrabold">
                              {entry.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    ) : null}
                  </Widget>
                );
              })}
            </WidgetGrid>
          </article>
        );
      })}
    </div>
  );
}
