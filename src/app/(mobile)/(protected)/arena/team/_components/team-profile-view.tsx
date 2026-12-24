"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  ChevronRight,
  Clock,
  Compass,
  Lock,
  Pencil,
  Save,
  Settings,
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
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { ClubCrestIcon } from "@/components/arena/club-crest-icon";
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

type TeamSheet = "edit" | "discovery" | "settings" | null;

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

  const [activeSheet, setActiveSheet] = useState<TeamSheet>(null);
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
  const [reactivatingId, setReactivatingId] = useState<number>();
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
        setActiveSheet(null);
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
        setActiveSheet(null);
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
        setActiveSheet(null);
      } else {
        toast.error(t(teamProfileErrorKey(res.error.code)));
      }
    });
  }

  function handleReactivate(targetTeamId: number) {
    setReactivatingId(targetTeamId);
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

  const selectedCategoryNames = categories
    .filter(c => selectedCategoryIds.includes(c.id))
    .map(c => c.name);
  const metaParts = [team.location, ...selectedCategoryNames].filter(Boolean);
  const metaSummary =
    metaParts.length > 0
      ? metaParts.join(" · ")
      : team.clubId
        ? t("scope.clubTeam")
        : t("scope.recreational");

  const isDiscoverable =
    discovery.discoverableForMatches ||
    discovery.discoverableForCompetitions ||
    discovery.discoverableForAthletes;
  const discoverySummary = isDiscoverable
    ? t("overview.discoveryVisible", { radius: discovery.matchSearchRadiusKm })
    : t("overview.discoveryPrivate");

  return (
    <>
      <motion.div
        className="jb-page"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
      >
        <div className="jb-page-inner mx-auto flex max-w-2xl flex-col gap-5 pb-24 lg:max-w-5xl">
          {/* Header */}
          <header className="flex items-center justify-between gap-3">
            <h1 className="jb-title uppercase tracking-tight">
              {t("details.title")}
            </h1>

            <div className="flex items-center gap-2">
              {isOwner && !isArchived && (
                <button
                  type="button"
                  onClick={() => setActiveSheet("edit")}
                  className="press inline-flex min-h-10 items-center gap-1.5 rounded-full border border-arena-border bg-arena-surface px-3.5 text-sm font-bold text-arena-text transition-colors hover:border-arena-primary"
                >
                  <Pencil size={14} strokeWidth={2.1} aria-hidden="true" />
                  <span>{t("overview.edit")}</span>
                </button>
              )}

              {(isOwner || archivedTeams.length > 0) && (
                <button
                  type="button"
                  onClick={() => setActiveSheet("settings")}
                  aria-label={t("overview.settingsOpen")}
                  title={t("overview.settingsOpen")}
                  className="press flex size-10 items-center justify-center rounded-full border border-arena-border bg-arena-surface text-arena-text transition-colors hover:border-arena-primary hover:text-arena-primary"
                >
                  <Settings size={18} strokeWidth={2} aria-hidden="true" />
                </button>
              )}
            </div>
          </header>

          {/* Archived Team Banner */}
          {isArchived && (
            <section className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-500/40 dark:bg-amber-500/10">
              <div className="flex items-start gap-3">
                <Lock
                  size={18}
                  className="mt-0.5 shrink-0 text-amber-800 dark:text-amber-300"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <h2 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                    {t("archivedBanner.title")}
                  </h2>
                  <p className="text-xs leading-relaxed text-amber-800/90 dark:text-amber-200/80">
                    {t("archivedBanner.description", {
                      date: team.archivedAt
                        ? format.dateTime(new Date(team.archivedAt), {
                            dateStyle: "medium",
                          })
                        : "—",
                    })}
                  </p>
                </div>
              </div>
              {isOwner && reactivationDecision.canReactivate && (
                <Button
                  loading={isReactivating && reactivatingId === team.id}
                  type="button"
                  size="sm"
                  disabled={isReactivating}
                  onClick={() => handleReactivate(team.id)}
                  className="press min-h-10 bg-arena-primary text-arena-on-primary"
                >
                  {!(isReactivating && reactivatingId === team.id) && (
                    <ArchiveRestore size={14} />
                  )}
                  {t("actions.reactivate")}
                </Button>
              )}
            </section>
          )}

          <div className="grid gap-5 lg:grid-cols-2 lg:items-start lg:gap-6">
            <div className="flex min-w-0 flex-col gap-5">
              {/* 1. Compact White Horizontal Team Identity Card */}
              <section className="flex items-center gap-4 rounded-2xl border border-arena-border bg-arena-surface p-4 shadow-xs">
                <div className="relative shrink-0">
                  <TeamBadge
                    teamId={team.id}
                    name={team.name}
                    logoUrl={logoUrl}
                    size="lg"
                    className="size-16 rounded-2xl"
                  />
                  {isOwner && !isArchived && (
                    <button
                      type="button"
                      onClick={() => setActiveSheet("edit")}
                      aria-label={t("overview.edit")}
                      title={t("overview.edit")}
                      className="press absolute -bottom-1 -right-1 flex size-7 after:absolute after:-inset-2 after:content-[''] items-center justify-center rounded-full bg-arena-primary text-arena-on-primary shadow-sm ring-2 ring-arena-surface"
                    >
                      <Pencil size={12} strokeWidth={2.4} aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <h2 className="truncate text-lg font-bold leading-tight text-arena-text">
                    {team.name}
                  </h2>
                  <p className="truncate text-xs font-medium text-arena-text-sec">
                    {metaSummary}
                  </p>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                      isArchived
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                        : "bg-arena-primary/12 text-arena-primary",
                    )}
                  >
                    {isArchived
                      ? t("status.archivedBadge")
                      : t("overview.active")}
                  </span>
                </div>
              </section>

              {/* 2. Midnight Editorial Public Team Page Card */}
              {!isArchived && (
                <section className="space-y-3 rounded-2xl bg-arena-text p-4 text-arena-bg shadow-sm dark:bg-arena-surface-el dark:text-arena-text">
                  <span className="inline-flex items-center rounded-full bg-arena-bg/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-arena-bg dark:bg-arena-primary/15 dark:text-arena-primary">
                    {t("publicBanner.eyebrow")}
                  </span>
                  <div className="space-y-1">
                    <h2 className="jb-font-esports text-xl font-bold uppercase leading-tight tracking-tight">
                      {t("publicBanner.title")}
                    </h2>
                    <p className="text-xs leading-relaxed opacity-85">
                      {t("publicBanner.subtitle")}
                    </p>
                  </div>
                  <Link
                    href={`/arena/team/public?teamId=${team.id}`}
                    className="press flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-arena-primary px-4 text-sm font-bold text-arena-on-primary transition-opacity hover:opacity-95"
                  >
                    <span>{t("publicBanner.cta")}</span>
                    <ArrowRight
                      size={16}
                      strokeWidth={2.4}
                      aria-hidden="true"
                    />
                  </Link>
                </section>
              )}
            </div>
            {/* 3. Compact Team Management List */}
            <section className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-arena-text-muted">
                {t("overview.managementTitle")}
              </h2>

              <div className="space-y-2.5">
                {canAccessStaff && (
                  <Link
                    href="/arena/staff"
                    className="press flex items-center gap-3.5 rounded-2xl border border-arena-border bg-arena-surface p-3.5 shadow-xs transition-colors hover:border-arena-primary/50"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-arena-text text-arena-bg dark:bg-arena-surface-el dark:text-arena-primary">
                      <ShieldCheck
                        size={18}
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-arena-text">
                        {t("overview.staffTitle")}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-arena-text-sec">
                        {t("overview.staffSubtitle")}
                      </p>
                    </div>
                    <ChevronRight
                      size={17}
                      strokeWidth={2}
                      className="shrink-0 text-arena-text-muted"
                      aria-hidden="true"
                    />
                  </Link>
                )}

                {!isArchived && (
                  <button
                    type="button"
                    onClick={() => setActiveSheet("discovery")}
                    className="press flex w-full items-center gap-3.5 rounded-2xl border border-arena-border bg-arena-surface p-3.5 text-left shadow-xs transition-colors hover:border-arena-primary/50"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-arena-text text-arena-bg dark:bg-arena-surface-el dark:text-arena-primary">
                      <Compass size={18} strokeWidth={2} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-arena-text">
                        {t("overview.discoveryTitle")}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-arena-text-sec">
                        {discoverySummary}
                      </p>
                    </div>
                    <ChevronRight
                      size={17}
                      strokeWidth={2}
                      className="shrink-0 text-arena-text-muted"
                      aria-hidden="true"
                    />
                  </button>
                )}

                {team.clubId && (
                  <Link
                    href={`/arena/club/${team.clubId}`}
                    className="press flex items-center gap-3.5 rounded-2xl border border-arena-border bg-arena-surface p-3.5 shadow-xs transition-colors hover:border-arena-primary/50"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-arena-text text-arena-bg dark:bg-arena-surface-el dark:text-arena-primary">
                      <ClubCrestIcon
                        size={20}
                        strokeWidth={1.9}
                        aria-hidden="true"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-arena-text">
                        {tNav("club")}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-arena-text-sec">
                        {t("scope.clubTeam")}
                      </p>
                    </div>
                    <ChevronRight
                      size={17}
                      strokeWidth={2}
                      className="shrink-0 text-arena-text-muted"
                      aria-hidden="true"
                    />
                  </Link>
                )}
              </div>
            </section>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {/* Sheet 1: Edit Team Identity & Logo */}
        {activeSheet === "edit" && (
          <BottomSheet
            title={t("overview.editSheetTitle")}
            onClose={() => setActiveSheet(null)}
          >
            <div className="space-y-5 pb-4">
              <TeamLogoSection
                canEdit={isOwner && !isArchived}
                logoUrl={logoUrl}
                onLogoChange={url => {
                  setLogoUrl(url);
                  void refreshStatus();
                }}
                teamId={team.id}
                teamName={team.name}
              />

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="team-name">{t("details.fields.name")}</Label>
                  <Input
                    id="team-name"
                    value={form.name}
                    onChange={e =>
                      setForm(prev => ({ ...prev, name: e.target.value }))
                    }
                    disabled={!isOwner || isArchived || isSaving}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="team-location">
                    {t("details.fields.location")}
                  </Label>
                  <Input
                    id="team-location"
                    value={form.location}
                    placeholder={t("details.placeholders.location")}
                    onChange={e =>
                      setForm(prev => ({ ...prev, location: e.target.value }))
                    }
                    disabled={!isOwner || isArchived || isSaving}
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label>{t("details.fields.category")}</Label>
                  <TeamCategoryMultiSelect
                    categories={categories}
                    disabled={!isOwner || isArchived || isSaving}
                    onCategoryCreated={handleCategoryCreated}
                    onChange={setSelectedCategoryIds}
                    selectedIds={selectedCategoryIds}
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="team-home-ground">
                    {t("details.fields.homeGround")}
                  </Label>
                  <Input
                    id="team-home-ground"
                    value={form.homeGround}
                    placeholder={t("details.placeholders.homeGround")}
                    onChange={e =>
                      setForm(prev => ({ ...prev, homeGround: e.target.value }))
                    }
                    disabled={!isOwner || isArchived || isSaving}
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="team-description">
                    {t("details.fields.description")}
                  </Label>
                  <Textarea
                    id="team-description"
                    rows={3}
                    value={form.description}
                    placeholder={t("details.placeholders.description")}
                    onChange={e =>
                      setForm(prev => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    disabled={!isOwner || isArchived || isSaving}
                  />
                </div>
              </div>

              {isOwner && !isArchived && (
                <Button
                  loading={isSaving}
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveProfile}
                  className="press min-h-12 w-full bg-arena-primary font-bold text-arena-on-primary"
                >
                  {!isSaving && <Save size={15} />}
                  {t("actions.save")}
                </Button>
              )}
            </div>
          </BottomSheet>
        )}

        {/* Sheet 2: Discovery & Invites */}
        {activeSheet === "discovery" && (
          <BottomSheet
            title={t("overview.discoveryTitle")}
            onClose={() => setActiveSheet(null)}
          >
            <div className="space-y-4 pb-4">
              <TeamDiscoverySection
                canEdit={isOwner && !isArchived}
                value={discovery}
                teamLocation={form.location}
                onChange={patch =>
                  setDiscovery(prev => ({ ...prev, ...patch }))
                }
              />
              {isOwner && !isArchived && (
                <Button
                  loading={isSavingDiscovery}
                  type="button"
                  disabled={isSavingDiscovery}
                  onClick={handleSaveDiscovery}
                  className="press min-h-12 w-full bg-arena-primary font-bold text-arena-on-primary"
                >
                  {!isSavingDiscovery && <Save size={15} />}
                  {t("actions.save")}
                </Button>
              )}
            </div>
          </BottomSheet>
        )}

        {/* Sheet 3: Team Settings (Ownership Transfer, Closure/Archive, Archived Teams) */}
        {activeSheet === "settings" && (
          <BottomSheet
            title={t("overview.settingsTitle")}
            onClose={() => setActiveSheet(null)}
          >
            <div className="space-y-6 pb-4">
              {isOwner && !isArchived && transfer && (
                <section className="space-y-3 rounded-2xl border border-arena-border bg-arena-surface p-4">
                  <div className="flex items-start gap-2.5">
                    <ArrowLeftRight
                      size={16}
                      className="mt-0.5 shrink-0 text-arena-primary"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="text-sm font-bold text-arena-text">
                        {tTransfer("entry.title")}
                      </h3>
                      <p className="text-xs leading-relaxed text-arena-text-sec">
                        {tTransfer("entry.sub")}
                      </p>
                    </div>
                  </div>

                  {pendingTransfer ? (
                    <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
                      <Clock size={14} className="shrink-0" />
                      <span className="truncate">
                        {tTransfer("entry.pendingSub", {
                          recipient:
                            pendingTransfer.toName ??
                            pendingTransfer.toEmail ??
                            "",
                          date: format.dateTime(
                            new Date(pendingTransfer.expiresAt),
                            { dateStyle: "medium" },
                          ),
                        })}
                      </span>
                    </div>
                  ) : null}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setActiveSheet(null);
                      setTransferSheetOpen(true);
                    }}
                    className="press min-h-10 w-full"
                  >
                    <ArrowLeftRight size={14} />
                    {pendingTransfer
                      ? tTransfer("entry.view")
                      : tTransfer("entry.cta")}
                  </Button>
                </section>
              )}

              {isOwner && !isArchived && (
                <section className="space-y-3 rounded-2xl border border-arena-danger/35 bg-arena-danger/[0.03] p-4">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert
                      size={16}
                      className="mt-0.5 shrink-0 text-arena-danger"
                    />
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-arena-text">
                        {t("closure.title")}
                      </h3>
                      <p className="text-xs leading-relaxed text-arena-text-sec">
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

                  {!decision.canArchive && (
                    <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
                      <p className="flex items-center gap-1.5 font-bold">
                        <AlertTriangle size={14} />
                        {t("closure.blockersTitle")}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {facts.futureActiveMatchSessionsCount > 0 && (
                          <Link
                            href="/arena/events"
                            className="inline-flex items-center gap-1 underline"
                          >
                            <Calendar size={12} />
                            {t("closure.futureEventsBlocker", {
                              count: facts.futureActiveMatchSessionsCount,
                            })}
                          </Link>
                        )}
                        {facts.pendingValidationPaymentsCount > 0 && (
                          <Link
                            href="/arena/payments"
                            className="inline-flex items-center gap-1 underline"
                          >
                            <Wallet size={12} />
                            {t("closure.pendingPaymentsBlocker", {
                              count: facts.pendingValidationPaymentsCount,
                            })}
                          </Link>
                        )}
                      </div>
                    </div>
                  )}

                  {decision.canDelete ? (
                    <div className="space-y-2.5">
                      <Label
                        htmlFor="confirm-delete-team"
                        className="text-xs text-arena-text-sec"
                      >
                        {t("closure.confirmNameLabel", { name: team.name })}
                      </Label>
                      <Input
                        id="confirm-delete-team"
                        value={confirmDeleteName}
                        onChange={e => setConfirmDeleteName(e.target.value)}
                        placeholder={team.name}
                      />
                      <Button
                        loading={isDeleting}
                        type="button"
                        variant="destructive"
                        disabled={!canSubmitDelete || isDeleting}
                        onClick={handleDelete}
                        className="press min-h-11 w-full"
                      >
                        {!isDeleting && <Trash2 size={14} />}
                        {t("actions.deletePermanently")}
                      </Button>
                    </div>
                  ) : (
                    <Button
                      loading={isArchiving}
                      type="button"
                      variant="outline"
                      disabled={!decision.canArchive || isArchiving}
                      onClick={handleArchive}
                      className="press min-h-11 w-full border-arena-danger/40 text-arena-danger hover:bg-arena-danger/10"
                    >
                      {!isArchiving && <Archive size={14} />}
                      {t("actions.archive")}
                    </Button>
                  )}
                </section>
              )}

              {archivedTeams.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-arena-text-muted">
                    {t("archivedSection.title")}
                  </h3>
                  <div className="space-y-2">
                    {archivedTeams.map(item => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-arena-border bg-arena-surface p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-arena-text">
                            {item.name}
                          </p>
                          {item.location && (
                            <p className="truncate text-xs text-arena-text-muted">
                              {item.location}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <Link
                            href={`/arena/team?teamId=${item.id}`}
                            onClick={() => setActiveSheet(null)}
                            className="press inline-flex min-h-9 items-center rounded-lg border border-arena-border px-2.5 text-xs font-bold text-arena-text"
                          >
                            {t("actions.viewReadOnly")}
                          </Link>
                          {item.isOwner && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={isReactivating}
                              loading={
                                isReactivating && reactivatingId === item.id
                              }
                              onClick={() => handleReactivate(item.id)}
                              className="press min-h-9 bg-arena-primary text-xs text-arena-on-primary"
                            >
                              {t("actions.reactivateShort")}
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </BottomSheet>
        )}
      </AnimatePresence>

      {transferSheetOpen && transfer && (
        <TransferTeamSheet
          candidates={transfer.candidates}
          onClose={() => setTransferSheetOpen(false)}
          onChanged={async () => {
            await queryClient.invalidateQueries({
              queryKey: teamTransferQueryKey(team.id),
            });
            await refreshStatus();
          }}
          pending={pendingTransfer ?? null}
          teamId={team.id}
          teamName={team.name}
        />
      )}
    </>
  );
}
