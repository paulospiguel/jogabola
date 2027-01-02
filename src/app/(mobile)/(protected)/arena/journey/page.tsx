import { ArrowLeft, LockKeyhole } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { JbAvatar } from "@/components/arena/avatar";
import { getMyJourney } from "@/features/journey/server";
import { JourneyView } from "./_components/journey-view";
import "./journey.css";

export default async function PersonalJourneyPage() {
  const journey = await getMyJourney();
  if (!journey) redirect("/auth");
  const t = await getTranslations();
  return (
    <div className="personal-journey mx-auto w-full max-w-[1080px] px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-1 text-arena-text md:px-7 md:pb-12">
      <div className="flex items-center justify-between gap-3 py-1 md:py-2">
        <Link
          href="/arena/profile"
          className="press inline-flex min-h-11 items-center gap-2 text-arena-body font-bold text-arena-text-sec hover:text-arena-primary"
        >
          <ArrowLeft size={17} aria-hidden />
          {t("arenaNav.profile")}
        </Link>
        <span className="inline-flex items-center gap-1.5 text-arena-meta font-bold text-arena-text-sec">
          <LockKeyhole size={14} aria-hidden />
          {t("personalJourney.private")}
        </span>
      </div>
      <header className="relative isolate overflow-hidden rounded-arena-card border border-arena-border bg-arena-night text-white">
        <div
          className="journey-field pointer-events-none absolute inset-y-0 right-0 -z-10 w-[78%] md:w-[64%]"
          aria-hidden
        >
          <div className="journey-shot">
            <Image
              src="/images/arena/campo.webp"
              fill
              sizes="(min-width: 1000px) 660px, 80vw"
              className="object-cover"
              alt=""
              priority
            />
            <svg
              viewBox="0 0 390 219"
              fill="none"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                d="M297 147 C317 137 331 110 329 74"
                strokeWidth="2"
                strokeDasharray="5 6"
                strokeLinecap="round"
              />
              <circle cx="297" cy="147" r="3" fill="currentColor" />
              <circle cx="329" cy="74" r="3" fill="currentColor" />
              <circle cx="329" cy="74" r="7" strokeWidth="1.5" />
            </svg>
          </div>
        </div>
        <div className="relative flex min-h-36 flex-col justify-center gap-4 py-6 pl-5 pr-[25%] sm:min-h-44 sm:pl-8">
          <h1 className="font-display wrap-anywhere text-arena-display font-bold uppercase leading-none">
            {t("personalJourney.title")}
          </h1>
          <div className="flex min-w-0 items-center gap-3">
            <JbAvatar
              name={journey.name}
              image={journey.image}
              size={44}
              fallbackStyle="neutral"
              className="ring-1 ring-white/50"
            />
            <p className="min-w-0 text-arena-section leading-snug font-extrabold wrap-anywhere">
              {journey.name}
            </p>
          </div>
        </div>
      </header>
      <JourneyView data={journey.data} />
    </div>
  );
}
