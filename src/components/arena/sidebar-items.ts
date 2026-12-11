import {
  Calendar,
  Flag,
  type LucideIcon,
  ScanLine,
  Settings2,
  Shield,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { FEATURES } from "@/lib/features";

export interface SidebarNavItem {
  href: string;
  icon: LucideIcon;
  labelKey: string;
  requiresTeam: boolean;
}

export interface SidebarNavGroup {
  id: "operations" | "management" | "tools";
  labelKey: string;
  items: SidebarNavItem[];
}

export const SIDEBAR_OPERATIONS_ITEMS: SidebarNavItem[] = [
  { href: "/arena", icon: Shield, labelKey: "dashboard", requiresTeam: false },
  {
    href: "/arena/events",
    icon: Calendar,
    labelKey: "events",
    requiresTeam: true,
  },
  {
    href: "/arena/squads",
    icon: Users,
    labelKey: "squads",
    requiresTeam: true,
  },
  {
    href: "/arena/payments",
    icon: Wallet,
    labelKey: "payments",
    requiresTeam: true,
  },
];

export const SIDEBAR_TEAM_ITEM: SidebarNavItem = {
  href: "/arena/team",
  icon: Settings2,
  labelKey: "team",
  requiresTeam: true,
};

export const SIDEBAR_CLUB_ITEM: SidebarNavItem = {
  href: "/arena/club",
  icon: Flag,
  labelKey: "club",
  requiresTeam: true,
};

export const SIDEBAR_STAFF_ITEM: SidebarNavItem = {
  href: "/arena/staff",
  icon: ShieldCheck,
  labelKey: "staff",
  requiresTeam: true,
};

export const SIDEBAR_TOOLS_ITEMS: SidebarNavItem[] = [
  {
    href: "/arena/simulator",
    icon: ScanLine,
    labelKey: "simulator",
    requiresTeam: false,
  },
];

/**
 * Builds the sidebar navigation groups for the current team context.
 * Notifications and Cronómetro live in the sticky top bar (and contextual
 * event actions) rather than duplicating slots in the left rail.
 */
export function getSidebarGroups({
  showStaff,
  clubCalendarEnabled = FEATURES.clubCalendar,
}: {
  showStaff: boolean;
  clubCalendarEnabled?: boolean;
}): SidebarNavGroup[] {
  const managementItems: SidebarNavItem[] = [
    SIDEBAR_TEAM_ITEM,
    ...(clubCalendarEnabled ? [SIDEBAR_CLUB_ITEM] : []),
    ...(showStaff ? [SIDEBAR_STAFF_ITEM] : []),
  ];

  return [
    {
      id: "operations",
      labelKey: "groups.operations",
      items: SIDEBAR_OPERATIONS_ITEMS,
    },
    ...(managementItems.length > 0
      ? [
          {
            id: "management" as const,
            labelKey: "groups.management",
            items: managementItems,
          },
        ]
      : []),
    {
      id: "tools",
      labelKey: "groups.tools",
      items: SIDEBAR_TOOLS_ITEMS,
    },
  ];
}

export function isSidebarItemActive(href: string, pathname: string): boolean {
  return pathname === href || (href !== "/arena" && pathname.startsWith(href));
}
