"use client";

import { ArenaAppearance } from "@/components/arena/arena-appearance";
import { UserMenu } from "@/components/arena/user-menu";
import { Logo } from "@/components/logo";
import { useArenaTheme } from "@/providers/arena-theme";

export function AthleteHeader() {
  const { effectiveTheme } = useArenaTheme();

  return (
    <header className="sticky top-0 z-30 border-b border-arena-border/80 bg-arena-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between px-4">
        <Logo
          href="/"
          size="mini"
          variant={effectiveTheme === "light" ? "default" : "white"}
          className="opacity-90"
        />

        <div className="flex items-center gap-2">
          <ArenaAppearance variant="icon" />
          <UserMenu onlyAvatar />
        </div>
      </div>
    </header>
  );
}
