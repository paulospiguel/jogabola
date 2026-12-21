import { cn } from "@/lib/utils";

/** Placeholder block for content whose shape is already known. */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("jb-skeleton", className)}
      {...props}
    />
  );
}

export { Skeleton };
