import { Suspense } from "react";
import { HubView } from "@/components/timer/hub-view";

export default function TimerHubPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-arena-bg" />}>
      <HubView />
    </Suspense>
  );
}
