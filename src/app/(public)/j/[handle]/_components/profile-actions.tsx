"use client";

import { Check, Instagram, Pencil, Share2, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { setPlayerFollow } from "@/actions/player-profile.actions";
import { cn } from "@/lib/utils";

interface ProfileActionsProps {
  handle: string;
  name: string;
  instagramHandle: string | null;
  isOwner: boolean;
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
  isOwner,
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
      router.push(`/auth?next=${encodeURIComponent(`/j/${handle}`)}`);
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
    const url = `${window.location.origin}/j/${handle}`;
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
    <div className="flex flex-col gap-3">
      <div className="flex justify-center gap-8">
        <p className="flex flex-col items-center">
          <span className="jb-stat-value text-[24px] text-arena-text">
            {followerCount}
          </span>
          <span className="jb-kicker">
            {t("followers", { count: followerCount })}
          </span>
        </p>
        <p className="flex flex-col items-center">
          <span className="jb-stat-value text-[24px] text-arena-text">
            {following}
          </span>
          <span className="jb-kicker">{t("following")}</span>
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
            className={cn(
              "press flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border px-4 text-[13px] font-black disabled:opacity-60",
              isFollowing
                ? "border-arena-primary/40 bg-arena-primary/15 text-arena-primary"
                : "border-arena-primary bg-arena-primary text-arena-on-primary",
            )}
          >
            {isFollowing ? (
              <Check aria-hidden="true" className="size-4" />
            ) : (
              <UserPlus aria-hidden="true" className="size-4" />
            )}
            {isFollowing ? t("actions.unfollow") : t("actions.follow")}
          </button>
        )}

        {instagramHandle ? (
          <a
            href={`https://instagram.com/${instagramHandle}`}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className={secondary}
          >
            <Instagram aria-hidden="true" className="size-4" />
            <span className="sr-only sm:not-sr-only">
              {t("actions.instagram")}
            </span>
          </a>
        ) : null}

        <button type="button" onClick={share} className={secondary}>
          <Share2 aria-hidden="true" className="size-4" />
          <span className="sr-only sm:not-sr-only">{t("actions.share")}</span>
        </button>
      </div>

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
