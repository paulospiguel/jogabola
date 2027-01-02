const formation = [
  [9, 150, 22],
  [11, 67, 61],
  [10, 150, 61],
  [7, 233, 61],
  [8, 110, 100],
  [6, 190, 100],
  [3, 36, 140],
  [4, 110, 148],
  [5, 190, 148],
  [2, 264, 140],
  [1, 150, 179],
];

/** Decorative formation, independent of the attendance list. */
export function TacticalPitch() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 200"
      className="block w-full rounded-arena-control bg-[#078531]"
    >
      <path
        fill="#11a035"
        d="M0 0h300v20H0zm0 40h300v20H0zm0 40h300v20H0zm0 40h300v20H0zm0 40h300v20H0z"
      />
      <g fill="none" stroke="white" strokeWidth="2">
        <rect x="5" y="5" width="290" height="190" rx="3" />
        <path d="M5 100h290M78 5v35h144V5M118 5v14h64V5M78 195v-35h144v35M118 195v-14h64v14" />
        <circle cx="150" cy="100" r="23" />
      </g>
      {formation.map(([n, x, y]) => {
        const bright = [1, 6, 8, 9].includes(n);
        return (
          <g key={n} transform={`translate(${x} ${y})`}>
            <path
              d="M-6 -16Q0 -10 6 -16L14 -13L20 -3L13 1L11 -3V16H-11V-3L-13 1L-20 -3L-14 -13Z"
              strokeLinejoin="round"
              strokeWidth="1.6"
              fill={bright ? "#c6ff00" : "var(--arena-night)"}
              stroke={bright ? "var(--arena-night)" : "white"}
            />
            <text
              y="9"
              textAnchor="middle"
              className="font-display font-bold"
              fontSize="22"
              fill={bright ? "var(--arena-night)" : "white"}
            >
              {n}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
