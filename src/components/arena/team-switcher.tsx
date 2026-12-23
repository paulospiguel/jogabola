"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  ChevronsUpDown,
  ListTree,
  Lock,
  Plus,
  Settings2,
  Shield,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useMyClubs } from "@/app/(mobile)/(protected)/arena/club/_hooks/use-club-calendar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LoadingAnnouncement } from "@/components/ui/page-loader";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { useTeams } from "@/hooks/use-teams";
import { useToast } from "@/hooks/use-toast-custom";
import { useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { useLockedTeam } from "./locked-team-context";
import { TeamBadge } from "./team-badge";
import { useTeamGate } from "./team-gate-context";

export interface Team {
  id: number;
  name: string;
  slug?: string;
  clubId?: number | null;
  logoUrl?: string | null;
}

interface TeamSwitcherProps {
  variant?: "sidebar" | "header";
}

export function TeamSwitcher({ variant = "sidebar" }: TeamSwitcherProps) {
  if (variant === "header") {
    return <HeaderTeamSwitcher />;
  }
  return <SidebarTeamSwitcher />;
}

function TeamGlyph({
  team,
  iconClassName,
  badgeClassName,
}: {
  team?: Team | null;
  iconClassName: string;
  badgeClassName: string;
}) {
  if (team?.logoUrl) {
    return (
      <TeamBadge
        teamId={team.id}
        name={team.name}
        logoUrl={team.logoUrl}
        size="xs"
        className={badgeClassName}
      />
    );
  }
  return <Shield className={iconClassName} strokeWidth={2} />;
}

function HeaderTeamMenuItems({
  myTeams,
  activeTeamId,
  canOpenTeamSettings,
  isPlanLoading,
  canCreateTeam,
  onSelectTeam,
  onOpenCreate,
  t,
}: {
  myTeams: Team[];
  activeTeamId: number | null | undefined;
  canOpenTeamSettings: boolean;
  isPlanLoading: boolean;
  canCreateTeam: boolean;
  onSelectTeam: (id: number) => void;
  onOpenCreate: () => void;
  t: ReturnType<typeof useTranslations<"arenaNav.teamSwitcher">>;
}) {
  return (
    <>
      {myTeams.map(team => (
        <DropdownMenuItem
          key={team.id}
          aria-current={team.id === activeTeamId ? "true" : undefined}
          onClick={() => onSelectTeam(team.id)}
          className={cn(
            "press flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-xs transition-colors focus:bg-arena-surface-el focus:text-arena-text",
            team.id === activeTeamId
              ? "bg-arena-primary/10 text-arena-primary"
              : "text-arena-text-sec hover:text-arena-text",
          )}
        >
          <TeamGlyph
            team={team}
            badgeClassName="size-5 rounded"
            iconClassName={cn(
              "size-3.5",
              team.id === activeTeamId
                ? "text-arena-primary"
                : "text-arena-text-muted",
            )}
          />
          <span className="min-w-0 flex-1 font-semibold wrap-anywhere">
            {team.name}
            <TeamScope team={team} menu />
          </span>
          {team.id === activeTeamId && (
            <div className="size-1.5 rounded-full bg-arena-primary" />
          )}
        </DropdownMenuItem>
      ))}
      <DropdownMenuSeparator className="bg-arena-border" />
      {canOpenTeamSettings && (
        <DropdownMenuItem asChild>
          <Link
            href="/arena/team"
            className="press flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-arena-text transition-colors focus:bg-arena-surface-el focus:text-arena-text"
          >
            <div className="flex size-5 shrink-0 items-center justify-center rounded bg-arena-surface-el text-arena-text-muted">
              <Settings2 className="size-3" strokeWidth={2.2} />
            </div>
            <span className="ml-1 text-xs font-semibold">
              {t("teamSettings")}
            </span>
          </Link>
        </DropdownMenuItem>
      )}
      {!isPlanLoading &&
        (canCreateTeam ? (
          <DropdownMenuItem
            onClick={onOpenCreate}
            className="press flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-arena-text transition-colors focus:bg-arena-surface-el focus:text-arena-text"
          >
            <div className="flex size-5 shrink-0 items-center justify-center rounded bg-arena-surface-el text-arena-text-muted">
              <Plus className="size-3" strokeWidth={2.5} />
            </div>
            <span className="ml-1 text-xs font-semibold">
              {t("createNewTeam")}
            </span>
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem asChild>
            <Link
              href="/arena/profile"
              className="press flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors focus:bg-arena-surface-el focus:text-arena-text"
            >
              <div className="flex size-5 shrink-0 items-center justify-center rounded bg-amber-500/15 text-amber-800 dark:text-amber-300">
                <Zap className="size-3" />
              </div>
              <span className="ml-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
                {t("upgradePlan")}
              </span>
            </Link>
          </DropdownMenuItem>
        ))}
    </>
  );
}

// ── Sub-component for Mobile Top Header ──────────────────────────────────────────
function TeamScope({ team, menu = false }: { team: Team; menu?: boolean }) {
  const { data, error } = useMyClubs(!!team.clubId, true);
  const t = useTranslations("clubWorkspace");
  const club = !error && data?.find(item => item.id === team.clubId);
  if (team.clubId === undefined) return null;
  return (
    <small
      className={cn(
        "mt-0.5 block text-[11px] font-medium leading-tight text-arena-text-sec",
        menu ? "whitespace-normal wrap-anywhere" : "truncate",
      )}
    >
      {club
        ? t(club.archivedAt ? "fromArchive" : "from", { name: club.name })
        : team.clubId
          ? t("linked")
          : t("independent")}
    </small>
  );
}

// An explicit club route remains independent of the active team.
function useTeamSelection() {
  const teams = useTeams();
  const { data } = useSession();
  const cache = useQueryClient();
  const router = useRouter();
  const path = usePathname();
  const { toast } = useToast();
  const t = useTranslations("managementStart");
  const key = ["arena", "select-team"];
  const selection = useMutation({
    mutationKey: key,
    retry: false,
    mutationFn: async (id: number) => {
      if (
        !data?.user.id ||
        !(await teams.selectTeamForNavigation(id, data.user.id))
      )
        throw Error("Team selection rejected");
    },
    onError: () => {
      toast.error(t("switchError"));
      void teams.refetch();
    },
    onSuccess: (_, id) => {
      const target = teams.myTeams.find(item => item.id === id);
      if (path === "/arena/staff" && !target?.canManage)
        router.replace("/arena");
    },
  });
  return {
    ...teams,
    setActiveTeamId: (id: number) => {
      if (id !== teams.activeTeamId && !cache.isMutating({ mutationKey: key }))
        selection.mutate(id);
    },
  };
}
function HeaderTeamSwitcher() {
  const {
    activeTeamId,
    activeTeam: activeTeamSummary,
    setActiveTeamId,
    myTeams,
    isLoading,
    canCreateTeam,
    isPlanLoading,
  } = useTeamSelection();
  const { lockedTeamId, lockedTeamName } = useLockedTeam();
  const t = useTranslations("arenaNav.teamSwitcher");
  const { openTeamCreation } = useTeamGate();

  const activeTeam = myTeams?.find((tm: Team) => tm.id === activeTeamId);
  const canOpenTeamSettings = Boolean(
    activeTeamSummary &&
      (activeTeamSummary.isOwner || activeTeamSummary.staffTitle !== null),
  );

  // Loading state
  if (isLoading) {
    return (
      <>
        <LoadingAnnouncement />
        <Skeleton className="flex h-8 items-center gap-1.5 rounded-lg border border-arena-border/30 bg-arena-surface-el/20 px-2.5 py-1.5 w-[110px]" />
      </>
    );
  }

  // Locked state — page belongs to a specific team, switching makes no sense
  if (lockedTeamId !== null) {
    const lockedTeam = myTeams?.find((tm: Team) => tm.id === lockedTeamId);
    return (
      <div
        className="arena-team-pick flex min-h-11 min-w-0 items-center gap-2 text-arena-text"
        title={t("lockedToTeam")}
        aria-disabled="true"
      >
        <TeamGlyph
          team={lockedTeam}
          badgeClassName="size-7 rounded"
          iconClassName="size-6 shrink-0 text-arena-primary"
        />
        <span className="min-w-0 truncate">
          {lockedTeam?.name ?? lockedTeamName ?? t("select")}
          {lockedTeam && <TeamScope team={lockedTeam} />}
        </span>
        <Lock className="size-3 text-arena-text-muted/60" strokeWidth={2} />
      </div>
    );
  }

  // No teams state
  if (!myTeams || myTeams.length === 0) {
    return (
      <button
        type="button"
        onClick={openTeamCreation}
        className="arena-team-pick press flex min-h-11 w-full items-center gap-1.5 rounded-lg border border-arena-primary/30 bg-arena-primary/5 px-2.5 py-1.5 font-display text-lg leading-tight font-bold text-arena-primary transition-colors hover:bg-arena-primary/10"
      >
        <Shield className="size-3.5" />
        <span className="truncate">{t("noTeam")}</span>
      </button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="arena-team-pick press flex h-11 min-w-0 w-full items-center gap-1.5 rounded-xl border border-arena-border bg-arena-surface px-2 font-display text-lg leading-tight font-bold text-arena-text transition-colors hover:border-arena-primary/35 hover:bg-arena-surface-el sm:gap-2 sm:px-3"
        >
          <TeamGlyph
            team={activeTeam}
            badgeClassName="size-6 rounded"
            iconClassName="size-6 shrink-0 text-arena-primary fill-arena-primary/12"
          />
          <span className="min-w-0 flex-1 truncate text-left">
            {activeTeam?.name ?? t("select")}
            {activeTeam && <TeamScope team={activeTeam} />}
          </span>
          <ChevronDown className="size-5 shrink-0" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="w-[min(18.5rem,calc(100vw-2rem))] max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto rounded-xl border border-arena-border bg-arena-surface p-1 shadow-xl"
        align="start"
        sideOffset={6}
      >
        <DropdownMenuLabel className="px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-arena-text-muted">
          {t("teamsLabel")}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-arena-border" />
        <HeaderTeamMenuItems
          myTeams={myTeams}
          activeTeamId={activeTeamId}
          canOpenTeamSettings={canOpenTeamSettings}
          isPlanLoading={isPlanLoading}
          canCreateTeam={canCreateTeam}
          onSelectTeam={setActiveTeamId}
          onOpenCreate={openTeamCreation}
          t={t}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ── Sub-component for Desktop Sidebar ─────────────────────────────────────────────
function SidebarTeamSwitcher() {
  const {
    activeTeamId,
    activeTeam: activeTeamSummary,
    setActiveTeamId,
    myTeams,
    isLoading,
    canCreateTeam,
    isPlanLoading,
  } = useTeamSelection();
  const { lockedTeamId, lockedTeamName } = useLockedTeam();
  const { state } = useSidebar();
  const t = useTranslations("arenaNav.teamSwitcher");
  const collapsed = state === "collapsed";
  const { openTeamCreation } = useTeamGate();

  const activeTeam = myTeams?.find((tm: Team) => tm.id === activeTeamId);
  const canOpenTeamSettings = Boolean(
    activeTeamSummary &&
      (activeTeamSummary.isOwner || activeTeamSummary.staffTitle !== null),
  );

  // Loading state
  if (isLoading) {
    return (
      <SidebarMenu>
        <SidebarMenuItem className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center">
          <LoadingAnnouncement />
          <div
            className={cn(
              "flex h-12 items-center gap-3 rounded-xl px-3",
              collapsed && "size-10 justify-center px-0",
            )}
          >
            <Skeleton className="size-8 shrink-0 rounded-lg" />
            {!collapsed && <Skeleton className="h-3 flex-1 rounded" />}
          </div>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }

  // Locked state — page belongs to a specific team, switching makes no sense
  if (lockedTeamId !== null) {
    const lockedTeam = myTeams?.find((tm: Team) => tm.id === lockedTeamId);
    const displayName = lockedTeam?.name ?? lockedTeamName ?? t("select");
    return (
      <SidebarMenu>
        <SidebarMenuItem className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center">
          <div
            className={cn(
              "flex h-12 w-full cursor-default items-center gap-3 rounded-xl border border-arena-border/30 bg-arena-surface-el/30 px-3 opacity-60 select-none",
              collapsed &&
                "size-10 justify-center gap-0 border-none bg-transparent p-0",
            )}
            title={t("lockedToTeam")}
            aria-disabled="true"
          >
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-arena-text-muted/10 text-arena-text-muted">
              <ListTree className="size-4" />
            </div>
            {!collapsed && (
              <>
                <div className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-arena-text-muted">
                    {displayName}
                  </span>
                  <span className="block truncate text-[10px] text-arena-text-muted/60">
                    {t("lockedToTeam")}
                  </span>
                </div>
                <Lock
                  className="ml-auto size-3.5 shrink-0 text-arena-text-muted/50"
                  strokeWidth={2}
                />
              </>
            )}
          </div>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }

  // No teams state
  if (!myTeams || myTeams.length === 0) {
    return (
      <SidebarMenu>
        <SidebarMenuItem className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center">
          <SidebarMenuButton
            size="lg"
            onClick={openTeamCreation}
            tooltip={t("noTeam")}
            className={cn(
              "h-12 rounded-xl border border-arena-primary/30 bg-arena-primary/5 transition-all hover:bg-arena-primary/10",
              collapsed && "size-10! justify-center gap-0 border-none p-0!",
            )}
          >
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-arena-primary/15 text-arena-primary">
              <ListTree className="size-4" />
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-arena-primary">
                  {t("noTeam")}
                </p>
                <p className="truncate text-[10px] text-arena-primary/70">
                  {t("createTeam")}
                </p>
              </div>
            )}
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className={cn(
                "h-12 rounded-xl border border-arena-border/50 bg-arena-surface-el/60 transition-all",
                "hover:bg-arena-surface-el hover:border-arena-border",
                "data-[state=open]:bg-arena-surface-el data-[state=open]:border-arena-primary/30",
                collapsed &&
                  "size-10! justify-center gap-0 border-none bg-transparent p-0!",
              )}
              tooltip={activeTeam?.name ?? t("select")}
            >
              {activeTeam?.logoUrl ? (
                <TeamBadge
                  teamId={activeTeam.id}
                  name={activeTeam.name}
                  logoUrl={activeTeam.logoUrl}
                  size="sm"
                  className="size-8 rounded-lg"
                />
              ) : (
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-arena-primary/15 text-arena-primary">
                  <ListTree className="size-4" />
                </div>
              )}

              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-arena-text">
                    {activeTeam?.name ?? t("select")}
                  </span>
                  {activeTeam && <TeamScope team={activeTeam} />}
                </div>
              )}

              {!collapsed && (
                <ChevronsUpDown className="ml-auto size-4 shrink-0 text-arena-text-muted" />
              )}
            </SidebarMenuButton>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            className="w-64 max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto rounded-xl border border-arena-border bg-arena-surface p-1 shadow-xl"
            align="start"
            side="right"
            sideOffset={8}
          >
            {myTeams.length > 1 && (
              <>
                <DropdownMenuLabel className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-widest text-arena-text-muted">
                  {t("teamsLabel")}
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-arena-border" />
                {myTeams.map((team: Team) => (
                  <DropdownMenuItem
                    key={team.id}
                    aria-current={team.id === activeTeamId ? "true" : undefined}
                    onClick={() => setActiveTeamId(team.id)}
                    className={cn(
                      "press flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 text-sm transition-colors",
                      "hover:bg-arena-surface-el focus:bg-arena-surface-el",
                      team.id === activeTeamId
                        ? "bg-arena-primary/10 text-arena-primary"
                        : "text-arena-text",
                    )}
                  >
                    {team.logoUrl ? (
                      <TeamBadge
                        teamId={team.id}
                        name={team.name}
                        logoUrl={team.logoUrl}
                        size="xs"
                        className="size-7 rounded-md"
                      />
                    ) : (
                      <div
                        className={cn(
                          "flex size-7 shrink-0 items-center justify-center rounded-md",
                          team.id === activeTeamId
                            ? "bg-arena-primary/20 text-arena-primary"
                            : "bg-arena-surface-el text-arena-text-muted",
                        )}
                      >
                        <ListTree className="size-3.5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="whitespace-normal wrap-anywhere font-semibold">
                        {team.name}
                      </p>
                      <TeamScope team={team} menu />
                    </div>
                    {team.id === activeTeamId && (
                      <div className="size-1.5 shrink-0 rounded-full bg-arena-primary" />
                    )}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator className="bg-arena-border" />
              </>
            )}

            {canOpenTeamSettings && (
              <DropdownMenuItem asChild>
                <Link
                  href="/arena/team"
                  className="press flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 text-sm text-arena-text transition-colors hover:bg-arena-surface-el focus:bg-arena-surface-el"
                >
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-arena-surface-el text-arena-text-muted">
                    <Settings2 className="size-3.5" />
                  </div>
                  <span className="font-medium">{t("teamSettings")}</span>
                </Link>
              </DropdownMenuItem>
            )}

            {!isPlanLoading &&
              (canCreateTeam ? (
                <DropdownMenuItem
                  onClick={openTeamCreation}
                  className="press flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 text-sm text-arena-text transition-colors hover:bg-arena-surface-el focus:bg-arena-surface-el"
                >
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-arena-surface-el text-arena-text-muted">
                    <Plus className="size-3.5" />
                  </div>
                  <span className="font-medium">{t("createNewTeam")}</span>
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem asChild>
                  <Link
                    href="/arena/profile"
                    className="press flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 text-sm transition-colors hover:bg-arena-surface-el focus:bg-arena-surface-el"
                  >
                    <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-amber-500/15 text-amber-800 dark:text-amber-300">
                      <Zap className="size-3.5" />
                    </div>
                    <span className="font-medium text-amber-800 dark:text-amber-300">
                      {t("upgradePlan")}
                    </span>
                  </Link>
                </DropdownMenuItem>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
