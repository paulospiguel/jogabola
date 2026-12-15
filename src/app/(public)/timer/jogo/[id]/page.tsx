import { Suspense } from "react";
import { MatchView } from "@/components/timer/match-view";

export default async function MatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="min-h-dvh bg-arena-bg" />}>
      <MatchView id={id} />
    </Suspense>
  );
}
