import { cn } from "@/lib/utils";

// Row of large figures with their label underneath, keynote style.
export function StatRow({
  items,
  className,
}: {
  items: { label: string; value: string }[];
  className?: string;
}) {
  return (
    <dl
      className={cn(
        "grid grid-cols-3 gap-x-4 gap-y-8 text-center sm:grid-cols-6",
        className,
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="flex flex-col-reverse items-center">
          <dt className="mt-2 text-[15px] text-muted-foreground">
            {item.label}
          </dt>
          <dd className="font-heading text-[clamp(32px,5vw,48px)] leading-none font-semibold tracking-tight tabular-nums">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
