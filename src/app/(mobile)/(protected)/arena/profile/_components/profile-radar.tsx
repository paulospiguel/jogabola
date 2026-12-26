import { OUTFIELD_SKILLS, type SelfAssessment } from "@/lib/self-assessment";

export function ProfileRadar({ rating }: { rating: SelfAssessment }) {
  const values = OUTFIELD_SKILLS.map(k => rating[k]);
  if (rating.primaryPosition === "GK" && rating.goalkeeping != null)
    values.push(rating.goalkeeping);
  const points = (scores: number[]) =>
    scores
      .map((score, i) => {
        const a = (2 * Math.PI * i) / scores.length;
        return [
          50 + Math.round(score * 4.6 * Math.sin(a)),
          50 - Math.round(score * 4.6 * Math.cos(a)),
        ].join(",");
      })
      .join(" ");
  return (
    <svg viewBox="0 0 100 100" className="pf-radar" aria-hidden="true">
      {[10, 7, 4].map(n => (
        <polygon
          key={n}
          points={points(values.map(() => n))}
          stroke="currentColor"
          opacity=".3"
          strokeWidth="1.8"
          fill="none"
        />
      ))}
      <polygon
        points={points(values)}
        stroke="currentColor"
        strokeWidth="2.7"
        fill="currentColor"
        fillOpacity=".19"
      />
    </svg>
  );
}
