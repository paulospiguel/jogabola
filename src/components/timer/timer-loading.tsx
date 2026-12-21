"use client";

import { LoadingStatus } from "@/components/ui/page-loader";
import { Skeleton } from "@/components/ui/skeleton";

export function TimerLoading() {
  return (
    <main
      className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-4 pt-4"
      aria-busy="true"
    >
      <LoadingStatus className="min-h-11" />
      <div aria-hidden="true" className="mt-6 space-y-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="mx-auto size-56 rounded-full" />
        <Skeleton className="h-12 rounded-xl" />
      </div>
    </main>
  );
}
