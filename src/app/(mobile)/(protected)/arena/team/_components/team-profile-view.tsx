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
  ReceiptText,
  Save,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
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
import {
  SCREEN_HEADER_ACTION,
  SCREEN_HEADER_ICON_ACTION,
  ScreenHeader,
} from "@/components/arena/screen-header";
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
import { formatArenaDate } from "@/lib/arena-date";
import { type OwnerTransferData, teamNameMatches } from "@/lib/transfer-ui";
import { cn } from "@/lib/utils";
import { CreateClubSheet } from "../../club/_components/create-club-sheet";
import { useMyClubs } from "../../club/_hooks/use-club-calendar";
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
  accountId: string;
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
  accountId,
  initialStatus,
  initialCategories,
  initialSelectedCategoryIds,
  initialDiscovery,
  archivedTeams,
  transfer,
}: TeamProfileViewProps) {
  const t = useTranslations("teamProfile");
  const w = useTranslations("clubWorkspace");
  const finePolicy = useTranslations("finePolicy");
  const start = useTranslations("managementStart");
  const [creatingClub, setCreatingClub] = useState(false);
  const tNav = useTranslations("arenaNav");
  const tSettings = useTranslations("teamSettings");
  const tTransfer = useTranslations("teamTransfer");
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { myTeams, selectTeamForNavigation } = useTeams();
  const [openingStaff, setOpeningStaff] = useState(false);
  const { toast } = useToast();

  const [status, setStatus] = useState(initialStatus);
  const { team, isOwner, facts, decision, reactivationDecision } = status;
  const isArchived = team.archivedAt !== null;
  const canAccessStaff =
    !isArchived &&
    (isOwner ||
      myTeams.some(entry => entry.id === team.id && entry.staffTitle != null));
  const openStaff = async () => {
    if (openingStaff) return;
    setOpeningStaff(true);
    try {
      if (await selectTeamForNavigation(team.id, accountId)) {
        router.push("/arena/staff");
      } else {
        toast.error(t("errors.TEAM_NOT_FOUND"));
      }
    } catch {
      toast.error(t("errors.UNKNOWN"));
    } finally {
      setOpeningStaff(false);
    }
  };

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

  const eligible = isOwner && !isArchived && !team.clubId;
  const clubs = useMyClubs(eligible);
  const destinations = clubs.data?.filter(club => club.role === "admin") ?? [];
  const canSubmitDelete =
    decision?.canDelete === true &&
    teamNameMatches(confirmDeleteName, team.name);

  const selectedCategoryNames = categories
    .filter(c => selectedCategoryIds.includes(c.id))
    .map(c => c.name);
  const metaParts = [team.location, ...selectedCategoryNames].filter(Boolean);
  const metaSummary =
    metaParts.length > 0
      ? metaParts.join(" · ")
      : team.clubId
        ? (team.clubName ?? w("linked"))
        : w("independent");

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
        <div className="jb-page-inner mx-auto flex max-w-2xl flex-col gap-5 pb-24 lg:max-w-3xl">
          <ScreenHeader
            title={t("details.title")}
            actions={
              <>
                {isOwner && !isArchived && (
                  <button
                    type="button"
                    onClick={() => setActiveSheet("edit")}
                    className={SCREEN_HEADER_ACTION}
                  >
                    <Pencil size={16} aria-hidden />
                    {t("overview.edit")}
                  </button>
                )}
                {(isOwner || archivedTeams.length > 0) && (
                  <button
                    type="button"
                    onClick={() => setActiveSheet("settings")}
                    aria-label={t("overview.settingsOpen")}
                    title={t("overview.settingsOpen")}
                    className={SCREEN_HEADER_ICON_ACTION}
                  >
                    <Settings size={18} aria-hidden />
                  </button>
                )}
              </>
            }
          />

          {/* Archived Team Banner */}
          {isArchived && (
            <section className="space-y-3 rounded-arena-card border border-amber-300 bg-amber-50 p-4 dark:border-amber-500/40 dark:bg-amber-500/10">
              <div className="flex items-start gap-3">
                <Lock
                  size={18}
                  className="mt-0.5 shrink-0 text-amber-800 dark:text-amber-300"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <h2 className="text-arena-body font-bold text-amber-900 dark:text-amber-200">
                    {t("archivedBanner.title")}
                  </h2>
                  <p className="text-arena-meta leading-relaxed text-amber-800/90 dark:text-amber-200/80">
                    {t("archivedBanner.description", {
                      date: team.archivedAt
                        ? formatArenaDate(team.archivedAt, locale, {
                            showTime: false,
                            showYear: true,
                          })
                        : "—",
                    })}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  className="press inline-flex min-h-11 items-center font-bold underline"
                  href={`/arena/payments?archive=${team.id}`}
                >
                  {tNav("payments")}
                </Link>
                {isOwner && reactivationDecision.canReactivate && (
                  <Button
                    loading={isReactivating && reactivatingId === team.id}
                    type="button"
                    size="sm"
                    disabled={isReactivating}
                    onClick={() => handleReactivate(team.id)}
                    className="press min-h-11 bg-arena-primary text-arena-on-primary"
                  >
                    {!(isReactivating && reactivatingId === team.id) && (
                      <ArchiveRestore size={14} />
                    )}
                    {t("actions.reactivate")}
                  </Button>
                )}
              </div>
            </section>
          )}

          {/* 1. Compact White Horizontal Team Identity Card */}
          <section className="flex flex-wrap items-center gap-4 rounded-arena-card border border-arena-border bg-arena-surface p-4 shadow-xs">
            <div className="relative shrink-0">
              <TeamBadge
                teamId={team.id}
                name={team.name}
                logoUrl={logoUrl}
                size="lg"
                className="size-16 rounded-arena-card"
              />
              {isOwner && !isArchived && (
                <button
                  type="button"
                  onClick={() => setActiveSheet("edit")}
                  aria-label={t("overview.edit")}
                  title={t("overview.edit")}
                  className="press absolute -bottom-2 -right-2 flex size-11 border-[7px] border-transparent bg-clip-padding items-center justify-center rounded-full bg-arena-primary text-arena-on-primary"
                >
                  <Pencil size={12} strokeWidth={2.4} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="min-w-0 flex-1 basis-36 space-y-1.5 wrap-anywhere">
              <h2 className="text-arena-section font-bold leading-tight text-arena-text">
                {team.name}
              </h2>
              <p className="text-arena-meta font-medium text-arena-text-sec">
                {metaSummary}
              </p>
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2.5 py-0.5 text-arena-label font-bold",
                  isArchived
                    ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                    : "bg-arena-primary/12 text-arena-primary",
                )}
              >
                {isArchived ? t("status.archivedBadge") : t("overview.active")}
              </span>
            </div>
          </section>

          {/* 2. Night-pitch public team page card */}
          {status.canManagePage && isOwner && !isArchived && (
            <section className="space-y-3 rounded-arena-card bg-arena-night p-4 text-white shadow-sm dark:border dark:border-arena-border dark:bg-arena-surface-el">
              <span className="inline-flex items-center rounded-full bg-[#c6ff00]/15 px-2.5 py-0.5 text-arena-label font-bold uppercase tracking-wider text-[#c6ff00]">
                {t("publicBanner.eyebrow")}
              </span>
              <div className="space-y-1">
                <h2 className="jb-font-esports text-arena-section font-bold uppercase leading-tight tracking-tight">
                  {t("publicBanner.title")}
                </h2>
                <p className="text-arena-meta leading-relaxed opacity-85">
                  {t("publicBanner.subtitle")}
                </p>
              </div>
              <Link
                href={`/arena/team/public?teamId=${team.id}`}
                className="press flex min-h-12 w-full items-center justify-center gap-2 rounded-arena-control bg-[#c6ff00] px-4 text-arena-body font-bold text-arena-night transition-opacity hover:opacity-95"
              >
                <span>{t("publicBanner.cta")}</span>
                <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" />
              </Link>
            </section>
          )}

          {/* 3. Compact Team Management List */}
          {(!isArchived || team.clubId != null) && (
            <section className="space-y-2.5">
              <h2 className="text-arena-meta font-bold uppercase tracking-wider text-arena-text-muted">
                {t("overview.managementTitle")}
              </h2>

              <div className="space-y-2.5">
                {isOwner && !isArchived && (
                  <Link
                    href={`/arena/team/fines?teamId=${team.id}`}
                    className="press flex w-full items-center gap-3.5 rounded-arena-card border border-arena-border bg-arena-surface p-3.5 text-arena-body font-bold text-arena-text shadow-xs transition-colors hover:border-arena-primary/50"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-arena-control bg-arena-surface-el text-arena-primary">
                      <ReceiptText size={18} strokeWidth={2} aria-hidden />
                    </span>
                    {finePolicy("title")}
                    <ChevronRight
                      className="ml-auto shrink-0 text-arena-text-muted"
                      size={17}
                      aria-hidden
                    />
                  </Link>
                )}
                {canAccessStaff && (
                  <button
                    type="button"
                    disabled={openingStaff}
                    aria-busy={openingStaff}
                    onClick={openStaff}
                    className="press flex w-full items-center text-left gap-3.5 rounded-arena-card border border-arena-border bg-arena-surface p-3.5 shadow-xs transition-colors hover:border-arena-primary/50"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-arena-control bg-arena-surface-el text-arena-primary">
                      <ShieldCheck
                        size={18}
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-arena-body font-bold text-arena-text">
                        {t("overview.staffTitle")}
                      </span>
                      <span className="mt-0.5 block text-arena-meta text-arena-text-sec">
                        {t(
                          isOwner
                            ? "overview.staffSubtitle"
                            : "overview.staffReadOnly",
                        )}
                      </span>
                    </span>
                    <ChevronRight
                      size={17}
                      strokeWidth={2}
                      className="shrink-0 text-arena-text-muted"
                      aria-hidden="true"
                    />
                  </button>
                )}

                {!isArchived && (
                  <button
                    type="button"
                    onClick={() => setActiveSheet("discovery")}
                    className="press flex w-full items-center gap-3.5 rounded-arena-card border border-arena-border bg-arena-surface p-3.5 text-left shadow-xs transition-colors hover:border-arena-primary/50"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-arena-control bg-arena-surface-el text-arena-primary">
                      <Compass size={18} strokeWidth={2} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-arena-body font-bold text-arena-text">
                        {t("overview.discoveryTitle")}
                      </p>
                      <p className="mt-0.5 truncate text-arena-meta text-arena-text-sec">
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

                {!team.clubId && !isArchived && (
                  <div className="rounded-arena-card border border-arena-border bg-arena-surface p-3.5">
                    <div className="flex items-center gap-3.5">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-arena-control bg-arena-surface-el text-arena-primary">
                        <ClubCrestIcon size={20} aria-hidden />
                      </span>
                      <div>
                        <p className="text-arena-body font-bold">
                          {w("independent")}
                        </p>
                        <p className="mt-1 text-arena-meta text-arena-text-sec">
                          {w("autonomy")}
                        </p>
                      </div>
                    </div>
                    {eligible && (
                      <button
                        type="button"
                        className="press mt-3 min-h-11 w-full rounded-arena-control bg-arena-primary/10 px-2 py-2 text-arena-body font-bold text-arena-primary disabled:opacity-70"
                        disabled={clubs.isLoading}
                        onClick={() =>
                          clubs.isError
                            ? void clubs.refetch()
                            : setCreatingClub(true)
                        }
                      >
                        {clubs.isError
                          ? w("retry")
                          : destinations.length
                            ? start("linkOrCreate")
                            : start("createWith")}
                      </button>
                    )}
                  </div>
                )}
                {team.clubId && !team.clubName && (
                  <p className="px-1 text-arena-body text-arena-text-sec">
                    {w("private")}
                  </p>
                )}
                {team.clubId && team.clubName && (
                  <Link
                    href={`/arena/club/${team.clubId}`}
                    className="press flex items-center gap-3.5 rounded-arena-card border border-arena-border bg-arena-surface p-3.5 shadow-xs transition-colors hover:border-arena-primary/50"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-arena-control bg-arena-surface-el text-arena-primary">
                      <ClubCrestIcon
                        size={20}
                        strokeWidth={1.9}
                        aria-hidden="true"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-arena-body font-bold text-arena-text">
                        {team.clubName}
                      </p>
                      <p className="mt-0.5 truncate text-arena-meta text-arena-text-sec">
                        {start("open")}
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
          )}
        </div>
      </motion.div>

      {eligible && creatingClub && (
        <CreateClubSheet
          teamId={team.id}
          teamName={team.name}
          setup={{ accountId, destinations }}
          onClose={() => setCreatingClub(false)}
        />
      )}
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
                <section className="space-y-3 rounded-arena-card border border-arena-border bg-arena-surface p-4">
                  <div className="flex items-start gap-2.5">
                    <ArrowLeftRight
                      size={16}
                      className="mt-0.5 shrink-0 text-arena-primary"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="text-arena-body font-bold text-arena-text">
                        {tTransfer("entry.title")}
                      </h3>
                      <p className="text-arena-meta leading-relaxed text-arena-text-sec">
                        {tTransfer("entry.sub")}
                      </p>
                    </div>
                  </div>

                  {pendingTransfer ? (
                    <div className="flex items-center gap-2 rounded-arena-control border border-amber-300 bg-amber-50 px-3 py-2 text-arena-meta text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
                      <Clock size={14} className="shrink-0" />
                      <span className="truncate">
                        {tTransfer("entry.pendingSub", {
                          recipient:
                            pendingTransfer.toName ??
                            pendingTransfer.toEmail ??
                            "",
                          date: formatArenaDate(
                            pendingTransfer.expiresAt,
                            locale,
                            { showTime: false, showYear: true },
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

              {isOwner && decision && facts && !isArchived && (
                <section className="space-y-3 rounded-arena-card border border-arena-danger/35 bg-arena-danger/[0.03] p-4">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert
                      size={16}
                      className="mt-0.5 shrink-0 text-arena-danger"
                    />
                    <div className="space-y-1">
                      <h3 className="text-arena-body font-bold text-arena-text">
                        {t("closure.title")}
                      </h3>
                      <p className="text-arena-meta leading-relaxed text-arena-text-sec">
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
                    <div className="space-y-2 rounded-arena-control border border-amber-300 bg-amber-50 p-3 text-arena-meta text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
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
                        className="text-arena-meta text-arena-text-sec"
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
                  <h3 className="text-arena-meta font-bold uppercase tracking-wider text-arena-text-muted">
                    {t("archivedSection.title")}
                  </h3>
                  <div className="space-y-2">
                    {archivedTeams.map(item => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-arena-control border border-arena-border bg-arena-surface p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-arena-body font-bold text-arena-text">
                            {item.name}
                          </p>
                          {item.location && (
                            <p className="truncate text-arena-meta text-arena-text-muted">
                              {item.location}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <Link
                            href={`/arena/team?teamId=${item.id}`}
                            onClick={() => setActiveSheet(null)}
                            className="press inline-flex min-h-11 items-center rounded-arena-control border border-arena-border px-2.5 text-arena-meta font-bold text-arena-text"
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
                              className="press min-h-11 bg-arena-primary text-arena-meta text-arena-on-primary"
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
