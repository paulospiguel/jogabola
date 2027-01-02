import { ArrowRight, Calendar, CircleCheck, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { TacticalPass } from "@/app/(public)/(website)/_components/three/tactical-pass";
import { ScoreText } from "@/components/arena/motion/score-text";
import type { DashboardEvent } from "@/hooks/use-dashboard";
import { formatArenaDate } from "@/lib/arena-date";
import type { matchReplies } from "../_utils/home-view";

const PHOTOS = {
  campo: "/images/arena/campo.webp",
  jogo: "/images/arena/jogo.webp",
  tunel: "/images/website/tunel.webp",
};

/** From the ball to the free team-mate, in the 390 by 219 frame of campo.webp. */
const FIELD_PASS = "M297 147 C317 137 331 110 329 74";

export function ArenaPhoto({
  image,
  children,
}: {
  image: keyof typeof PHOTOS;
  children: ReactNode;
}) {
  return (
    <div className="pitch-photo" data-photo={image}>
      <div className="pitch-art" aria-hidden>
        <div className="pitch-frame">
          <div className="pitch-shot">
            <Image
              priority
              fill
              alt=""
              src={PHOTOS[image]}
              sizes="(min-width: 1000px) 57vw, 160vw"
            />
            {image === "campo" && (
              <TacticalPass
                height={219}
                route={FIELD_PASS}
                originMarker="dot"
              />
            )}
          </div>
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
}
export function DashboardMatchdayHero({
  event,
  replies,
  canManage,
  loading,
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
    <ArenaPhoto image="campo">
      <div className="pitch-copy">
        <p className="pitch-kicker">
          {event.type === "challenge"
            ? all("callups.next")
            : t(event.type === "training" ? "training" : "game")}
        </p>
        <h1>{event.title}</h1>
        <time dateTime={event.startsAt.toISOString()}>
          <Calendar size={17} aria-hidden />
          {formatArenaDate(event.startsAt, locale)}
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
                {event.total > 0 && (
                  <>
                    <ScoreText>{String(replies.confirmed)}</ScoreText> /{" "}
                  </>
                )}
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
        <Link href={`/arena/events/${event.id}`} className="press pitch-cta">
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
