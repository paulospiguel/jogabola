import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";

export default async function JourneyLoading() {
  const t = await getTranslations("personalJourney");
  return (
    <div className="mx-auto max-w-[1080px] px-4 pt-3 md:px-7" aria-busy="true">
      <h1 className="mb-3 text-arena-section font-bold text-arena-text">
        {t("title")}
      </h1>
      <Skeleton className="h-36 rounded-arena-card bg-arena-surface-el sm:h-44" />
      <div aria-hidden className="mt-6 grid gap-5 lg:grid-cols-2">
        <Skeleton className="h-36 rounded-arena-card bg-arena-surface-el" />
        <Skeleton className="h-44 rounded-arena-card bg-arena-surface-el" />
      </div>
    </div>
  );
}
