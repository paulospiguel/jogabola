"use client";

import { Pencil, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { JbAvatar } from "@/components/arena/avatar";
import { VerifiedBadge } from "@/components/arena/verified-badge";
import { Avatar3D } from "@/components/avatar3d/avatar-3d";
import { type AvatarConfig, KITS } from "@/components/avatar3d/avatar-config";
import type { KitAppearance } from "@/components/avatar3d/build-humanoid";

interface ProfileAvatarPanelProps {
  userId: string;
  name: string;
  image: string | null;
  verified: boolean;
  shirtNumber?: number | null;
  avatarConfig: AvatarConfig | null;
  onEditAvatar: () => void;
}

/**
 * Avatar column of the profile. On phones it stacks above the identity block;
 * from `md` up it sits beside it (see ProfileContainer).
 */
export function ProfileAvatarPanel({
  userId,
  name,
  image,
  verified,
  shirtNumber = null,
  avatarConfig,
  onEditAvatar,
}: ProfileAvatarPanelProps) {
  const tAvatar = useTranslations("avatar3d");
  const [avatarFailed, setAvatarFailed] = useState(false);
  const show3d = avatarConfig !== null && !avatarFailed;
  const kitOverride: KitAppearance | undefined = avatarConfig
    ? (() => {
        const base = KITS.find(k => k.id === avatarConfig.kit) ?? KITS[0];
        return {
          shirt: base.shirt,
          shorts: base.shorts,
          socks: base.socks,
          name,
          number: shirtNumber,
        };
      })()
    : undefined;

  return (
    <div className="relative h-[340px] w-full overflow-hidden rounded-3xl border border-arena-border bg-[radial-gradient(120%_90%_at_50%_20%,#14233a_0%,#0B0F14_70%)] arena-light:bg-none arena-light:bg-arena-surface md:h-[480px]">
      {show3d ? (
        <Avatar3D
          config={avatarConfig}
          kitOverride={kitOverride}
          className="h-full w-full"
          onUnsupported={() => setAvatarFailed(true)}
        />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
          <div className="size-[96px] rounded-full border-2 border-arena-border bg-arena-bg-sec/50 p-1">
            <JbAvatar
              id={userId}
              name={name}
              image={image}
              size={84}
              verified={verified}
              className="overflow-hidden rounded-full"
            />
          </div>
          <p className="max-w-[240px] text-[13px] text-arena-text-sec">
            {tAvatar("emptyHint")}
          </p>
        </div>
      )}
      <button
        type="button"
        onClick={onEditAvatar}
        className={
          show3d
            ? "press absolute right-3 top-3 flex min-h-[40px] items-center gap-1.5 rounded-full border border-arena-border bg-arena-bg/70 px-3.5 text-[13px] font-medium text-arena-text backdrop-blur"
            : "press absolute bottom-4 left-1/2 flex min-h-[40px] -translate-x-1/2 items-center gap-1.5 rounded-full border border-arena-primary/40 bg-arena-primary/10 px-4 text-[13px] font-semibold text-arena-primary"
        }
      >
        {show3d ? (
          <Pencil className="h-3.5 w-3.5" strokeWidth={2.5} />
        ) : (
          <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} />
        )}
        {show3d ? tAvatar("edit") : tAvatar("create")}
      </button>
    </div>
  );
}

interface ProfileIdentityProps {
  name: string;
  email: string;
  verified: boolean;
}

export function ProfileIdentity({
  name,
  email,
  verified,
}: ProfileIdentityProps) {
  const t = useTranslations("profilePage");

  return (
    <div className="flex flex-col items-center text-center md:items-start md:text-left">
      <h1 className="flex items-center justify-center gap-1.5 font-sora text-xl font-extrabold text-arena-text md:justify-start md:text-2xl">
        {name}
        <VerifiedBadge verified={verified} size="md" />
      </h1>
      <div className="mt-1 flex flex-wrap items-center justify-center gap-2 md:justify-start">
        <span className="rounded border border-arena-primary/30 bg-arena-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-arena-primary">
          {t("roles.manager")}
        </span>
        <span className="select-all text-xs text-arena-text-muted">
          {email}
        </span>
      </div>
    </div>
  );
}
