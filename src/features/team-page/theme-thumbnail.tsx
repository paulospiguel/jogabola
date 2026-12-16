import { Check } from "lucide-react";
import styles from "./editor.module.css";
import type { PageData } from "./model";

export function ThemeThumbnail({
  page,
  theme,
}: {
  page: PageData;
  theme: PageData["theme"];
}) {
  const [base, paper, accent] = page.colors[theme];
  const commercial = theme === "commercial";
  const community = theme === "community";
  return (
    <span
      className={styles.tile}
      style={{ background: paper, color: base }}
      aria-hidden
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 110 68"
        width="100%"
        height="100%"
        fill="currentColor"
      >
        <circle cx="9" cy="8" r="3" />
        <path
          stroke="currentColor"
          strokeWidth="2"
          d="M15 8h18M52 8h6m4 0h6m4 0h6m4 0h6"
        />
        {community ? (
          <>
            <rect x="5" y="15" width="63" height="31" rx="3" />
            {page.photo && (
              <image
                href={page.photo}
                x="5"
                y="15"
                width="63"
                height="31"
                preserveAspectRatio="xMidYMid slice"
              />
            )}
            <rect x="68" y="15" width="37" height="31" rx="3" fill={accent} />
            <path
              stroke={paper}
              strokeWidth="3"
              d="M10 40h29M73 24h24M73 31h17"
            />
          </>
        ) : (
          <>
            <rect x="6" y="17" width="24" height="6" rx="1" />
            <path
              stroke="currentColor"
              d="M6 27h19M6 30h23M80 20h21M80 24h18M80 28h23"
            />
            <rect x="80" y="34" width="22" height="6" fill={accent} rx="2" />
            {!commercial && page.photo ? (
              <image
                href={page.photo}
                x="6"
                y="33"
                height="16"
                width="25"
                preserveAspectRatio="xMidYMid slice"
              />
            ) : (
              <rect x="6" y="35" height="5" width="20" fill={accent} />
            )}
            <path
              transform={
                commercial ? "translate(33,13)" : "translate(38,16) scale(.85)"
              }
              d="M12 3L18 1Q22 8 27 1L41 6L46 16L36 20L34 16V38H10V16L8 20L0 16L4 6Z"
            />
            <path d="M48 18L64 47" stroke={accent} strokeWidth="3" />
          </>
        )}
        <rect
          x="5"
          y={community ? 49 : 54}
          width="100"
          height={community ? 15 : 10}
          rx="2"
        />
        <path
          stroke={paper}
          strokeWidth="2"
          d="M11 59h14m6 0h11m6 0h13m7 0h11"
        />
        <rect x="86" y="57" width="14" height="4" fill={accent} />
      </svg>
      {page.theme === theme && <Check size={18} />}
    </span>
  );
}
