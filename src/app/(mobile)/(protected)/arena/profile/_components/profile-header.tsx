"use client";

import { Edit3, Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { JbAvatar } from "@/components/arena/avatar";

interface ProfileHeaderProps {
  userId: string;
  name: string;
  email: string;
  image: string | null;
  emailVerified?: boolean;
  onEditProfile: () => void;
  onOpenSecurity: () => void;
}

export function ProfileHeader({
  userId,
  name,
  email,
  image,
  emailVerified = true,
  onEditProfile,
  onOpenSecurity,
}: ProfileHeaderProps) {
  const t = useTranslations("profilePage");

  return (
    <div className="jb-tier-card jb-tier-primary flex flex-col justify-between gap-4 p-4">
      <div className="flex items-center gap-3.5">
        <div className="relative shrink-0">
          <div className="rounded-full border-2 border-arena-primary/60 bg-arena-bg/80 p-1 shadow-[0_0_24px_rgba(124,255,79,0.2)]">
            <JbAvatar
              id={userId}
              name={name}
              image={image}
              size={58}
              badge={emailVerified ? "verified" : null}
              className="overflow-hidden rounded-full"
            />
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-[5px] border border-arena-primary/35 bg-arena-primary/12 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-arena-primary">
              {t("roles.manager")}
            </span>
          </div>
          <h1 className="jb-font-esports mt-1 truncate text-[20px] font-extrabold italic leading-tight text-arena-text">
            {name}
          </h1>
          <p className="mt-0.5 truncate text-[12px] text-arena-text-muted select-all">
            {email}
          </p>
        </div>
      </div>

      {/* Bottom CTA row (Image 1 primary yellow CTA + square icon button) */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onEditProfile}
          className="press jb-font-esports inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-arena-primary px-4 text-xs font-extrabold uppercase tracking-wide text-arena-bg shadow-[0_0_20px_rgba(124,255,79,0.22)] transition-colors hover:bg-arena-primary/90"
        >
          <Edit3 size={14} strokeWidth={2.4} />
          {t("menu.editProfile")}
        </button>

        <button
          type="button"
          onClick={onOpenSecurity}
          aria-label={t("menu.security")}
          title={t("menu.security")}
          className="press flex size-10 shrink-0 items-center justify-center rounded-xl border border-arena-border bg-arena-surface-el/90 text-arena-text-sec transition-colors hover:border-arena-primary/40 hover:text-arena-primary"
        >
          <Lock size={15} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}
