"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowLeftRight,
  Calendar,
  CheckCircle2,
  Clock,
  Flag,
  Loader2,
  Lock,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import {
  archiveTeam,
  deleteTeamPermanently,
  getTeamLifecycleStatus,
  reactivateTeam,
  updateTeamProfile,
} from "@/actions/team-lifecycle.actions";
import {
  type TeamCategoryOption,
  type TeamDiscoveryConfig,
  updateTeamDiscoverySettings,
} from "@/actions/team-settings.actions";
import {
  getPendingTransfer,
  type PendingTransfer,
} from "@/actions/team-transfer.actions";
import { TeamBadge } from "@/components/arena/team-badge";
import { TeamCategoryMultiSelect } from "@/components/arena/team-category-multi-select";
import { TransferTeamSheet } from "@/components/arena/transfer-team-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { TeamLifecycleStatusDto } from "@/db/queries/team-lifecycle";
import { useTeams } from "@/hooks/use-teams";
import { useToast } from "@/hooks/use-toast-custom";
import { type OwnerTransferData, teamNameMatches } from "@/lib/transfer-ui";
import { cn } from "@/lib/utils";
import { TeamDiscoverySection } from "./team-discovery-section";
import { TeamLogoSection } from "./team-logo-section";

interface ArchivedTeamEntry {
  id: number;
  name: string;
  slug: string;
  location: string | null;
  category: string | null;
  clubId: number | null;
  isOwner: boolean;
  archivedAt: string | null;
}

interface TeamProfileViewProps {
  initialStatus: TeamLifecycleStatusDto;
  initialCategories: TeamCategoryOption[];
  initialSelectedCategoryIds: number[];
  initialDiscovery: TeamDiscoveryConfig;
  archivedTeams: ArchivedTeamEntry[];
  transfer: OwnerTransferData | null;
}

const teamTransferQueryKey = (teamId: number) =>
  ["team-transfer-pending", teamId] as const;

const TEAM_PROFILE_ERROR_CODES = new Set([
  "TEAM_NAME_ALREADY_EXISTS",
  "TEAM_NAME_MISMATCH",
  "TEAM_LIMIT_REACHED",
  "TEAM_HAS_FUTURE_EVENTS",
  "TEAM_HAS_PENDING_PAYMENT_REVIEWS",
  "TEAM_HAS_HISTORY",
  "TEAM_ARCHIVED",
  "TEAM_NOT_ARCHIVED",
  "TEAM_NOT_FOUND",
  "FORBIDDEN",
  "VALIDATION_ERROR",
  "UNAUTHORIZED",
]);

function teamProfileErrorKey(code: string | undefined): string {
  return code && TEAM_PROFILE_ERROR_CODES.has(code)
    ? `errors.${code}`
    : "errors.UNKNOWN";
}

export function TeamProfileView({
  initialStatus,
  initialCategories,
  initialSelectedCategoryIds,
  initialDiscovery,
  archivedTeams,
  transfer,
}: TeamProfileViewProps) {
  const t = useTranslations("teamProfile");
  const tPage = useTranslations("teamPage");
  const tNav = useTranslations("arenaNav");
  const tSettings = useTranslations("teamSettings");
  const tTransfer = useTranslations("teamTransfer");
  const format = useFormatter();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { activeTeam } = useTeams();
  const { toast } = useToast();

  const [status, setStatus] = useState(initialStatus);
  const { team, isOwner, facts, decision, reactivationDecision } = status;
  const isArchived = team.archivedAt !== null;
  const canAccessStaff =
    isOwner ||
    Boolean(activeTeam?.id === team.id && activeTeam?.staffTitle !== null);

  const [logoUrl, setLogoUrl] = useState<string | null>(team.logoUrl);
  const [categories, setCategories] =
    useState<TeamCategoryOption[]>(initialCategories);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>(
    initialSelectedCategoryIds,
  );
  const [discovery, setDiscovery] =
    useState<TeamDiscoveryConfig>(initialDiscovery);

  const [form, setForm] = useState({
    name: team.name,
    location: team.location ?? "",
    homeGround: team.homeGround ?? "",
    description: team.description ?? "",
  });

  const [confirmDeleteName, setConfirmDeleteName] = useState("");
  const [transferSheetOpen, setTransferSheetOpen] = useState(false);

  const [isSaving, startSaving] = useTransition();
  const [isSavingDiscovery, startSavingDiscovery] = useTransition();
  const [isArchiving, startArchiving] = useTransition();
  const [isReactivating, startReactivating] = useTransition();
  const [isDeleting, startDeleting] = useTransition();

  const { data: pendingTransfer } = useQuery({
    queryKey: teamTransferQueryKey(team.id),
    queryFn: async (): Promise<PendingTransfer | null> => {
      const result = await getPendingTransfer({ teamId: team.id });
      if (!result.success) throw new Error(result.error.code);
      return result.data;
    },
    initialData: transfer?.initialPending ?? null,
    enabled: Boolean(isOwner && !isArchived && transfer),
    staleTime: 30_000,
  });

  async function refreshStatus() {
    const res = await getTeamLifecycleStatus({ teamId: team.id });
    if (res.success) {
      setStatus(res.data);
    }
    await queryClient.invalidateQueries({ queryKey: ["dashboard", "teams"] });
    router.refresh();
  }

  function handleCategoryCreated(created: TeamCategoryOption) {
    setCategories(prev => {
      if (prev.some(item => item.id === created.id)) return prev;
      return [...prev, created].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
      );
    });
  }

  function handleSaveProfile() {
    startSaving(async () => {
      const res = await updateTeamProfile({
        teamId: team.id,
        name: form.name,
        location: form.location,
        categoryIds: selectedCategoryIds,
        homeGround: form.homeGround,
        description: form.description,
      });
      if (res.success) {
        toast.success(t("feedback.saved"));
        await refreshStatus();
      } else {
        toast.error(t(teamProfileErrorKey(res.error.code)));
      }
    });
  }

  function handleSaveDiscovery() {
    startSavingDiscovery(async () => {
      const res = await updateTeamDiscoverySettings({
        teamId: team.id,
        ...discovery,
      });
      if (res.success) {
        setDiscovery(res.data);
        toast.success(tSettings("messages.saved"));
        await refreshStatus();
      } else {
        toast.error(t(teamProfileErrorKey(res.error.code)));
      }
    });
  }

  function handleArchive() {
    startArchiving(async () => {
      const res = await archiveTeam({ teamId: team.id });
      if (res.success) {
        toast.success(t("feedback.archived"));
        await refreshStatus();
      } else {
        toast.error(t(teamProfileErrorKey(res.error.code)));
      }
    });
  }

  function handleReactivate(targetTeamId: number) {
    startReactivating(async () => {
      const res = await reactivateTeam({ teamId: targetTeamId });
      if (res.success) {
        toast.success(t("feedback.reactivated"));
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["dashboard", "teams"] }),
          queryClient.invalidateQueries({
            queryKey: ["dashboard", "planTier"],
          }),
        ]);
        router.push("/arena/team");
        router.refresh();
      } else {
        toast.error(t(teamProfileErrorKey(res.error.code)));
      }
    });
  }

  function handleDelete() {
    startDeleting(async () => {
      const res = await deleteTeamPermanently({
        teamId: team.id,
        confirmName: confirmDeleteName,
      });
      if (res.success) {
        toast.success(t("feedback.deleted"));
        await queryClient.invalidateQueries({
          queryKey: ["dashboard", "teams"],
        });
        router.push("/arena");
        router.refresh();
      } else {
        toast.error(t(teamProfileErrorKey(res.error.code)));
      }
    });
  }

  const canSubmitDelete =
    decision.canDelete && teamNameMatches(confirmDeleteName, team.name);

  return (
    <motion.div
      className="jb-page"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
    >
      <div className="jb-page-inner flex flex-col gap-6 pb-24">
        <header className="jb-topbar flex-wrap border-b border-dashed border-arena-border/70 pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <TeamBadge
              teamId={team.id}
              name={team.name}
              logoUrl={logoUrl}
              size="md"
              className="size-11 rounded-xl"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="jb-kicker">{t("kicker")}</span>
                <span
                  className={cn(
                    "rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                    team.clubId
                      ? "border-arena-info/35 bg-arena-info/10 text-arena-info"
                      : "border-arena-primary/35 bg-arena-primary/10 text-arena-primary",
                  )}
                >
                  {team.clubId ? t("scope.clubTeam") : t("scope.recreational")}
                </span>
                {isArchived && (
                  <span className="rounded-md border border-arena-warning/40 bg-arena-warning/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-arena-warning">
                    {t("status.archivedBadge")}
                  </span>
                )}
              </div>
              <h1 className="jb-title truncate">{team.name}</h1>
              <p className="mt-0.5 text-[12px] text-arena-text-muted">
                {t("subtitle")}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canAccessStaff && (
              <Link
                href="/arena/staff"
                className="btn-press inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-arena-border bg-arena-surface px-3.5 text-xs font-bold text-arena-text-sec hover:border-arena-primary/40 hover:text-arena-primary md:min-h-10"
              >
                <ShieldCheck
                  size={14}
                  aria-hidden="true"
                  className="text-arena-primary"
                />
                {tNav("staff")}
              </Link>
            )}
            {team.clubId && team.clubName && (
              <Link
                href={`/arena/club/${team.clubId}`}
                className="btn-press inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-arena-border bg-arena-surface px-3.5 text-xs font-bold text-arena-text-sec hover:border-arena-primary/40 hover:text-arena-text md:min-h-10"
              >
                <Flag size={14} aria-hidden="true" />
                {team.clubName}
              </Link>
            )}
          </div>
        </header>

        {isOwner && !isArchived && (
          <Link
            className="btn-press inline-flex min-h-11 items-center gap-2 self-start rounded-xl bg-arena-primary px-4 font-bold text-arena-bg"
            href={`/arena/team/public?teamId=${team.id}`}
          >
            <ShieldCheck size={18} />
            {tPage("title")}
          </Link>
        )}
        {isArchived && team.archivedAt && (
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-arena-warning/35 bg-arena-warning/10 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Archive
                size={18}
                className="mt-0.5 shrink-0 text-arena-warning"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-bold text-arena-text">
                  {t("archivedBanner.title")}
                </p>
                <p className="mt-0.5 text-xs text-arena-text-sec">
                  {t("archivedBanner.description", {
                    date: format.dateTime(new Date(team.archivedAt), {
                      dateStyle: "medium",
                    }),
                  })}
                </p>
                {!reactivationDecision.canReactivate && isOwner && (
                  <p className="mt-1 text-xs font-semibold text-arena-warning">
                    {t("errors.TEAM_LIMIT_REACHED")}
                  </p>
                )}
              </div>
            </div>
            {isOwner && (
              <Button
                type="button"
                onClick={() => handleReactivate(team.id)}
                disabled={isReactivating || !reactivationDecision.canReactivate}
                className="press h-10 shrink-0 gap-1.5 rounded-xl bg-arena-primary px-4 text-xs font-bold text-arena-bg hover:bg-arena-primary/90"
              >
                {isReactivating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArchiveRestore size={14} aria-hidden="true" />
                )}
                {t("actions.reactivate")}
              </Button>
            )}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.3fr_0.9fr] lg:items-start">
          {/* Left column: Logo, Identity & Discovery */}
          <div className="flex flex-col gap-6">
            <TeamLogoSection
              teamId={team.id}
              teamName={form.name || team.name}
              logoUrl={logoUrl}
              canEdit={isOwner && !isArchived}
              onLogoChange={nextUrl => {
                setLogoUrl(nextUrl);
                void refreshStatus();
              }}
            />

            {/* Identity & Team Profile Details */}
            <section className="jb-card flex flex-col gap-4 p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-bold text-arena-text">
                    {t("details.title")}
                  </h2>
                  <p className="text-xs text-arena-text-muted">
                    {isOwner && !isArchived
                      ? t("details.ownerHint")
                      : t("details.readOnlyHint")}
                  </p>
                </div>
                {(!isOwner || isArchived) && (
                  <Lock
                    size={15}
                    className="text-arena-text-muted"
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="grid gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="team-profile-name"
                    className="text-[10px] font-bold uppercase tracking-wider text-arena-text-muted"
                  >
                    {t("details.fields.name")}
                  </Label>
                  <Input
                    id="team-profile-name"
                    disabled={!isOwner || isArchived}
                    value={form.name}
                    onChange={e =>
                      setForm(prev => ({ ...prev, name: e.target.value }))
                    }
                    className="h-11 rounded-xl border-arena-border bg-arena-surface-el/50 text-arena-text"
                  />
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label
                      htmlFor="team-profile-location"
                      className="text-[10px] font-bold uppercase tracking-wider text-arena-text-muted"
                    >
                      {t("details.fields.location")}
                    </Label>
                    <Input
                      id="team-profile-location"
                      disabled={!isOwner || isArchived}
                      placeholder={t("details.placeholders.location")}
                      value={form.location}
                      onChange={e =>
                        setForm(prev => ({ ...prev, location: e.target.value }))
                      }
                      className="h-11 rounded-xl border-arena-border bg-arena-surface-el/50 text-arena-text"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label
                      htmlFor="team-profile-ground"
                      className="text-[10px] font-bold uppercase tracking-wider text-arena-text-muted"
                    >
                      {t("details.fields.homeGround")}
                    </Label>
                    <Input
                      id="team-profile-ground"
                      disabled={!isOwner || isArchived}
                      placeholder={t("details.placeholders.homeGround")}
                      value={form.homeGround}
                      onChange={e =>
                        setForm(prev => ({
                          ...prev,
                          homeGround: e.target.value,
                        }))
                      }
                      className="h-11 rounded-xl border-arena-border bg-arena-surface-el/50 text-arena-text"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="team-profile-category"
                    className="text-[10px] font-bold uppercase tracking-wider text-arena-text-muted"
                  >
                    {t("details.fields.category")}
                  </Label>
                  <TeamCategoryMultiSelect
                    id="team-profile-category"
                    categories={categories}
                    selectedIds={selectedCategoryIds}
                    disabled={!isOwner || isArchived}
                    allowCreate={isOwner && !isArchived}
                    onChange={setSelectedCategoryIds}
                    onCategoryCreated={handleCategoryCreated}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="team-profile-description"
                    className="text-[10px] font-bold uppercase tracking-wider text-arena-text-muted"
                  >
                    {t("details.fields.description")}
                  </Label>
                  <Textarea
                    id="team-profile-description"
                    disabled={!isOwner || isArchived}
                    rows={3}
                    maxLength={400}
                    placeholder={t("details.placeholders.description")}
                    value={form.description}
                    onChange={e =>
                      setForm(prev => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    className="rounded-xl border-arena-border bg-arena-surface-el/50 text-sm text-arena-text placeholder:text-arena-text-muted"
                  />
                </div>
              </div>

              {isOwner && !isArchived && (
                <div className="flex justify-end pt-1">
                  <Button
                    type="button"
                    onClick={handleSaveProfile}
                    disabled={isSaving || form.name.trim().length < 2}
                    className="press h-10 gap-1.5 rounded-xl bg-arena-primary px-5 text-xs font-bold text-arena-bg hover:bg-arena-primary/90"
                  >
                    {isSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save size={14} aria-hidden="true" />
                    )}
                    {t("actions.save")}
                  </Button>
                </div>
              )}
            </section>

            {/* Discovery & Search Radii */}
            <TeamDiscoverySection
              value={discovery}
              teamLocation={form.location}
              canEdit={isOwner && !isArchived}
              onChange={patch => setDiscovery(prev => ({ ...prev, ...patch }))}
            />

            {isOwner && !isArchived && (
              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={handleSaveDiscovery}
                  disabled={isSavingDiscovery}
                  className="press h-10 gap-1.5 rounded-xl bg-arena-primary px-5 text-xs font-bold text-arena-bg hover:bg-arena-primary/90"
                >
                  {isSavingDiscovery ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save size={14} aria-hidden="true" />
                  )}
                  {tSettings("actions.saveDiscovery")}
                </Button>
              </div>
            )}
          </div>

          {/* Ownership Transfer & Safe Closure */}
          <div className="flex flex-col gap-5">
            {isOwner && !isArchived && transfer && (
              <section className="rounded-2xl border border-arena-border bg-arena-surface p-5">
                <div className="flex items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-arena-highlight/25 bg-arena-highlight/10 text-arena-highlight">
                    <ArrowLeftRight
                      size={18}
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[14px] font-bold text-arena-text">
                      {tTransfer("entry.title")}
                    </h2>
                    {pendingTransfer ? (
                      <p className="mt-0.5 flex items-start gap-1 text-[12px] text-arena-text-sec">
                        <Clock
                          aria-hidden="true"
                          className="mt-[3px] shrink-0"
                          size={11}
                          strokeWidth={2}
                        />
                        {tTransfer("entry.pendingSub", {
                          recipient:
                            pendingTransfer.toName ??
                            pendingTransfer.toEmail ??
                            "",
                          date: format.dateTime(
                            new Date(pendingTransfer.expiresAt),
                            { dateStyle: "long" },
                          ),
                        })}
                      </p>
                    ) : (
                      <p className="mt-0.5 text-[12px] text-arena-text-muted">
                        {tTransfer("entry.sub")}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  className="press btn-press mt-3 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-arena-border bg-arena-surface-el px-4 text-xs font-bold text-arena-text transition-colors hover:border-arena-primary/30 hover:bg-arena-primary/5"
                  onClick={() => setTransferSheetOpen(true)}
                  type="button"
                >
                  <ArrowLeftRight
                    size={14}
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  {pendingTransfer
                    ? tTransfer("entry.view")
                    : tTransfer("entry.cta")}
                </button>
              </section>
            )}

            {isOwner && !isArchived && (
              <section
                className={cn(
                  "rounded-2xl border p-5",
                  decision.canDelete
                    ? "border-arena-danger/30 bg-arena-danger/5"
                    : "border-arena-warning/30 bg-arena-surface",
                )}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-xl border",
                      decision.canDelete
                        ? "border-arena-danger/35 bg-arena-danger/15 text-arena-danger"
                        : "border-arena-warning/35 bg-arena-warning/15 text-arena-warning",
                    )}
                  >
                    {decision.canDelete ? (
                      <Trash2 size={18} aria-hidden="true" />
                    ) : (
                      <ShieldAlert size={18} aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[14px] font-bold text-arena-text">
                      {t("closure.title")}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-arena-text-sec">
                      {decision.canDelete
                        ? t("closure.emptyDescription")
                        : t("closure.historyProtectedDescription", {
                            fixtures: facts.fixturesCount,
                            sessions: facts.matchSessionsCount,
                            payments: facts.paymentsCount,
                          })}
                    </p>
                  </div>
                </div>

                {decision.canDelete ? (
                  <div className="mt-4 flex flex-col gap-3">
                    <div className="flex flex-col gap-1.5">
                      <Label
                        htmlFor="confirm-delete-team"
                        className="text-[11px] font-semibold text-arena-text-sec"
                      >
                        {t("closure.confirmNameLabel", { name: team.name })}
                      </Label>
                      <Input
                        id="confirm-delete-team"
                        value={confirmDeleteName}
                        onChange={e => setConfirmDeleteName(e.target.value)}
                        placeholder={team.name}
                        className="h-10 rounded-xl border-arena-border bg-arena-bg text-sm text-arena-text"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={!canSubmitDelete || isDeleting}
                      onClick={handleDelete}
                      className="press h-10 w-full gap-1.5 rounded-xl border-arena-danger/45 bg-arena-danger/10 text-xs font-bold text-arena-danger hover:bg-arena-danger hover:text-arena-text"
                    >
                      {isDeleting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 size={14} aria-hidden="true" />
                      )}
                      {t("actions.deletePermanently")}
                    </Button>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-col gap-3">
                    <div className="flex items-start gap-2 rounded-xl border border-arena-primary/25 bg-arena-primary/8 px-3 py-2.5 text-xs text-arena-text-sec">
                      <CheckCircle2
                        size={14}
                        className="mt-0.5 shrink-0 text-arena-primary"
                        aria-hidden="true"
                      />
                      <span>{t("closure.historyGuarantee")}</span>
                    </div>

                    {!decision.canArchive && (
                      <div className="flex flex-col gap-2 rounded-xl border border-arena-warning/35 bg-arena-warning/10 p-3 text-xs text-arena-text">
                        <div className="flex items-center gap-1.5 font-bold text-arena-warning">
                          <AlertTriangle size={14} aria-hidden="true" />
                          {t("closure.blockersTitle")}
                        </div>
                        {facts.futureActiveMatchSessionsCount > 0 && (
                          <div className="flex items-center justify-between gap-2">
                            <span>
                              {t("closure.futureEventsBlocker", {
                                count: facts.futureActiveMatchSessionsCount,
                              })}
                            </span>
                            <Link
                              href="/arena/events"
                              className="inline-flex shrink-0 items-center gap-1 font-bold text-arena-primary hover:underline"
                            >
                              <Calendar size={12} aria-hidden="true" />
                              {t("closure.resolveEvents")}
                            </Link>
                          </div>
                        )}
                        {facts.pendingValidationPaymentsCount > 0 && (
                          <div className="flex items-center justify-between gap-2">
                            <span>
                              {t("closure.pendingPaymentsBlocker", {
                                count: facts.pendingValidationPaymentsCount,
                              })}
                            </span>
                            <Link
                              href="/arena/payments"
                              className="inline-flex shrink-0 items-center gap-1 font-bold text-arena-primary hover:underline"
                            >
                              <Wallet size={12} aria-hidden="true" />
                              {t("closure.resolvePayments")}
                            </Link>
                          </div>
                        )}
                      </div>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      disabled={!decision.canArchive || isArchiving}
                      onClick={handleArchive}
                      className="press h-10 w-full gap-1.5 rounded-xl border-arena-warning/45 bg-arena-warning/10 text-xs font-bold text-arena-warning hover:bg-arena-warning hover:text-arena-bg"
                    >
                      {isArchiving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Archive size={14} aria-hidden="true" />
                      )}
                      {t("actions.archive")}
                    </Button>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>

        {/* Archived teams list */}
        {archivedTeams.length > 0 && (
          <section className="rounded-2xl border border-arena-border bg-arena-surface p-5">
            <div className="mb-3 flex items-center gap-2">
              <Archive
                size={16}
                className="text-arena-text-muted"
                aria-hidden="true"
              />
              <h2 className="text-sm font-bold text-arena-text">
                {t("archivedSection.title")}
              </h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {archivedTeams.map(item => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-arena-border/80 bg-arena-bg/60 px-3.5 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-arena-text">
                      {item.name}
                    </p>
                    {item.archivedAt && (
                      <p className="text-[11px] text-arena-text-muted">
                        {format.dateTime(new Date(item.archivedAt), {
                          dateStyle: "medium",
                        })}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Link
                      href={`/arena/team?teamId=${item.id}`}
                      className="btn-press rounded-lg border border-arena-border bg-arena-surface px-2.5 py-1.5 text-[11px] font-semibold text-arena-text-sec hover:text-arena-text"
                    >
                      {t("actions.viewReadOnly")}
                    </Link>
                    {item.isOwner && (
                      <button
                        type="button"
                        onClick={() => handleReactivate(item.id)}
                        disabled={isReactivating}
                        className="press rounded-lg bg-arena-primary/15 px-2.5 py-1.5 text-[11px] font-bold text-arena-primary hover:bg-arena-primary/25"
                      >
                        {t("actions.reactivateShort")}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {transferSheetOpen && transfer && (
        <TransferTeamSheet
          candidates={transfer.candidates}
          onChanged={async () => {
            await queryClient.invalidateQueries({
              queryKey: teamTransferQueryKey(team.id),
            });
            await refreshStatus();
          }}
          onClose={() => setTransferSheetOpen(false)}
          pending={pendingTransfer}
          teamId={team.id}
          teamName={team.name}
        />
      )}
    </motion.div>
  );
}
