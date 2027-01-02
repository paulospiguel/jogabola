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
            <rect width="120" height="80" fill={paper} />
            <circle cx="95" cy="8" r="30" fill={club} opacity=".5" />
            <rect
              x="14"
              y="4"
              width="92"
              height="9"
              rx="4.5"
              fill="none"
              stroke={accent}
              strokeOpacity=".6"
            />
            <circle cx="20" cy="8.5" r="2.4" fill={accent} />
            <rect
              x="34"
              y="7.5"
              width="14"
              height="2"
              fill={paper === "#ffffff" ? club : "#fff"}
              opacity=".7"
            />
            <rect
              x="52"
              y="7.5"
              width="14"
              height="2"
              fill="#fff"
              opacity=".4"
            />
            <rect
              x="30"
              y="20"
              width="60"
              height="7"
              rx="1"
              fill="#fff"
              opacity=".9"
            />
            <rect
              x="42"
              y="30"
              width="36"
              height="2"
              fill="#fff"
              opacity=".45"
            />
            <circle
              cx="60"
              cy="46"
              r="17"
              fill="none"
              stroke={accent}
              strokeOpacity=".35"
              strokeDasharray="2 2"
            />
            <circle cx="60" cy="46" r="11" fill="none" stroke={accent} />
            <circle cx="60" cy="29.5" r="1.8" fill={accent} />
            <path
              d="M54 42l4-2 2 2 2-2 4 2 2 5-3 1v8h-12v-8l-3-1z"
              fill={club}
            />
            <path
              d="M6 62h50l6 6v10H6z"
              fill={club}
              opacity=".35"
              stroke={accent}
              strokeOpacity=".5"
            />
            <path
              d="M64 62h50v16H70l-6-6z"
              fill={club}
              opacity=".35"
              stroke={accent}
              strokeOpacity=".5"
            />
            <rect x="12" y="67" width="22" height="2" fill={accent} />
            <rect x="72" y="67" width="22" height="2" fill={accent} />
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
