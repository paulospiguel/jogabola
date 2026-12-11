"use client";

import { LogOut, Settings, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut, useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { JbAvatar } from "./avatar";

interface UserMenuProps {
  collapsed?: boolean;
  onlyAvatar?: boolean;
  className?: string;
}

export function UserMenu({
  collapsed = false,
  onlyAvatar = false,
  className,
}: UserMenuProps) {
  const { data: session } = useSession();
  const router = useRouter();
  const t = useTranslations("arenaNav");

  const name = session?.user?.name ?? "?";
  const email = session?.user?.email ?? "";
  const id = session?.user?.id ?? "1";
  const image = session?.user?.image ?? null;

  const isAuthenticated = !!session?.user;

  async function handleSignOut() {
    await signOut();
    router.push("/");
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {onlyAvatar ? (
          <button
            className={cn(
              "outline-none transition-transform hover:scale-105 active:scale-95",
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
              "flex h-auto items-center rounded-[12px] text-sm hover:bg-arena-surface/60 focus-visible:ring-0",
              collapsed
                ? "size-10 justify-center gap-0 p-0"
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
                <span className="truncate text-xs text-arena-text-muted">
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
          <p className="truncate text-sm font-semibold">{name}</p>
          <p className="truncate text-xs text-arena-text-muted">{email}</p>
        </div>

        <DropdownMenuSeparator className="bg-arena-border" />

        <DropdownMenuItem asChild>
          <Link
            href="/arena/profile"
            className="flex items-center gap-2 cursor-pointer text-arena-text-sec hover:text-arena-text"
          >
            <UserRound size={15} />
            {t("profile")}
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <Link
            href="/arena/settings"
            className="flex items-center gap-2 cursor-pointer text-arena-text-sec hover:text-arena-text"
          >
            <Settings size={15} />
            {t("settings")}
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator className="bg-arena-border" />

        <DropdownMenuItem
          onClick={handleSignOut}
          className="flex items-center gap-2 cursor-pointer text-red-400 hover:text-red-300 focus:text-red-300"
        >
          <LogOut size={15} />
          {t("signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
