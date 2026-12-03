import { cn } from "cn";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "animate-pulse rounded-md bg-elevated motion-reduce:animate-none",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
