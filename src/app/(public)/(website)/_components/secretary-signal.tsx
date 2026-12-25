// The five panels share a seam, like the pentagons on a match ball.
const panels = [0, 72, 144, 216, 288] as const;
const strands = [-3, -2, -1, 0, 1, 2, 3] as const;

export function SecretarySignal() {
  return (
    <svg
      className="pilot-signal"
      viewBox="-450 -80 900 160"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
    >
      {[-1, 1].map(side => (
        <g key={side} transform={`scale(${side} 1)`}>
          {strands.map(i => (
            <path
              key={i}
              opacity={i === 0 ? 1 : 0.32}
              strokeWidth={i === 0 ? 1.5 : 0.8}
              d={`M470 ${15 + 8 * i} Q390 ${-3 + 6 * i} 330 ${-23 + 4 * i} C222 ${-58 + 18 * i} 206 ${92 - 17 * i} 153 ${18 - 3 * i} S88 ${-12 + 15 * i} 50 ${2 + i * 4}`}
            />
          ))}
          <path
            className="pilot-pulse"
            d="M330 -23 C222 -58 206 92 153 18 S88 -12 50 2"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray="9 91"
          />
          <circle cx="153" cy="18" r="3" fill="white" />
        </g>
      ))}
      <circle r="73" strokeDasharray="1 6" strokeWidth="2" opacity=".65" />
      <circle r="63" opacity=".4" />
      <g className="pilot-ball">
        <circle r="53" fill="#062522" strokeWidth="2" />
        {panels.map(angle => (
          <g key={angle} transform={`rotate(${angle})`}>
            <path
              d="M0 -21V-39L-17 -44L-15 -51M0 -39L17 -44L15 -51"
              strokeWidth="1.5"
            />
            <path
              d="M0 -39L-17 -44L-15 -51Q0 -56 15 -51L17 -44Z"
              fill="currentColor"
              fillOpacity=".42"
            />
            <path
              d="M0 -39L20 -6.5L17 -44L0 -21L31 -43L20 -6.5L45 -33L37 -12Z"
              strokeWidth=".6"
              opacity=".55"
            />
            <circle cy="-39" r="2.4" fill="white" />
            <circle cy="-21" r="2.4" fill="white" />
          </g>
        ))}
        <path
          d="M0 -21L20 -6.5L12 17H-12L-20 -6.5Z"
          fill="currentColor"
          fillOpacity=".25"
          strokeWidth="2"
        />
        <path
          d="M0 -13Q1 -1 13 0Q1 1 0 13Q-1 1 -13 0Q-1 -1 0 -13Z"
          fill="white"
          strokeWidth="1.5"
        />
      </g>
    </svg>
  );
}
