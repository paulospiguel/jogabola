import { ArrowRight, Calendar, CircleCheck, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { TacticalPass } from "@/app/(public)/(website)/_components/three/tactical-pass";
import type { DashboardEvent } from "@/hooks/use-dashboard";
import { formatHeroDateHeader } from "../_utils/dashboard-panorama";
import type { matchReplies } from "../_utils/home-view";

export function ArenaPhoto({
  image,
  children,
}: {
  image: "field" | "kick" | "tunel";
  children: ReactNode;
}) {
  return (
    <div className="pitch-photo" data-photo={image}>
      <div className="pitch-art" aria-hidden>
        <div className="pitch-frame">
          <Image
            priority
            fill
            alt=""
            src={`/images/website/${image}.webp`}
            sizes="(min-width: 1000px) 57vw, 100vw"
          />
          {image === "field" && (
            <TacticalPass height={352} route="M253 82 Q296 106 311 154" />
          )}
        </div>
      </div>
      {children}
    </div>
  );
}

interface Props {
  event: DashboardEvent;
  replies: ReturnType<typeof matchReplies>;
  canManage: boolean;
  loading: boolean;
  onOpen: () => void;
}
export function DashboardMatchdayHero({
  event,
  replies,
  canManage,
  loading,
  onOpen,
}: Props) {
  const t = useTranslations("arenaHome");
  const all = useTranslations();
  const locale = useLocale();
  const status = replies?.status;
  const ratio =
    event.total && replies ? Math.min(1, replies.confirmed / event.total) : 0;
  const hint =
    canManage && replies?.pending
      ? t("invites", { count: replies.pending })
      : status
        ? t(status)
        : null;
  return (
    <ArenaPhoto image="field">
      <div className="pitch-copy">
        <p className="pitch-kicker">
          {event.type === "challenge"
            ? all("callups.next")
            : t(event.type === "training" ? "training" : "game")}
        </p>
        <h1>{event.title}</h1>
        <time dateTime={event.startsAt.toISOString()}>
          <Calendar size={17} aria-hidden />
          {formatHeroDateHeader(event.startsAt, locale)}
        </time>
        {event.location && (
          <p className="pitch-place">
            <MapPin size={18} aria-hidden />
            {event.location}
          </p>
        )}
        <div className="pitch-replies" aria-live="polite">
          {replies ? (
            <>
              <span>
                {event.total > 0 && <>{replies.confirmed} / </>}
                {t("confirmed", { count: event.total || replies.confirmed })}
              </span>
              {hint && (
                <span
                  data-positive={
                    status === "answered" && !(canManage && replies.pending)
                  }
                >
                  {status === "answered" && !(canManage && replies.pending) && (
                    <CircleCheck size={17} aria-hidden />
                  )}
                  {hint}
                </span>
              )}
            </>
          ) : (
            <span>{loading ? "—" : t("attendanceError")}</span>
          )}
        </div>
        {event.total > 0 && replies && (
          <div className="pitch-track" aria-hidden>
            <i style={{ transform: `scaleX(${ratio})` }} />
          </div>
        )}
        <Link
          href={`/arena/events/${event.id}`}
          onClick={onOpen}
          className="press pitch-cta"
        >
          {canManage
            ? replies?.pending
              ? all("callups.seePending")
              : all("arenaDashboard.panorama.openCallup")
            : status === "pending"
              ? t("answer")
              : all("arenaEvents.hero.viewCallup")}
          <ArrowRight size={20} aria-hidden />
        </Link>
      </div>
    </ArenaPhoto>
  );
}
