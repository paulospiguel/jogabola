"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarDays,
  ExternalLink,
  Link2,
  Link2Off,
  MapPin,
  Plus,
  Shield,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { unlinkMatchSession } from "@/actions/fixtures.actions";
import { CreateEventSheet } from "@/components/arena/create-event-sheet";
import { Cta } from "@/components/arena/cta";
import { useTeams } from "@/hooks/use-teams";
import { formatArenaDate, formatArenaTime } from "@/lib/arena-date";
import { canDo } from "@/lib/staff-ui";
import { cn } from "@/lib/utils";
import {
  clubCalendarKeys,
  type FixtureDto,
  useCallup,
  useFixture,
  useInvalidateClub,
} from "../_hooks/use-club-calendar";
import { useClubMessages } from "../_hooks/use-club-messages";
import { clubErrorCode, unwrapClubResult } from "../_utils/club-action-error";
import { CLUB_CALENDAR_TIME_ZONE } from "../_utils/club-calendar-time";
import { useClub } from "./club-context";
import {
  CLUB_LINK_BUTTON_CLASS,
  ClubQueryProblem,
  ClubSkeletonRows,
} from "./club-ui";
import { ConfirmSheet } from "./confirm-sheet";
import { FixtureChange } from "./fixture-change";
import { LinkCallupSheet } from "./link-callup-sheet";

function DetailItem({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1 px-3.5 py-3 sm:grid-cols-[auto_6rem_minmax(0,1fr)]">
      <Icon
        size={16}
        strokeWidth={1.8}
        className="shrink-0 text-arena-text-muted"
        aria-hidden="true"
      />
      <dt className="min-w-0 wrap-anywhere text-arena-meta font-bold uppercase tracking-[0.5px] text-arena-text-muted">
        {label}
      </dt>
      <dd className="col-start-2 min-w-0 wrap-anywhere text-arena-body sm:col-start-3 font-semibold text-arena-text">
        {value}
      </dd>
    </div>
  );
}

function CallupPanel({ fixture }: { fixture: FixtureDto }) {
  const t = useTranslations("arenaClubCalendar.detail");
  const messages = useClubMessages();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const invalidate = useInvalidateClub();
  const [linking, setLinking] = useState(false);
  const [creating, setCreating] = useState(false);
  const { accountId } = useClub();
  const { myTeams } = useTeams();
  // A new callup also needs the team's events permission (ADR 0013).
  const canCreateCallup =
    fixture.canManage &&
    new Date(fixture.startsAt) > new Date() &&
    canDo(
      myTeams.find(team => team.id === fixture.team.id),
      "events.manage",
    );
  const [unlinking, setUnlinking] = useState(false);
  const callupQuery = useCallup(fixture.linkedMatchSessionId);
  // After linking or unlinking, the button that opened the sheet is gone;
  // move focus to the main action of the new state instead of losing it.
  const openCallupRef = useRef<HTMLAnchorElement | null>(null);
  const linkButtonRef = useRef<HTMLButtonElement | null>(null);
  const focusAfterChange = useRef(false);
  const linkedState = fixture.linkedMatchSessionId !== null;
  useEffect(() => {
    if (!focusAfterChange.current) return;
    focusAfterChange.current = false;
    (linkedState ? openCallupRef : linkButtonRef).current?.focus();
  }, [linkedState]);

  const unlink = useMutation({
    mutationFn: async () =>
      unwrapClubResult(await unlinkMatchSession({ fixtureId: fixture.id })),
    onSuccess: async updated => {
      focusAfterChange.current = true;
      queryClient.setQueryData(clubCalendarKeys.fixture(updated.id), updated);
      await invalidate(updated.clubId);
      setUnlinking(false);
    },
  });

  const linkedId = fixture.linkedMatchSessionId;
  const callup = callupQuery.data;

  return (
    <section aria-labelledby="fixture-callup-heading" className="jb-card p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3
          id="fixture-callup-heading"
          className="flex items-center gap-2 text-arena-body font-bold text-arena-text"
        >
          <Link2 size={15} strokeWidth={2} aria-hidden="true" />
          {t("callupTitle")}
        </h3>
      </div>

      {linkedId === null ? (
        <div className="flex flex-col gap-3">
          <p className="text-arena-meta leading-5 text-arena-text-muted">
            {fixture.canManage ? t("notLinkedOwner") : t("notLinkedReadOnly")}
          </p>
          {canCreateCallup && (
            <Cta
              size="md"
              className="btn-press self-start"
              onClick={() => setCreating(true)}
            >
              <Plus
                size={15}
                strokeWidth={2.2}
                className="mr-2"
                aria-hidden="true"
              />
              {t("createCallupCta")}
            </Cta>
          )}
          {fixture.canManage && (
            <Cta
              ref={linkButtonRef}
              variant={canCreateCallup ? "secondary" : undefined}
              size="md"
              className="btn-press self-start"
              onClick={() => setLinking(true)}
            >
              <Link2
                size={15}
                strokeWidth={2.2}
                className="mr-2"
                aria-hidden="true"
              />
              {t("linkCta")}
            </Cta>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {callupQuery.isLoading ? (
            <ClubSkeletonRows rows={1} />
          ) : (
            <div className="rounded-arena-control border border-arena-border bg-arena-surface-el px-3.5 py-3">
              <div className="truncate text-arena-body font-bold text-arena-text">
                {callup?.title ?? t("callupFallback", { id: linkedId })}
              </div>
              {callup && (
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-arena-label text-arena-text-muted">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays size={12} aria-hidden="true" />
                    {formatArenaDate(callup.startDate, locale, {
                      timeZone: CLUB_CALENDAR_TIME_ZONE,
                    })}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={12} aria-hidden="true" />
                    {callup.location}
                  </span>
                </div>
              )}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Link
              ref={openCallupRef}
              href={`/arena/events/${linkedId}`}
              className={cn(
                CLUB_LINK_BUTTON_CLASS,
                "h-11 rounded-arena-control bg-arena-primary px-4 text-arena-body text-arena-on-primary hover:bg-arena-primary/90",
              )}
            >
              <ExternalLink size={15} strokeWidth={2.2} aria-hidden="true" />
              {t("openCallup")}
            </Link>
            {fixture.canManage && (
              <Cta
                variant="secondary"
                size="md"
                className="btn-press"
                onClick={() => setUnlinking(true)}
              >
                <Link2Off
                  size={15}
                  strokeWidth={2.2}
                  className="mr-2"
                  aria-hidden="true"
                />
                {t("unlinkCta")}
              </Cta>
            )}
          </div>
        </div>
      )}

      {creating && (
        <CreateEventSheet
          fixture={{
            id: fixture.id,
            title: t("callupTitleFromFixture", {
              opponent: fixture.opponent.name,
            }),
            startsAt: fixture.startsAt,
          }}
          teamId={fixture.team.id}
          teamName={fixture.team.name}
          userId={accountId}
          onCreated={() => {
            focusAfterChange.current = true;
            void queryClient.invalidateQueries({
              queryKey: clubCalendarKeys.fixture(fixture.id),
            });
            void invalidate(fixture.clubId);
          }}
          onClose={() => setCreating(false)}
        />
      )}
      {linking && (
        <LinkCallupSheet
          fixture={fixture}
          onLinked={() => {
            focusAfterChange.current = true;
          }}
          onClose={() => setLinking(false)}
        />
      )}
      {unlinking && (
        <ConfirmSheet
          title={t("unlinkTitle")}
          description={t("unlinkDescription")}
          confirmLabel={t("unlinkConfirm")}
          pendingLabel={t("unlinkPending")}
          cancelLabel={t("cancel")}
          isPending={unlink.isPending}
          errorMessage={
            unlink.error ? messages.error(clubErrorCode(unlink.error)) : ""
          }
          onConfirm={() => unlink.mutate()}
          onClose={() => {
            unlink.reset();
            setUnlinking(false);
          }}
        />
      )}
    </section>
  );
}

export function FixtureDetail({ fixtureId }: { fixtureId: number | null }) {
  const t = useTranslations("arenaClubCalendar.detail");
  const locale = useLocale();
  const { club } = useClub();
  const query = useFixture(fixtureId);
  const calendarHref = `/arena/club/${club.id}/calendar`;
  // A fixture from another club is reported as not found, like the server does.
  const fixture = query.data?.clubId === club.id ? query.data : undefined;

  let body: React.ReactNode;
  if (fixtureId === null || (query.data && !fixture)) {
    body = (
      <ClubQueryProblem
        code="FIXTURE_NOT_FOUND"
        onRetry={() => undefined}
        backHref={calendarHref}
      />
    );
  } else if (query.isLoading) {
    body = <ClubSkeletonRows rows={3} />;
  } else if (!fixture) {
    body = (
      <ClubQueryProblem
        code={clubErrorCode(query.error)}
        onRetry={() => void query.refetch()}
        isRetrying={query.isFetching}
        backHref={calendarHref}
      />
    );
  } else {
    const startsAt = new Date(fixture.startsAt);
    body = (
      <div className="grid min-w-0 grid-cols-1 gap-4 wrap-anywhere md:grid-cols-[minmax(0,1fr)_minmax(300px,0.8fr)] md:items-start">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="jb-hero-card">
            <div className="jb-kicker flex items-center gap-1.5 text-arena-primary">
              <Trophy size={12} strokeWidth={2} aria-hidden="true" />
              {fixture.competitionName}
            </div>
            <h2 className="mt-2 font-display text-arena-heading font-extrabold leading-tight text-arena-text">
              {fixture.team.name}{" "}
              <span className="text-arena-section text-arena-text-muted">
                {t("vs")}
              </span>{" "}
              {fixture.opponent.name}
            </h2>
            <p className="mt-3 text-arena-body font-semibold text-arena-text-sec">
              {formatArenaDate(startsAt, locale, {
                style: "long",
                showTime: false,
                timeZone: CLUB_CALENDAR_TIME_ZONE,
              })}
              {" · "}
              <span className="whitespace-nowrap text-arena-text">
                {formatArenaTime(startsAt, locale, CLUB_CALENDAR_TIME_ZONE)}
              </span>
            </p>
          </div>
          <dl className="jb-card divide-y divide-arena-border">
            <DetailItem
              icon={Shield}
              label={t("team")}
              value={fixture.team.name}
            />
            <DetailItem
              icon={CalendarDays}
              label={t("season")}
              value={fixture.season.name}
            />
            <DetailItem
              icon={Trophy}
              label={t("competition")}
              value={fixture.competitionName}
            />
          </dl>
          <p className="px-1 text-arena-label text-arena-text-muted">
            {t("timeZoneNote", { zone: CLUB_CALENDAR_TIME_ZONE })}
          </p>
        </div>
        <div className="flex flex-col gap-4">
          <FixtureChange fixture={fixture} />
          <CallupPanel fixture={fixture} />
        </div>
      </div>
    );
  }

  return (
    <section aria-label={t("label")} className="flex flex-col gap-4">
      <Link
        href={calendarHref}
        className={cn(
          CLUB_LINK_BUTTON_CLASS,
          "h-11 self-start rounded-arena-control px-2 text-arena-meta text-arena-text-sec hover:text-arena-text",
        )}
      >
        <ArrowLeft size={15} aria-hidden="true" />
        {t("backToCalendar")}
      </Link>
      {body}
    </section>
  );
}
