"use client";

import dynamic from "next/dynamic";
import { LoadingAnnouncement } from "@/components/ui/page-loader";
import { Skeleton } from "@/components/ui/skeleton";

// three.js (~600 kB) and the GLB models only load where an avatar is shown.
export const Avatar3D = dynamic(() => import("./avatar-3d-canvas"), {
  ssr: false,
  loading: () => (
    <>
      <LoadingAnnouncement />
      <Skeleton className="h-full w-full rounded-2xl bg-arena-surface/40" />
    </>
  ),
});
