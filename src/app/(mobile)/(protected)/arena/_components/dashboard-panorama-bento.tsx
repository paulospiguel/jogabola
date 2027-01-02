import {
  Bell,
  CalendarDays,
  ChevronRight,
  Megaphone,
  Shield,
  Shirt,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { ClubCrestIcon } from "@/components/arena/club-crest-icon";
import { ArenaQueryError } from "@/components/arena/query-state";
import { PAYMENT_OVERVIEW_STATUS } from "@/constants/payments";
import type {
  DashboardEvent,
  DashboardSectionState,
  SquadMember,
} from "@/hooks/use-dashboard";
import type { usePayments } from "@/hooks/use-payments";
import type { TeamSummary } from "@/hooks/use-teams";
import { formatArenaDate } from "@/lib/arena-date";
import { notificationText } from "@/lib/notification-text";
import {
  computePaymentsPulse,
  computeSquadPulse,
} from "../_utils/dashboard-panorama";
import { sameWeek } from "../_utils/home-view";
import { useMyClubs } from "../club/_hooks/use-club-calendar";
import { useChargeFormat } from "../payments/_hooks/use-charge-format";

export function DashboardNotice({
  event,
  text,
  error,
  retry,
}: {
  event: DashboardEvent;
  text?: string;
  error: boolean;
  retry: () => void;
}) {
  const t = useTranslations("arenaHome");
  const dash = useTranslations("arenaDashboard");
  if (error)
    return (
      <ArenaQueryError
        title={t("noticeError")}
        retryLabel={dash("cockpit.retry")}
        onRetry={retry}
      />
    );
  if (!text) return null;
  return (
    <Link className="pitch-notice press" href={`/arena/events/${event.id}`}>
      <span>
        <Megaphone size={19} aria-hidden />
        {t(event.type === "training" ? "trainingNotice" : "gameNotice")}
      </span>
      <p>{text}</p>
      <ChevronRight size={18} aria-hidden />
    </Link>
  );
}
interface PanelProps {
  team: TeamSummary;
  squad: DashboardSectionState<SquadMember[]>;
  payments: ReturnType<typeof usePayments>;
  finance: boolean;
  roster: boolean;
  add: () => void;
  empty: boolean;
  next?: DashboardEvent;
}

function Tile({
  href,
  label,
  icon,
  value,
  hint,
  warning = false,
}: {
  href: string;
  label: string;
  icon: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  warning?: boolean;
}) {
  return (
    <Link className="press pitch-tile" href={href}>
      <span>
        {icon}
        {label}
        <ChevronRight size={16} aria-hidden />
      </span>
      <strong>{value}</strong>
      {hint && <small data-warning={warning}>{hint}</small>}
    </Link>
  );
}

function TeamTile({ team }: { team: TeamSummary }) {
  const t = useTranslations("arenaHome");
  const o = useTranslations("arenaDashboard.panorama.club");
  const w = useTranslations("clubWorkspace");
  const { data, error } = useMyClubs(!!team.clubId, true);
  const club = !error && data?.find(c => c.id === team.clubId);
  if (club)
    return (
      <Tile
        href={`/arena/club/${club.id}`}
        icon={<ClubCrestIcon aria-hidden />}
        label={o("title")}
        value={club.name}
        hint={
          club.archivedAt
            ? w("archived")
            : club.ownedTeams.length
              ? t("ownedTeams", { count: club.ownedTeams.length })
              : t("openClub")
        }
      />
    );
  if (!team.clubId)
    return (
      <Tile
        href={team.isOwner ? "/arena/club" : "/arena/team"}
        icon={<Shield size={18} aria-hidden />}
        label={o("title")}
        value={w("independent")}
        hint={team.isOwner ? t("independent") : t("seeTeam")}
      />
    );
  return (
    <Tile
      href="/arena/team"
      label={t("team")}
      icon={<Shield size={18} aria-hidden />}
      value={team.name}
      hint={t("seeTeam")}
    />
  );
}

export function DashboardPanoramaBento({
  team,
  squad,
  payments,
  finance,
  roster,
  next,
  empty,
  add,
}: PanelProps) {
  const t = useTranslations("arenaHome");
  const dash = useTranslations("arenaDashboard");
  const loc = useLocale();
  const pulse = computeSquadPulse(squad.data);
  const { money, t: charges } = useChargeFormat();
  const summary = computePaymentsPulse(payments.payments, money);
  const settled = payments.payments.every(
    p => p.status === PAYMENT_OVERVIEW_STATUS.CONFIRMED,
  );
  const due = summary.awaitingValidationCount;
  const week = next && sameWeek(next.startsAt, new Date());
  const financeValue = payments.isLoading
    ? "—"
    : !summary.totalCount
      ? t("emptyPayments")
      : summary.pending
        ? t.rich("remaining", {
            amount: summary.pending,
            value: amount => <b>{amount}</b>,
          })
        : summary.validating
          ? charges("reviewSum", { value: summary.validating })
          : t("received", { amount: summary.received });
  const rosterTile = squad.error ? (
    <ArenaQueryError
      title={dash("cockpit.squadErrorTitle")}
      onRetry={squad.refetch}
      isRetrying={squad.isFetching}
      retryLabel={dash("cockpit.retry")}
    />
  ) : (
    <Tile
      href="/arena/squads"
      label={dash("panorama.squad.title")}
      icon={<Shirt size={18} aria-hidden />}
      value={
        squad.isInitialLoading ? (
          "—"
        ) : pulse.total ? (
          <>
            <b>{pulse.total}</b>{" "}
            {dash("panorama.squad.active", { count: pulse.total })}
          </>
        ) : (
          t("noPlayers")
        )
      }
      warning={roster && pulse.unverified > 0}
      hint={
        pulse.total
          ? roster && pulse.unverified
            ? dash("panorama.squad.unverified", { count: pulse.unverified })
            : dash("cockpit.viewSquad")
          : null
      }
    />
  );
  const cashTile = !finance ? null : payments.error ? (
    <ArenaQueryError
      title={t("paymentsError")}
      onRetry={() => void payments.refetch()}
      isRetrying={payments.isFetching}
      retryLabel={dash("cockpit.retry")}
    />
  ) : (
    <Tile
      href="/arena/payments"
      label={dash("panorama.payments.title")}
      icon={<Wallet size={18} aria-hidden />}
      value={financeValue}
      warning={due > 0}
      hint={
        !summary.totalCount
          ? null
          : due
            ? summary.pending
              ? charges("reviewSum", { value: summary.validating })
              : dash("panorama.payments.awaitingValidation", { count: due })
            : settled
              ? dash("panorama.payments.upToDate")
              : dash("panorama.payments.viewOwn")
      }
    />
  );
  const teamTile = <TeamTile team={team} />;
  if (empty)
    return (
      <div className="pitch-setup">
        <h2>{t("yourTeam")}</h2>
        {rosterTile}
        {roster && (
          <div>
            {!squad.error && !squad.isInitialLoading && !pulse.total && (
              <p>{t("playersHint")}</p>
            )}
            <button type="button" onClick={add} className="press">
              <UserPlus size={19} aria-hidden />
              {t("addAthlete")}
            </button>
          </div>
        )}
        {teamTile}
        {cashTile}
      </div>
    );
  return (
    <div className="pitch-grid">
      {rosterTile}
      {cashTile}
      {teamTile}
      <Tile
        href={next ? `/arena/events/${next.id}` : "/arena/events"}
        icon={<CalendarDays size={18} aria-hidden />}
        label={week ? t("week") : t("next")}
        value={next ? next.title : dash("panorama.week.empty")}
        hint={
          next
            ? formatArenaDate(next.startsAt, loc)
            : dash("panorama.week.viewAll")
        }
      />
    </div>
  );
}

interface FeedProps {
  eventId: number;
  pending: number;
  finance: boolean;
  payments: ReturnType<typeof usePayments>;
  notices: ({ id: string } & Parameters<typeof notificationText>[0])[];
}
export function DashboardActivity({
  eventId,
  pending,
  finance,
  payments,
  notices,
}: FeedProps) {
  const t = useTranslations("arenaHome");
  const root = useTranslations();
  const locale = useLocale();
  const { money } = useChargeFormat();
  const summary =
    finance && !payments.error
      ? computePaymentsPulse(payments.payments, money)
      : null;
  const review = summary?.awaitingValidationCount ?? 0;
  if (!pending && !summary?.totalCount && !notices.length) return null;
  return (
    <section className="pitch-activity">
      <h2>{t("activity")}</h2>
      {pending > 0 && (
        <Link className="press" href={`/arena/events/${eventId}`}>
          <Users size={20} aria-hidden />
          {t("invites", { count: pending })}
          <ChevronRight size={18} aria-hidden />
        </Link>
      )}
      {review > 0 && (
        <Link className="press" href="/arena/payments">
          <Wallet size={20} aria-hidden />
          {t("review", { count: review })}
          <ChevronRight size={18} aria-hidden />
        </Link>
      )}
      {notices.map(n => (
        <Link className="press" key={n.id} href="/arena/notifications">
          <Bell size={20} aria-hidden />
          {(notificationText(n, root, locale).title || n.message).replaceAll(
            "**",
            "",
          )}
          <ChevronRight size={18} aria-hidden />
        </Link>
      ))}
      {summary && summary.totalCount > 0 && (
        <Link className="press pitch-income" href="/arena/payments">
          {t("teamPayments")}
          <strong>
            {t("received", {
              amount: summary.received,
            })}
          </strong>
        </Link>
      )}
    </section>
  );
}
