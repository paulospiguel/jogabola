"use client";

import { Bell, Bolt, ChevronRight, Edit3, Lock, LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { signOut } from "@/lib/auth-client";

type ActiveSheet = "notifications" | "security" | "edit-profile";

interface ProfileMenuProps {
  onOpenSheet: (sheet: ActiveSheet) => void;
}

async function handleLogout() {
  await signOut();
  window.location.href = "/";
}

export function ProfileMenu({ onOpenSheet }: ProfileMenuProps) {
  const t = useTranslations("profilePage");

  const cards = [
    {
      key: "notifications",
      title: t("menu.notifications"),
      sub: t("menu.notificationsSub"),
      icon: Bell,
      tier: "jb-tier-primary",
      iconCls: "border-arena-primary/35 bg-arena-primary/12 text-arena-primary",
      onClick: () => onOpenSheet("notifications"),
    },
    {
      key: "security",
      title: t("menu.security"),
      sub: t("menu.securitySub"),
      icon: Lock,
      tier: "jb-tier-info",
      iconCls: "border-arena-info/35 bg-arena-info/12 text-arena-info",
      onClick: () => onOpenSheet("security"),
    },
    {
      key: "edit-profile",
      title: t("menu.editProfile"),
      sub: t("menu.editProfileSub"),
      icon: Edit3,
      tier: "jb-tier-highlight",
      iconCls:
        "border-arena-highlight/35 bg-arena-highlight/12 text-arena-highlight",
      onClick: () => onOpenSheet("edit-profile"),
    },
  ] as const;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(card => {
          const Icon = card.icon;
          return (
            <button
              key={card.key}
              type="button"
              onClick={card.onClick}
              className={`press jb-tier-card ${card.tier} flex flex-col justify-between gap-4 p-4 text-left`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`flex size-10 items-center justify-center rounded-xl border ${card.iconCls}`}
                >
                  <Icon className="size-4.5" strokeWidth={2} />
                </span>
                <ChevronRight size={16} className="text-arena-text-muted" />
              </div>
              <div>
                <span className="jb-font-esports block text-[15px] font-bold text-arena-text">
                  {card.title}
                </span>
                <span className="mt-1 block text-xs text-arena-text-muted">
                  {card.sub}
                </span>
              </div>
            </button>
          );
        })}

        <div className="jb-tier-card jb-tier-info flex flex-col justify-between gap-4 p-4 text-left">
          <div className="flex items-center justify-between">
            <span className="flex size-10 items-center justify-center rounded-xl border border-arena-info/35 bg-arena-info/12 text-arena-info">
              <Bolt className="size-4.5" strokeWidth={2} />
            </span>
            <span className="rounded border border-arena-info/35 bg-arena-info/15 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-arena-info">
              PRO
            </span>
          </div>
          <div>
            <span className="jb-font-esports block text-[15px] font-bold text-arena-text">
              {t("menu.proPlan")}
            </span>
            <span className="mt-1 block text-xs text-arena-text-muted">
              {t("menu.proPlanSub")}
            </span>
          </div>
        </div>
      </div>

      <div className="flex justify-end border-t border-dashed border-arena-border/70 pt-4">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button
              type="button"
              className="press jb-font-esports inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-arena-danger/30 bg-arena-danger/10 px-5 text-xs font-extrabold uppercase tracking-wide text-arena-danger transition-all hover:bg-arena-danger/15 sm:w-auto"
            >
              <LogOut className="size-4" strokeWidth={2.2} />
              {t("menu.logout")}
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent className="border-arena-border bg-arena-surface shadow-2xl">
            <AlertDialogHeader className="items-center text-center sm:text-center">
              <div className="mb-1 flex size-12 items-center justify-center rounded-2xl border border-arena-danger/20 bg-arena-danger/10">
                <LogOut
                  className="size-5 text-arena-danger"
                  strokeWidth={2.2}
                />
              </div>
              <AlertDialogTitle className="text-arena-text">
                {t("menu.logoutTitle")}
              </AlertDialogTitle>
              <AlertDialogDescription className="text-arena-text-sec">
                {t("menu.logoutDescription")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-row gap-3 sm:justify-center">
              <AlertDialogCancel className="mt-0 flex-1 border-arena-border bg-transparent text-arena-text hover:bg-arena-surface-el">
                {t("menu.logoutCancel")}
              </AlertDialogCancel>
              <AlertDialogAction
                className="flex-1 bg-arena-danger text-white hover:bg-arena-danger/90"
                onClick={handleLogout}
              >
                {t("menu.logoutAction")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
