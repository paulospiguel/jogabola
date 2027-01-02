"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { acceptTeamInvitation } from "@/actions/team-membership.actions";
import { SCREEN_HEADER_PRIMARY_ACTION } from "@/components/arena/screen-header";

export function AcceptInvitationButton({ token }: { token: string }) {
  const t = useTranslations("teamInvitation");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function accept() {
    if (pending) return;
    setError("");
    startTransition(async () => {
      try {
        const result = await acceptTeamInvitation({ token });
        if (result.success) {
          router.replace(`/arena/team?teamId=${result.data.teamId}`);
          router.refresh();
        } else {
          setError(
            t(
              result.error.code === "PLAYER_LIMIT_REACHED"
                ? "rosterFull"
                : "unavailable",
            ),
          );
        }
      } catch {
        setError(t("acceptError"));
      }
    });
  }

  return (
    <>
      {error && (
        <p role="alert" className="text-arena-body text-arena-danger">
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={pending}
        aria-busy={pending}
        className={SCREEN_HEADER_PRIMARY_ACTION}
        onClick={accept}
      >
        {t(pending ? "accepting" : "accept")}
      </button>
    </>
  );
}
