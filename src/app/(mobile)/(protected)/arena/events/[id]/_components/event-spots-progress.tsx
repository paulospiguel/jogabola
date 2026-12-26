import { Field, FieldLabel } from "@/components/ui/field";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface EventSpotsProgressProps {
  filledSpots: number;
  totalSpots: number;
  label: string;
  className?: string;
}

export function EventSpotsProgress({
  filledSpots,
  totalSpots,
  label,
  className,
}: EventSpotsProgressProps) {
  const percentage = totalSpots > 0 ? (filledSpots / totalSpots) * 100 : 0;

  return (
    <Field className={cn("w-full", className)}>
      <FieldLabel
        htmlFor="event-spots-progress"
        className="flex justify-between w-full text-arena-text"
      >
        <div className="flex justify-between w-full text-arena-text">
          <span>{label}</span>
          <span className="text-arena-text-sec">
            {filledSpots}/<b className="text-arena-primary">{totalSpots}</b>
          </span>
        </div>
      </FieldLabel>
      <Progress
        aria-label={label}
        value={percentage}
        id="event-spots-progress"
        className="h-1.5 bg-arena-border [&_[data-slot=progress-indicator]]:bg-arena-primary [&_[data-slot=progress-indicator]]:shadow-[0_0_12px_color-mix(in_srgb,var(--color-arena-primary)_30%,transparent)] arena-light:shadow-none"
      />
    </Field>
  );
}
