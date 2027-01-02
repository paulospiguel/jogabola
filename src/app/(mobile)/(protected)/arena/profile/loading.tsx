import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
export default async function Loading() {
  const t = await getTranslations("profilePage");
  return (
    <div className="pf-page" aria-busy="true">
      <h1>{t("header.eyebrow")}</h1>
      <div className="pf-stack" aria-hidden="true">
        <Skeleton className="rounded-arena-card h-52 bg-arena-surface-el my-5" />
        {["visibility", "rating", "team", "role"].map(id => (
          <div key={id} className="pf-inline py-3">
            <Skeleton className="rounded-full size-12 bg-arena-surface-el" />
            <div className="flex-1">
              <Skeleton className="bg-arena-surface-el rounded-full w-1/2 h-3" />
              <Skeleton className="bg-arena-surface-el mt-2 rounded-full w-4/5 h-2.5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
