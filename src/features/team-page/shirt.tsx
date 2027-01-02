"use client";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { defaultKit, ink, type PageData, type Palette } from "./model";
import styles from "./shirt.module.css";

export function Fabric({
  pattern,
  colors,
}: {
  pattern: PageData["pattern"];
  colors: Palette;
}) {
  const id = useId();
  const [base, contrast] = colors;
  return (
    <>
      <path fill={base} d="M0 0h320v334H0z" />
      {pattern === "sash" && (
        <path d="M74 6L260 303" stroke={contrast} strokeWidth="43" />
      )}
      {(pattern === "stripes" || pattern === "hoops") && (
        <path
          transform={pattern === "hoops" ? "rotate(90 160 160)" : undefined}
          d="M96 0v330M160 0v330M224 0v330"
          stroke={contrast}
          strokeWidth="26"
        />
      )}
      {pattern === "halves" && <path fill={contrast} d="M160 0h160v334H160z" />}
      {pattern === "centre" && <path fill={contrast} d="M129 0h62v334h-62z" />}
      {pattern === "chevron" && (
        <path
          fill="none"
          stroke={contrast}
          strokeWidth="35"
          d="M0 31L160 146L320 31"
        />
      )}
      {pattern === "checks" && (
        <>
          <defs>
            <pattern
              id={id}
              width="80"
              height="80"
              patternUnits="userSpaceOnUse"
            >
              <path fill={contrast} d="M0 0h40v40H0zM40 40h40v40H40z" />
            </pattern>
          </defs>
          <path fill={`url(#${id})`} d="M0 0h320v334H0z" />
        </>
      )}
    </>
  );
}

export function Shirt({ page, colors }: { page: PageData; colors: Palette }) {
  const t = useTranslations("teamPage");
  const id = useId();
  const [back, setBack] = useState(false);
  const [primary, secondary, accent] = colors;
  const kit = page.kit ?? defaultKit;
  const long = kit.sleeves === "longSleeves";
  const partner = (
    position: string,
    x: number,
    y: number,
    width: number,
    angle = 0,
  ) => {
    const s = page.partners.find(p => p.position === position);
    if (!s?.name) return null;
    return (
      <g transform={`translate(${x} ${y}) rotate(${angle})`}>
        <rect
          x={-width / 2}
          y={-width * 0.19}
          width={width}
          height={width * 0.38}
          fill={primary}
          rx="3"
        />
        {s.logo ? (
          <image
            href={s.logo}
            x={-width / 2}
            y={-width * 0.18}
            width={width}
            height={width * 0.36}
          />
        ) : (
          <text
            textAnchor="middle"
            dominantBaseline="central"
            fill={ink(primary)}
            fontWeight="900"
            fontSize={Math.min(width * 0.22, width / (s.name.length * 0.74))}
          >
            {s.name}
          </text>
        )}
      </g>
    );
  };
  return (
    <div className={styles.kit}>
      <svg viewBox="0 0 320 334" role="img" aria-label={t("shirt")}>
        <defs>
          <clipPath id={id}>
            <path
              d={
                long
                  ? "M111 12 Q160 40 209 12 L264 33 Q292 42 295 87 L317 282 L273 287 L242 121 Q236 187 244 246 L250 314 Q160 330 70 314 L76 246 Q82 186 78 121 L47 287 L3 282 L25 87 Q28 42 56 33Z"
                  : "M111 12 Q160 40 209 12 L264 33 Q281 40 291 69 L316 132 Q289 151 254 157 L242 121 Q236 187 244 246 L242 259 L247 281 L246 294 L250 314 Q205 323 166 321 Q134 324 70 314 L73 276 L71 263 Q83 201 78 121 L64 157 Q33 150 4 132 L29 69 Q39 40 56 33Z"
              }
            />
          </clipPath>
          <linearGradient id={`${id}fold`}>
            {[
              0.04, 0.155, 0.229, 0.265, 0.311, 0.44, 0.68, 0.712, 0.764, 0.852,
              0.96,
            ].map((v, i) => (
              <stop
                key={v}
                offset={v}
                stopColor={i % 2 ? "white" : "black"}
                stopOpacity={i % 2 ? 0.095 : 0.17}
              />
            ))}
          </linearGradient>
          <pattern
            id={`${id}mesh`}
            width="3"
            height="3"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1" cy="1" r=".65" fill="black" opacity=".22" />
          </pattern>
        </defs>
        <g clipPath={`url(#${id})`}>
          <Fabric pattern={page.pattern} colors={colors} />
          {kit.contrastSleeves && (
            <path
              fill={secondary}
              d="M0 0H60L78 125V310H0ZM320 0H260L242 125V310H320Z"
            />
          )}
          {kit.sidePanels && (
            <path
              fill={accent}
              d="M78 120Q108 169 89 320H66L78 120ZM242 120Q212 169 231 320H254L242 120Z"
            />
          )}
          {kit.shoulderStripes && (
            <path
              stroke={accent}
              strokeWidth="5"
              fill="none"
              d="M40 43L114 15M44 51L118 23M280 43L206 15M276 51L202 23"
            />
          )}
          {kit.cuffs && (
            <path
              d={
                long
                  ? "M0 274L50 280M270 280L320 274"
                  : "M0 126L69 155M251 155L320 126"
              }
              stroke={accent}
              strokeWidth="14"
            />
          )}
          <path
            d="M78 125L64 32M242 125L256 32M73 306Q160 320 247 306"
            fill="none"
            stroke="black"
            opacity=".2"
          />
          {!back && kit.collar === "vNeck" ? (
            <path
              d="M113 10L160 62L207 10Z"
              fill="#141414"
              stroke={accent}
              strokeWidth="10"
              strokeLinejoin="round"
            />
          ) : (
            <ellipse
              cx="160"
              cy={back ? -14 : 5}
              rx="46"
              ry="43"
              fill="#141414"
              stroke={accent}
              strokeWidth="10"
            />
          )}
          {!back && kit.collar === "polo" && (
            <path
              d="M113 11L155 47L121 66L103 18ZM207 11L165 47L199 66L217 18Z"
              fill={accent}
              stroke={primary}
              strokeWidth="2"
            />
          )}
          <path
            d="M66 31Q92 37 112 18M254 31Q228 37 208 18M71 310Q160 322 249 310"
            fill="none"
            stroke={secondary}
            opacity=".42"
            strokeDasharray="2 1"
          />
          <path
            d="M38 52L77 120L68 95ZM282 52L243 120L252 95ZM77 249L149 213L76 239ZM244 257L182 277L244 265Z"
            opacity=".1"
          />
          {!back && page.logo && (
            <image href={page.logo} x="181" y="65" width="38" height="38" />
          )}
          {partner(back ? "back" : "chest", 160, back ? 87 : 139, 143)}
          {partner(
            back ? "right" : "left",
            274,
            102,
            long ? 43 : 51,
            long ? -8 : -21,
          )}
          {partner(
            back ? "left" : "right",
            46,
            102,
            long ? 43 : 51,
            long ? 8 : 21,
          )}
          <path d="M0 0h320v334H0z" fill={`url(#${id}fold)`} />
          <path d="M0 0h320v334H0z" fill={`url(#${id}mesh)`} />
        </g>
      </svg>
      <div>
        {(["front", "back"] as const).map(side => (
          <button
            type="button"
            className="press"
            key={side}
            aria-pressed={back === (side === "back")}
            onClick={() => setBack(side === "back")}
          >
            {t(side)}
          </button>
        ))}
      </div>
    </div>
  );
}
