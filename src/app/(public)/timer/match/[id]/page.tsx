import { Suspense } from "react";
import { MatchView } from "@/components/timer/match-view";
import { TimerLoading } from "@/components/timer/timer-loading";

export default async function MatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<TimerLoading />}>
      <MatchView id={id} />
    </Suspense>
  );
}
