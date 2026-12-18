import { Suspense } from "react";
import { HubView } from "@/components/timer/hub-view";
import { TimerLoading } from "@/components/timer/timer-loading";

export default function TimerHubPage() {
  return (
    <Suspense fallback={<TimerLoading />}>
      <HubView />
    </Suspense>
  );
}
