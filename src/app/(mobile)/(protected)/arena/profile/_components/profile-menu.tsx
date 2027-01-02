"use client";

import { Bell, Bolt, ChevronRight, Edit3, Lock, LogOut } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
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
import { Loader } from "@/components/ui/loader";
import { signOut } from "@/lib/auth-client";

type ActiveSheet = "notifications" | "security" | "edit-profile";

interface ProfileMenuProps {
  onOpenSheet: (sheet: ActiveSheet) => void;
}

export function ProfileMenu({ onOpenSheet }: ProfileMenuProps) {
  const t = useTranslations("profilePage");
  const v = useTranslations("profileV5");
  const [logoutFailed, setLogoutFailed] = useState(false);
  const items = [
    ["notifications", Bell, v("notices"), v("noticeHint")],
    ["security", Lock, t("menu.security"), v("securityHint")],
    ["edit-profile", Edit3, t("menu.editProfile"), v("editHint")],
  ] as const;
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setLogoutFailed(false);
    setIsLoggingOut(true);
    try {
      const result = await signOut();
      if (result.error) {
        setLogoutFailed(true);
        setIsLoggingOut(false);
        return;
      }
      window.location.href = "/";
    } catch {
      setLogoutFailed(true);
      setIsLoggingOut(false);
    }
  }

  return (
    <>
      {items.map(([id, Icon, label, hint]) => (
        <button
          type="button"
          className="pf-row press"
          key={id}
          onClick={() => onOpenSheet(id)}
        >
          <Icon className="pf-icon" />
          <span>
            <b>{label}</b>
            <small>{hint}</small>
          </span>
          <ChevronRight size={17} />
        </button>
      ))}
      <Link href="/arena/billing" className="pf-row press">
        <Bolt className="pf-icon" />
        <span>
          <b>{v("plans")}</b>
          <small>{v("plansHint")}</small>
        </span>
        <ChevronRight size={17} />
      </Link>
      {logoutFailed && <p role="alert">{v("connection")}</p>}
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <button
            type="button"
            disabled={isLoggingOut}
            aria-busy={isLoggingOut}
            className="pf-row pf-danger press"
          >
            {isLoggingOut ? <Loader /> : <LogOut className="pf-icon" />}
            <span>
              <b>{t("menu.logout")}</b>
            </span>
            <ChevronRight size={17} />
          </button>
        </AlertDialogTrigger>
        <AlertDialogContent
          aria-describedby="pf-account-logout-info"
          className="pf-account-alert border-arena-border bg-arena-surface shadow-2xl"
        >
          <AlertDialogHeader className="items-start sm:items-center sm:text-center">
            <div className="mb-1 hidden sm:flex size-12 items-center justify-center rounded-arena-card bg-arena-danger/10 border border-arena-danger/20">
              <LogOut className="size-5 text-arena-danger" strokeWidth={2.2} />
            </div>
            <AlertDialogTitle className="text-arena-text">
              {t("menu.logoutTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription
              id="pf-account-logout-info"
              className="text-arena-text-sec"
            >
              {t("menu.logoutDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-3 sm:justify-center">
            <AlertDialogCancel className="press min-h-11 mt-0 flex-1 border-arena-border bg-transparent text-arena-text hover:bg-arena-surface-el">
              {t("menu.logoutCancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              className="press min-h-11 flex-1 bg-arena-danger text-arena-on-primary hover:bg-arena-danger/90"
              onClick={handleLogout}
            >
              {t("menu.logoutAction")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
