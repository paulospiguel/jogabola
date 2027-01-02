"use client";

import { useEffect, useState } from "react";
import { scoreDigits } from "./score-digits";

/** Text whose changed digits roll like a scoreboard. Plain text at rest. */
export function ScoreText({ children }: { children: string }) {
  const [score, setScore] = useState({ now: children, before: "" });
  if (score.now !== children) setScore({ now: children, before: score.now });

  useEffect(() => {
    if (!score.before) return;
    const id = setTimeout(
      () => setScore(current => ({ ...current, before: "" })),
      400,
    );
    return () => clearTimeout(id);
  }, [score]);

  if (!score.before) return <>{score.now}</>;
  return (
    <>
      <span className="sr-only">{score.now}</span>
      <span aria-hidden="true">
        {scoreDigits(score.before, score.now).map(({ key, from, to }) =>
          from === undefined ? (
            to
          ) : (
            <span key={`${key}-${to}`} className="score-digit">
              <span>{from}</span>
              <span>{to}</span>
            </span>
          ),
        )}
      </span>
    </>
  );
}
