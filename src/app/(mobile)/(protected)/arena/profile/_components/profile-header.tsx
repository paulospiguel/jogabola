"use client";

import { Pencil, ShieldCheck, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { JbAvatar } from "@/components/arena/avatar";
import { Avatar3D } from "@/components/avatar3d/avatar-3d";
import type { AvatarConfig } from "@/components/avatar3d/avatar-config";

interface ProfileHeaderProps {
  userId: string;
  name: string;
  email: string;
  image: string | null;
  avatarConfig: AvatarConfig | null;
  onEditAvatar: () => void;
}

export function ProfileHeader({
  userId,
  name,
  email,
  image,
  avatarConfig,
  onEditAvatar,
}: ProfileHeaderProps) {
  const t = useTranslations("profilePage");
  const tAvatar = useTranslations("avatar3d");
  const [avatarFailed, setAvatarFailed] = useState(false);
  const show3d = avatarConfig !== null && !avatarFailed;

  return (
    <div className="flex flex-col items-center text-center mt-4 mb-2 relative">
      {show3d ? (
        <div className="relative h-[340px] w-full overflow-hidden rounded-3xl border border-arena-border bg-[radial-gradient(120%_90%_at_50%_20%,#14233a_0%,#0B0F14_70%)]">
          <Avatar3D
            config={avatarConfig}
            className="h-full w-full"
            onUnsupported={() => setAvatarFailed(true)}
          />
          <button
            type="button"
            onClick={onEditAvatar}
            className="press absolute right-3 top-3 flex min-h-[40px] items-center gap-1.5 rounded-full border border-arena-border bg-arena-bg/70 px-3.5 text-[13px] font-medium text-arena-text backdrop-blur"
          >
            <Pencil className="h-3.5 w-3.5" strokeWidth={2.5} />
            {tAvatar("edit")}
          </button>
        </div>
      ) : (
        <>
          <div className="relative group">
            <div className="w-[88px] h-[88px] rounded-full border-2 border-arena-border p-1 bg-arena-bg-sec/50">
              <JbAvatar
                id={userId}
                name={name}
                image={image}
                size={76}
                className="rounded-full overflow-hidden"
              />
            </div>
            <div className="absolute -bottom-1 -right-1 bg-arena-bg p-[3px] rounded-full">
              <div className="w-[20px] h-[20px] bg-arena-primary rounded-full flex items-center justify-center shadow-lg">
                <ShieldCheck
                  className="w-3.5 h-3.5 text-[#0B0F14]"
                  strokeWidth={2.5}
                />
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onEditAvatar}
            className="press mt-3 flex min-h-[40px] items-center gap-1.5 rounded-full border border-arena-primary/40 bg-arena-primary/10 px-4 text-[13px] font-semibold text-arena-primary"
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} />
            {tAvatar("create")}
          </button>
        </>
      )}

      <h1 className="text-xl font-extrabold font-sora mt-3 text-arena-text flex items-center gap-1.5 justify-center">
        {name}
      </h1>

      <div className="flex items-center gap-2 mt-1">
        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-arena-primary/10 border border-arena-primary/30 text-arena-primary">
          {t("roles.manager")}
        </span>
        <span className="text-xs text-arena-text-muted select-all">
          {email}
        </span>
      </div>
    </div>
  );
}
