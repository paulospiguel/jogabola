import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { SheetContent, SheetTitle } from "@/components/ui/sheet";
export function ChoiceMark({ checked }: { checked: boolean }) {
  return (
    <span aria-hidden className="journey-mark" data-checked={checked}>
      {checked && <Check size={16} strokeWidth={2.5} />}
    </span>
  );
}
export function ChoiceSheet({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <SheetContent
      side="bottom"
      className="journey-sheet"
      aria-describedby={undefined}
    >
      <SheetTitle>{title}</SheetTitle>
      {children}
    </SheetContent>
  );
}
