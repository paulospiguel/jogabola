"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { JbIconName } from "@/components/icons/jb/jb-icon";

export interface RadarItem {
  key: string;
  label: string;
  value: number;
  icon: JbIconName;
}

interface AttributeRadarProps {
  items: RadarItem[];
  max?: number;
  /** Accessible summary, e.g. "Velocidade 7, Finalização 8, …". */
  summary: string;
  /** Accent palette: "primary" (neon lime) or "info" (electric cyan). */
  accent?: "primary" | "info";
  title?: string;
}

const W = 380;
const H = 330;
const CX = W / 2;
const CY = 168;
const R = 100;

function point(index: number, total: number, radius: number): [number, number] {
  const angle = -Math.PI / 2 + (index / total) * Math.PI * 2;
  return [CX + Math.cos(angle) * radius, CY + Math.sin(angle) * radius];
}

const toPoints = (pts: [number, number][]) =>
  pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

export function AttributeRadar({
  items,
  max = 10,
  summary,
  accent = "primary",
  title,
}: AttributeRadarProps) {
  const reduce = useReducedMotion();
  const total = items.length;
  const rings = [0.25, 0.5, 0.75, 1];

  const strokeColor =
    accent === "info"
      ? "var(--color-arena-info)"
      : "var(--color-arena-primary)";
  const fillColor =
    accent === "info"
      ? "color-mix(in srgb, var(--color-arena-info) 30%, transparent)"
      : "color-mix(in srgb, var(--color-arena-primary) 24%, transparent)";
  const outerTint =
    accent === "info"
      ? "color-mix(in srgb, var(--color-arena-info) 4%, transparent)"
      : "color-mix(in srgb, var(--color-arena-primary) 4%, transparent)";

  const data = items.map((item, i) =>
    point(i, total, (Math.max(0, Math.min(max, item.value)) / max) * R),
  );

  return (
    <div className="flex flex-col items-center">
      {title && (
        <div className="mb-2 flex items-center gap-2 self-start">
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: strokeColor }}
          />
          <span className="jb-font-esports text-[12px] font-extrabold italic uppercase tracking-[0.12em] text-arena-text">
            {title}
          </span>
        </div>
      )}

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mx-auto h-auto w-full max-w-[380px]"
        role="img"
        aria-label={summary}
      >
        <title>{summary}</title>
        {rings.map(r => (
          <polygon
            key={r}
            points={toPoints(items.map((_, i) => point(i, total, R * r)))}
            fill={r === 1 ? outerTint : "none"}
            className="stroke-arena-border"
            strokeWidth={r === 1 ? 1.5 : 1}
          />
        ))}
        {items.map((item, i) => {
          const [x, y] = point(i, total, R);
          return (
            <line
              key={item.key}
              x1={CX}
              y1={CY}
              x2={x}
              y2={y}
              className="stroke-arena-border"
              strokeWidth={1}
              strokeOpacity={0.75}
            />
          );
        })}

        <motion.g
          style={{ transformOrigin: `${CX}px ${CY}px` }}
          initial={reduce ? false : { scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 140, damping: 18 }}
        >
          <polygon
            points={toPoints(data)}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
          {data.map(([x, y], i) => (
            <circle
              key={items[i].key}
              cx={x}
              cy={y}
              r={3.5}
              fill={strokeColor}
              className="stroke-arena-bg"
              strokeWidth={1.5}
            />
          ))}
        </motion.g>

        {items.map((item, i) => {
          const [x, y] = point(i, total, R + 32);
          const shortLabel = item.label.slice(0, 11).toUpperCase();
          return (
            <g key={`l-${item.key}`}>
              <text
                x={x}
                y={y - 4}
                textAnchor="middle"
                fontSize={11}
                fontWeight={800}
                className="fill-arena-text-sec"
                style={{
                  fontFamily: "var(--font-exo2), var(--font-inter), sans-serif",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                <tspan className="fill-arena-text">{item.value}</tspan>/{max}
              </text>
              <text
                x={x}
                y={y + 11}
                textAnchor="middle"
                fontSize={10}
                fontWeight={800}
                fontStyle="italic"
                className="fill-arena-text"
                style={{
                  fontFamily: "var(--font-exo2), var(--font-inter), sans-serif",
                  letterSpacing: "0.06em",
                }}
              >
                {shortLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
