"use client";

import { JbIcon } from "@/components/icons/jb/jb-icon";
import type { RadarItem } from "./attribute-radar";
import { skillTone } from "./skill-meta";

export function AttributeList({
  items,
  max = 10,
}: {
  items: RadarItem[];
  max?: number;
}) {
  return (
    <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map((item, i) => {
        const tone = skillTone(item.value);
        const pct = (item.value / max) * 100;
        return (
          <li key={item.key} className="flex items-center gap-3">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-arena-control border"
              style={{
                color: tone,
                background: `${tone}14`,
                borderColor: `${tone}33`,
              }}
            >
              <JbIcon name={item.icon} size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <span className="truncate text-arena-meta font-bold text-arena-text">
                  {item.label}
                </span>
                <span
                  className="text-arena-section font-black tabular-nums leading-none"
                  style={{ color: tone }}
                >
                  {item.value}
                  <span className="text-arena-label font-bold text-arena-text-muted">
                    /{max}
                  </span>
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-arena-surface-el">
                <div
                  className="h-full rounded-full motion-safe:animate-[jb-bar-grow_600ms_cubic-bezier(.16,1,.3,1)_both]"
                  style={{
                    width: `${pct}%`,
                    background: tone,
                    animationDelay: `${i * 40}ms`,
                  }}
                />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
