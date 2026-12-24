"use client";

import {
  LayoutDashboard,
  LogOut,
  Route,
  Settings,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Loader } from "@/components/ui/loader";
import { signOut, useSession } from "@/lib/auth-client";
import { FEATURES } from "@/lib/features";
import { cn } from "@/lib/utils";
import { JbAvatar } from "./avatar";
import { ClubCrestIcon } from "./club-crest-icon";

export interface UserMenuProps {
  collapsed?: boolean;
  onlyAvatar?: boolean;
  showDashboardLink?: boolean;
  className?: string;
  user?: {
    id: string | number;
    name: string;
    email: string;
    image?: string | null;
  };
}

export function UserMenu({
  collapsed = false,
  onlyAvatar = false,
  showDashboardLink = false,
  className,
  user: userProp,
}: UserMenuProps) {
  const { data: session } = useSession();
  const router = useRouter();
  const t = useTranslations("arenaNav");
  const journey = useTranslations("personalJourney");
  const [isSigningOut, setIsSigningOut] = useState(false);

  const resolvedUser = userProp ?? session?.user;
  const name = resolvedUser?.name ?? "?";
  const email = resolvedUser?.email ?? "";
  const id = resolvedUser?.id ?? "1";
  const image = resolvedUser?.image ?? null;

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      await signOut();
      router.push("/");
      router.refresh();
    } catch {
      setIsSigningOut(false);
    }
  }

  if (!resolvedUser) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {onlyAvatar ? (
          <button
            type="button"
            aria-label={
              name && name !== "?" ? `${t("profile")} (${name})` : t("profile")
            }
            className={cn(
              "press inline-flex h-11 min-h-11 min-w-11 items-center justify-center rounded-full outline-none transition-transform hover:scale-105 active:scale-95 focus-visible:ring-2 focus-visible:ring-arena-primary",
              className,
            )}
          >
            <JbAvatar id={id} name={name} image={image} size={40} />
          </button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            aria-label={collapsed ? name : undefined}
            className={cn(
              "press flex h-auto items-center rounded-arena-control text-arena-body hover:bg-arena-surface/60 focus-visible:ring-0",
              collapsed
                ? "size-11 justify-center gap-0 p-0"
                : "w-full justify-start gap-3 px-2.5 py-2",
            )}
          >
            <JbAvatar
              id={id}
              name={name}
              image={image}
              size={32}
              className="shrink-0"
            />
            {!collapsed && (
              <div className="grid flex-1 overflow-hidden text-left leading-tight">
                <span className="truncate font-semibold text-arena-text">
                  {name}
                </span>
                <span className="truncate text-arena-meta text-arena-text-muted">
                  {email}
                </span>
              </div>
            )}
          </Button>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        side={onlyAvatar ? "bottom" : "right"}
        align={onlyAvatar ? "end" : "start"}
        sideOffset={8}
        className="w-52 bg-arena-bg-sec border-arena-border text-arena-text"
      >
        <div className="px-3 py-2">
          <p className="truncate text-arena-body font-semibold">{name}</p>
          <p className="truncate text-arena-meta text-arena-text-muted">
            {email}
          </p>
        </div>

        <DropdownMenuSeparator className="bg-arena-border" />

        {showDashboardLink && (
          <DropdownMenuItem asChild>
            <Link
              href="/arena"
              className="press flex min-h-11 items-center gap-2 cursor-pointer text-arena-text-sec hover:text-arena-text"
            >
              <LayoutDashboard size={15} />
              {t("dashboard")}
            </Link>
          </DropdownMenuItem>
        )}

        <DropdownMenuItem asChild>
          <Link
            href="/arena/profile"
            className="press flex min-h-11 items-center gap-2 cursor-pointer text-arena-text-sec hover:text-arena-text"
          >
            <UserRound size={15} />
            {t("profile")}
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <Link
            href="/arena/journey"
            prefetch={false}
            className="press flex min-h-11 items-center gap-2 cursor-pointer text-arena-text-sec hover:text-arena-text"
          >
            <Route size={15} aria-hidden />
            {journey("title")}
          </Link>
        </DropdownMenuItem>
        {FEATURES.clubCalendar && (
          <DropdownMenuItem asChild>
            <Link
              href="/arena/club?choose=1"
              className="press flex min-h-11 items-center gap-2 cursor-pointer text-arena-text-sec hover:text-arena-text"
            >
              <ClubCrestIcon className="size-4" />
              {t("club")}
            </Link>
          </DropdownMenuItem>
        )}

        <DropdownMenuItem asChild>
          <Link
            href="/arena/settings"
            className="press flex min-h-11 items-center gap-2 cursor-pointer text-arena-text-sec hover:text-arena-text"
          >
            <Settings size={15} />
            {t("settings")}
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator className="bg-arena-border" />

        <DropdownMenuItem
          aria-busy={isSigningOut}
          onSelect={event => {
            // Keep the menu open so the pending state stays visible.
            event.preventDefault();
            if (!isSigningOut) void handleSignOut();
          }}
          className="press flex min-h-11 items-center gap-2 cursor-pointer text-arena-danger hover:text-arena-danger focus:text-arena-danger"
        >
          {isSigningOut ? <Loader /> : <LogOut size={15} />}
          {t("signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
