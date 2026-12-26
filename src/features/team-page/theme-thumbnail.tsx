import styles from "./editor.module.css";
import type { PageData } from "./model";

/** A small wireframe of each layout, drawn with the team's own colours. */
export function ThemeThumbnail({
  page,
  theme,
}: {
  page: PageData;
  theme: PageData["theme"];
}) {
  const [club, paper, accent] = page.colors[theme];
  return (
    <span className={styles.tile} data-theme={theme} aria-hidden>
      <svg viewBox="0 0 120 80" width="100%" height="100%" role="presentation">
        <rect width="120" height="80" fill={paper} />
        {theme === "commercial" && (
          <>
            <rect width="120" height="8" fill={club} />
            <rect y="8" width="120" height="34" fill={club} />
            <path d="M74 8h16l-18 34H56z" fill={accent} />
            <rect x="8" y="16" width="52" height="8" rx="1" fill={paper} />
            <rect
              x="8"
              y="28"
              width="30"
              height="3"
              fill={paper}
              opacity=".6"
            />
            <path
              d="M92 16l7-3 4 4 7-4 5 8-6 3v14H92V24l-6-3z"
              fill={paper}
              opacity=".9"
            />
            <rect
              x="8"
              y="38"
              width="104"
              height="16"
              rx="2"
              fill={paper}
              stroke={club}
              strokeWidth="1.5"
            />
            <rect x="12" y="43" width="12" height="7" fill={club} />
            <rect x="30" y="44" width="30" height="2.5" fill={club} />
            <rect
              x="30"
              y="48"
              width="20"
              height="2"
              fill={club}
              opacity=".5"
            />
            <rect
              x="0"
              y="60"
              width="120"
              height="20"
              fill={club}
              opacity=".1"
            />
            <rect x="8" y="64" width="22" height="12" fill={club} />
            <rect x="36" y="64" width="22" height="12" fill={accent} />
            <rect x="64" y="64" width="22" height="12" fill={club} />
            <rect
              x="92"
              y="64"
              width="20"
              height="12"
              fill={club}
              opacity=".5"
            />
          </>
        )}
        {theme === "recreational" && (
          <>
            <rect x="8" y="6" width="104" height="1" fill={club} opacity=".5" />
            <circle
              cx="60"
              cy="14"
              r="4"
              fill="none"
              stroke={club}
              strokeWidth="1.5"
            />
            <rect x="34" y="21" width="52" height="6" fill={club} />
            <rect x="8" y="30" width="104" height="1.2" fill={club} />
            <rect x="8" y="32" width="104" height="0.8" fill={club} />
            <rect
              x="8"
              y="38"
              width="64"
              height="20"
              fill={club}
              opacity=".18"
            />
            <path d="M8 58l20-14 14 9 12-7 18 12z" fill={club} opacity=".45" />
            {[0, 1, 2, 3, 4].map(i => (
              <rect
                key={i}
                x="8"
                y={62 + i * 3.4}
                width={i % 2 ? 56 : 64}
                height="1.6"
                fill={club}
                opacity=".6"
              />
            ))}
            <rect x="78" y="38" width="34" height="14" fill={club} />
            <rect x="82" y="42" width="14" height="2" fill={accent} />
            <rect x="82" y="46" width="22" height="2" fill={paper} />
            {[0, 1, 2, 3].map(i => (
              <g key={i}>
                <rect
                  x="78"
                  y={58 + i * 5}
                  width="16"
                  height="1.6"
                  fill={club}
                />
                <rect
                  x="96"
                  y={59 + i * 5}
                  width="16"
                  height="0.8"
                  fill={club}
                  opacity=".5"
                />
              </g>
            ))}
          </>
        )}
        {theme === "community" && (
          <>
            <rect x="0" y="0" width="26" height="80" fill={club} />
            <circle cx="13" cy="12" r="6" fill={accent} />
            {[0, 1, 2].map(i => (
              <rect
                key={i}
                x="5"
                y={26 + i * 9}
                width="16"
                height="6"
                rx="3"
                fill={paper}
                opacity={i ? 0.35 : 0.9}
              />
            ))}
            <rect x="32" y="6" width="82" height="30" rx="8" fill={club} />
            <rect x="38" y="24" width="34" height="5" rx="2" fill={paper} />
            <circle cx="98" cy="16" r="6" fill={accent} opacity=".9" />
            <rect
              x="32"
              y="41"
              width="38"
              height="16"
              rx="8"
              fill={accent}
              transform="rotate(-2 51 49)"
            />
            <rect
              x="76"
              y="41"
              width="38"
              height="16"
              rx="8"
              fill={club}
              opacity=".18"
            />
            {[0, 1, 2].map(i => (
              <circle
                key={i}
                cx={42 + i * 20}
                cy="68"
                r="7"
                fill={accent}
                opacity={1 - i * 0.2}
              />
            ))}
            <rect
              x="92"
              y="62"
              width="22"
              height="12"
              rx="6"
              fill={club}
              opacity=".3"
            />
          </>
        )}
      </svg>
    </span>
  );
}
