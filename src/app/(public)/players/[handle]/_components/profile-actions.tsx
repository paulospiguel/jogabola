"use client";

import {
  AtSign,
  Check,
  Globe,
  Instagram,
  Music2,
  Pencil,
  Share2,
  UserPlus,
  Youtube,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { setPlayerFollow } from "@/actions/player-profile.actions";
import { Loader } from "@/components/ui/loader";
import type { PlayerSocialLinks } from "@/lib/profile-details";
import { cn } from "@/lib/utils";

interface ProfileActionsProps {
  handle: string;
  name: string;
  instagramHandle: string | null;
  socialLinks?: PlayerSocialLinks | null;
  isOwner: boolean;
  isPublished: boolean;
  isSignedIn: boolean;
  initialFollowing: boolean;
  followers: number;
  following: number;
}

const secondary =
  "press flex h-11 items-center justify-center gap-2 rounded-xl border border-arena-border bg-arena-surface px-4 text-[13px] font-bold text-arena-text hover:border-arena-primary/50";

export function ProfileActions({
  handle,
  name,
  instagramHandle,
  socialLinks,
  isOwner,
  isPublished,
  isSignedIn,
  initialFollowing,
  followers,
  following,
}: ProfileActionsProps) {
  const t = useTranslations("playerProfile");
  const router = useRouter();
  const [isFollowing, setIsFollowing] = useState(initialFollowing);
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Optimistic delta relative to the server-rendered count.
  const followerCount =
    followers + Number(isFollowing) - Number(initialFollowing);

  const toggleFollow = () => {
    if (!isSignedIn) {
      router.push(`/auth?next=${encodeURIComponent(`/players/${handle}`)}`);
      return;
    }
    const next = !isFollowing;
    setIsFollowing(next);
    setFailed(false);
    startTransition(async () => {
      const result = await setPlayerFollow({ handle, follow: next });
      if (!result.success) {
        setIsFollowing(!next);
        setFailed(true);
      }
    });
  };

  const share = async () => {
    const url = `${window.location.origin}/players/${handle}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: name, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // The user dismissed the share sheet or denied clipboard access.
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-arena-border bg-arena-surface p-4 shadow-xs">
      <div className="grid grid-cols-2 divide-x divide-arena-border/70">
        <p className="flex flex-col items-center py-1">
          <span className="jb-stat-value text-[24px] leading-tight text-arena-text">
            {followerCount}
          </span>
          <span className="jb-kicker mt-0.5">
            {t("followers", { count: followerCount })}
          </span>
        </p>
        <p className="flex flex-col items-center py-1">
          <span className="jb-stat-value text-[24px] leading-tight text-arena-text">
            {following}
          </span>
          <span className="jb-kicker mt-0.5">{t("following")}</span>
        </p>
      </div>

      <div className="flex gap-2">
        {isOwner ? (
          <Link
            href="/arena/profile/public"
            className="press flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-arena-primary px-4 text-[13px] font-black text-arena-on-primary"
          >
            <Pencil aria-hidden="true" className="size-4" />
            {t("actions.edit")}
          </Link>
        ) : (
          <button
            type="button"
            onClick={toggleFollow}
            disabled={isPending}
            aria-pressed={isFollowing}
            aria-busy={isPending}
            className={cn(
              "press flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border px-4 text-[13px] font-black disabled:opacity-60",
              isFollowing
                ? "border-arena-primary/40 bg-arena-primary/15 text-arena-primary"
                : "border-arena-primary bg-arena-primary text-arena-on-primary",
            )}
          >
            {isPending ? (
              <Loader />
            ) : isFollowing ? (
              <Check aria-hidden="true" className="size-4" />
            ) : (
              <UserPlus aria-hidden="true" className="size-4" />
            )}
            {isFollowing ? t("actions.unfollow") : t("actions.follow")}
          </button>
        )}

        {isPublished && (
          <button type="button" onClick={share} className={secondary}>
            <Share2 aria-hidden="true" className="size-4" />
            <span className="sr-only sm:not-sr-only">{t("actions.share")}</span>
          </button>
        )}
      </div>

      {(instagramHandle ||
        socialLinks?.tiktok ||
        socialLinks?.youtube ||
        socialLinks?.x ||
        socialLinks?.website) && (
        <div className="flex flex-wrap justify-center gap-2">
          {instagramHandle ? (
            <a
              href={`https://instagram.com/${instagramHandle}`}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="press inline-flex h-10 items-center gap-1.5 rounded-xl border border-arena-border bg-arena-surface px-3 text-xs font-bold text-arena-text transition-colors hover:border-arena-primary/50"
            >
              <Instagram aria-hidden="true" className="size-3.5" />
              {t("actions.instagram")}
            </a>
          ) : null}
          {socialLinks?.tiktok ? (
            <a
              href={`https://tiktok.com/@${socialLinks.tiktok}`}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="press inline-flex h-10 items-center gap-1.5 rounded-xl border border-arena-border bg-arena-surface px-3 text-xs font-bold text-arena-text transition-colors hover:border-arena-primary/50"
            >
              <Music2 aria-hidden="true" className="size-3.5" />
              {t("settings.tiktok")}
            </a>
          ) : null}
          {socialLinks?.youtube ? (
            <a
              href={`https://youtube.com/@${socialLinks.youtube}`}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="press inline-flex h-10 items-center gap-1.5 rounded-xl border border-arena-border bg-arena-surface px-3 text-xs font-bold text-arena-text transition-colors hover:border-arena-primary/50"
            >
              <Youtube aria-hidden="true" className="size-3.5" />
              {t("settings.youtube")}
            </a>
          ) : null}
          {socialLinks?.x ? (
            <a
              href={`https://x.com/${socialLinks.x}`}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="press inline-flex h-10 items-center gap-1.5 rounded-xl border border-arena-border bg-arena-surface px-3 text-xs font-bold text-arena-text transition-colors hover:border-arena-primary/50"
            >
              <AtSign aria-hidden="true" className="size-3.5" />
              {t("settings.x")}
            </a>
          ) : null}
          {socialLinks?.website ? (
            <a
              href={socialLinks.website}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="press inline-flex h-10 items-center gap-1.5 rounded-xl border border-arena-border bg-arena-surface px-3 text-xs font-bold text-arena-text transition-colors hover:border-arena-primary/50"
            >
              <Globe aria-hidden="true" className="size-3.5" />
              {t("settings.website")}
            </a>
          ) : null}
        </div>
      )}

      <p aria-live="polite" className="text-center text-[12px] empty:hidden">
        {copied ? (
          <span className="text-arena-primary">{t("actions.copied")}</span>
        ) : failed ? (
          <span className="text-arena-danger">{t("actions.followError")}</span>
        ) : null}
      </p>
    </div>
  );
}
