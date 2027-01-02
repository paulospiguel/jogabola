"use client";

import { useTranslations } from "next-intl";
import { LoadingStatus } from "@/components/ui/page-loader";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Structural loading placeholder for the Arena dashboard's first paint.
 * Mirrors the real layout (topbar, next-action/event hero, squad list) so
 * content doesn't jump once data arrives, using the same layout classes as
 * `ArenaDashboard`. Deliberately does not use `h-screen` or fixed/full-page
 * positioning — it renders inline inside `<main>`, so the sidebar, mobile
 * topbar and bottom nav (all rendered by the Arena layout, outside this
 * component) stay mounted and visible while this shows.
 */
export function DashboardSkeleton() {
  const t = useTranslations("arenaDashboard");

  return (
    <div className="jb-page">
      <div className="jb-page-inner">
        <header className="jb-topbar">
          <div className="flex flex-col gap-2" aria-hidden="true">
            <Skeleton className="h-3 w-20 rounded-full" />
            <div className="flex items-center gap-2">
              <Skeleton className="size-6 rounded-full" />
              <Skeleton className="h-5 w-32 rounded-arena-control" />
            </div>
          </div>
          <LoadingStatus label={t("loadingArena")} />
        </header>

        <div className="jb-dashboard-grid" aria-hidden="true">
          <section className="jb-stack">
            <div className="jb-hero-card">
              <Skeleton className="mb-3 h-4 w-24 rounded-full" />
              <Skeleton className="mb-3 h-5 w-2/3 rounded-arena-control" />
              <div className="flex flex-wrap gap-3">
                <Skeleton className="h-3 w-16 rounded-full" />
                <Skeleton className="h-3 w-16 rounded-full" />
                <Skeleton className="h-3 w-20 rounded-full" />
              </div>
            </div>

            <div className="jb-stat-grid">
              {[0, 1, 2].map(i => (
                <div className="jb-card h-16 p-3" key={`hero-stat-${i}`}>
                  <Skeleton className="h-full" />
                </div>
              ))}
            </div>
          </section>

          <aside className="jb-stack">
            <section>
              <Skeleton className="mb-2 h-3 w-24 rounded-full" />
              <div className="jb-stack">
                {[0, 1].map(i => (
                  <div className="jb-card h-14 p-3" key={`week-row-${i}`}>
                    <Skeleton className="h-full" />
                  </div>
                ))}
              </div>
            </section>

            <section>
              <Skeleton className="mb-2 h-3 w-16 rounded-full" />
              <div className="jb-stack">
                {[0, 1, 2].map(i => (
                  <div className="jb-card h-14 p-3" key={`squad-row-${i}`}>
                    <Skeleton className="h-full" />
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
