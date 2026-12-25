import {
  type LucideIcon,
  ScanLine,
  Settings,
  Shield,
  ShieldCheck,
  Timer,
  Users,
  Wallet,
} from "lucide-react";
import type { ComponentType } from "react";
import { FEATURES } from "@/lib/features";
import { ClubCrestIcon } from "./club-crest-icon";

export type SidebarIconComponent =
  | LucideIcon
  | ComponentType<{ className?: string; strokeWidth?: number | string }>;

export interface SidebarNavItem {
  href: string;
  icon: SidebarIconComponent;
  labelKey: string;
  requiresTeam: boolean;
  disabled?: boolean;
}

export interface SidebarNavGroup {
  id: "primary" | "secondary";
  items: SidebarNavItem[];
}

export const SIDEBAR_CLUB_ITEM: SidebarNavItem = {
  href: "/arena/club",
  icon: ClubCrestIcon,
  labelKey: "club",
  requiresTeam: false,
};

export const SIDEBAR_TEAM_HOME_ITEM: SidebarNavItem = {
  href: "/arena",
  icon: Shield,
  labelKey: "dashboard",
  requiresTeam: false,
};

export const SIDEBAR_SQUADS_ITEM: SidebarNavItem = {
  href: "/arena/squads",
  icon: Users,
  labelKey: "squads",
  requiresTeam: true,
};

export const SIDEBAR_STAFF_ITEM: SidebarNavItem = {
  href: "/arena/staff",
  icon: ShieldCheck,
  labelKey: "staff",
  requiresTeam: true,
};

export const SIDEBAR_PAYMENTS_ITEM: SidebarNavItem = {
  href: "/arena/payments",
  icon: Wallet,
  labelKey: "payments",
  requiresTeam: true,
};

export const SIDEBAR_SECONDARY_ITEMS: SidebarNavItem[] = [
  {
    href: "/arena/settings",
    icon: Settings,
    labelKey: "settings",
    requiresTeam: false,
  },
  {
    href: "/arena/simulator",
    icon: ScanLine,
    labelKey: "simulator",
    requiresTeam: false,
    disabled: true,
  },
  {
    href: "/timer",
    icon: Timer,
    labelKey: "timer",
    requiresTeam: false,
    disabled: true,
  },
];

/**
 * Builds the sidebar navigation groups for the current team context:
 * Clube, Equipa, Plantel, Staff, Cobranças | Definições, Simulador (off), Cronómetro (off).
 */
export function getSidebarGroups({
  showStaff,
  clubCalendarEnabled = FEATURES.clubCalendar,
}: {
  showStaff: boolean;
  clubCalendarEnabled?: boolean;
}): SidebarNavGroup[] {
  const primaryItems: SidebarNavItem[] = [
    ...(clubCalendarEnabled ? [SIDEBAR_CLUB_ITEM] : []),
    SIDEBAR_TEAM_HOME_ITEM,
    SIDEBAR_SQUADS_ITEM,
    ...(showStaff ? [SIDEBAR_STAFF_ITEM] : []),
    SIDEBAR_PAYMENTS_ITEM,
  ];

  return [
    {
      id: "primary",
      items: primaryItems,
    },
    {
      id: "secondary",
      items: SIDEBAR_SECONDARY_ITEMS,
    },
  ];
}

export function isSidebarItemActive(href: string, pathname: string): boolean {
  return pathname === href || (href !== "/arena" && pathname.startsWith(href));
}
