"use client";

import dynamic from "next/dynamic";

// three.js (~600 kB) and the GLB models only load where an avatar is shown.
export const Avatar3D = dynamic(() => import("./avatar-3d-canvas"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full animate-pulse rounded-2xl bg-arena-surface/40" />
  ),
});
