"use client";

import { ChevronsLeft, ChevronsRight, Lock } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Fragment } from "react";
import { Loader } from "@/components/ui/loader";
import { LoadingAnnouncement } from "@/components/ui/page-loader";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { RELEASE } from "@/constants/app";
import { useTeams } from "@/hooks/use-teams";
import { cn } from "@/lib/utils";
import { Logo } from "../logo";
import {
  getSidebarGroups,
  isSidebarItemActive,
  type SidebarIconComponent,
} from "./sidebar-items";
import { useTeamGate } from "./team-gate-context";

export function ArenaSidebar() {
  const pathname = usePathname();
  const { state, toggleSidebar } = useSidebar();
  const t = useTranslations("arenaNav");
  const { requireTeam, hasTeam, role } = useTeamGate();
  const { activeTeam } = useTeams();

  const collapsed = state === "collapsed";
  const isCaptainWithoutTeam = role === "captain" && !hasTeam;
  // Presentation only: the staff page re-checks access server-side.
  const showStaff = Boolean(
    activeTeam && (activeTeam.isOwner || activeTeam.staffTitle !== null),
  );
  const groups = getSidebarGroups({ showStaff });

  return (
    <Sidebar
      collapsible="icon"
      className="border-arena-border/80 border-r bg-arena-bg-sec"
    >
      {/*
        The logo fills the sidebar's available width (it never sets it), so
        collapsing keeps it as large as the rail allows instead of shrinking
        it to an icon, and it can't push the menu wider.
      */}
      <SidebarHeader className="flex min-w-0 flex-col items-center justify-center border-arena-border/80 border-b px-2 py-3 group-data-[collapsible=icon]:px-1 group-data-[collapsible=icon]:py-2.5 [@media(max-height:450px)]:py-1!">
        <div className="relative flex h-24 w-full min-w-0 items-center justify-center group-data-[collapsible=icon]:h-14 [@media(max-height:450px)]:h-12!">
          <Logo
            variant="white"
            size="small"
            href="/arena"
            priority
            isBeta={RELEASE.IS_BETA && !collapsed}
            className="h-full w-full max-w-44 min-w-0 transition-all duration-300"
          />
        </div>
      </SidebarHeader>

      <SidebarContent className="scroll-py-1 gap-1.5 overscroll-contain group-data-[collapsible=icon]:overflow-x-hidden group-data-[collapsible=icon]:overflow-y-auto! px-2 py-3 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:gap-2 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:py-3">
        {groups.map((group, groupIndex) => (
          <Fragment key={group.id}>
            {groupIndex > 0 && (
              <SidebarSeparator className="mx-2 my-2 bg-arena-border/80 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:my-1 group-data-[collapsible=icon]:w-8" />
            )}
            <SidebarGroup className="py-1 group-data-[collapsible=icon]:p-0">
              <SidebarGroupContent>
                <SidebarMenu className="gap-1 group-data-[collapsible=icon]:gap-2">
                  {group.items.map(item => {
                    const isActive = isSidebarItemActive(item.href, pathname);
                    const isDisabled = Boolean(item.disabled);
                    const isLocked =
                      !isDisabled && isCaptainWithoutTeam && item.requiresTeam;
                    const isInteractive = !isLocked && !isDisabled;
                    const Icon = item.icon;

                    return (
                      <SidebarMenuItem
                        key={item.href}
                        className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center"
                      >
                        <SidebarMenuButton
                          asChild={isInteractive}
                          disabled={isDisabled}
                          aria-disabled={isDisabled || undefined}
                          isActive={isActive && isInteractive}
                          tooltip={
                            isDisabled
                              ? `${t(item.labelKey)} · ${t("soon")}`
                              : isLocked
                                ? t("teamSwitcher.createTeam")
                                : t(item.labelKey)
                          }
                          aria-label={
                            isLocked && collapsed
                              ? t("teamSwitcher.createTeam")
                              : isDisabled
                                ? `${t(item.labelKey)} (${t("soon")})`
                                : undefined
                          }
                          className={cn(
                            "h-11 rounded-[12px] px-3 transition-all duration-200",
                            isDisabled
                              ? "cursor-not-allowed opacity-45 hover:bg-transparent hover:text-arena-text-sec"
                              : isLocked
                                ? "cursor-not-allowed opacity-40 hover:bg-transparent hover:text-arena-text-sec"
                                : isActive
                                  ? "bg-arena-primary/12 text-arena-primary hover:bg-arena-primary/18 hover:text-arena-primary group-data-[collapsible=icon]:bg-arena-primary group-data-[collapsible=icon]:text-arena-on-primary group-data-[collapsible=icon]:shadow-[0_0_20px_color-mix(in_srgb,var(--color-arena-primary)_32%,transparent)] arena-light:shadow-none group-data-[collapsible=icon]:hover:bg-arena-primary/95 group-data-[collapsible=icon]:hover:text-arena-on-primary"
                                  : "text-arena-text-sec hover:bg-arena-surface/80 hover:text-arena-text",
                            "group-data-[collapsible=icon]:size-11! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:p-0!",
                          )}
                          onClick={isLocked ? () => requireTeam() : undefined}
                        >
                          {isDisabled ? (
                            <span className="flex w-full items-center gap-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0">
                              <Icon className="size-[18px] shrink-0 stroke-[1.8px]" />
                              {!collapsed && (
                                <span className="flex flex-1 items-center justify-between gap-2 truncate font-semibold">
                                  <span className="truncate">
                                    {t(item.labelKey)}
                                  </span>
                                  <span className="shrink-0 rounded-full border border-arena-border bg-arena-surface-el px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-arena-text-muted">
                                    {t("soon")}
                                  </span>
                                </span>
                              )}
                            </span>
                          ) : isLocked ? (
                            <span className="flex w-full items-center gap-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0">
                              <Icon className="size-[18px] shrink-0 stroke-[1.8px]" />
                              {!collapsed && (
                                <span className="flex flex-1 items-center justify-between font-semibold">
                                  {t(item.labelKey)}
                                  <Lock className="ml-2 size-3.5 shrink-0 opacity-60" />
                                </span>
                              )}
                            </span>
                          ) : (
                            <Link
                              href={item.href}
                              aria-label={t(item.labelKey)}
                              className="flex w-full items-center gap-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0"
                            >
                              <SidebarNavLinkContent
                                icon={Icon}
                                isActive={isActive}
                                label={t(item.labelKey)}
                                collapsed={collapsed}
                              />
                            </Link>
                          )}
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </Fragment>
        ))}
      </SidebarContent>

      <SidebarFooter className="[@media(max-height:450px)]:py-1! border-arena-border/80 border-t px-2 py-3 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:py-3">
        <SidebarMenu>
          <SidebarMenuItem className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center">
            <SidebarMenuButton
              size="lg"
              tooltip={collapsed ? t("expand") : undefined}
              aria-label={collapsed ? t("expand") : t("collapse")}
              className="h-11 rounded-[12px] px-2.5 text-arena-text-sec hover:bg-arena-surface/60 hover:text-arena-text group-data-[collapsible=icon]:size-11! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:p-0!"
              onClick={toggleSidebar}
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-arena-surface-el text-arena-primary">
                {collapsed ? (
                  <ChevronsRight className="size-4" />
                ) : (
                  <ChevronsLeft className="size-4" />
                )}
              </div>
              {!collapsed && (
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">
                    {t("collapse")}
                  </span>
                </div>
              )}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

function SidebarNavLinkContent({
  icon: Icon,
  isActive,
  label,
  collapsed,
}: {
  icon: SidebarIconComponent;
  isActive: boolean;
  label: string;
  collapsed: boolean;
}) {
  const { pending } = useLinkStatus();

  return (
    <>
      <div className="relative flex items-center justify-center">
        {pending ? (
          <>
            <Loader className="size-[18px] text-arena-primary" />
            <LoadingAnnouncement />
          </>
        ) : (
          <Icon
            className={cn(
              "size-[18px] shrink-0",
              isActive ? "stroke-[2.5px]" : "stroke-[1.8px]",
            )}
          />
        )}
      </div>
      {!collapsed && (
        <span className="flex flex-1 items-center justify-between truncate font-semibold">
          {label}
        </span>
      )}
    </>
  );
}
