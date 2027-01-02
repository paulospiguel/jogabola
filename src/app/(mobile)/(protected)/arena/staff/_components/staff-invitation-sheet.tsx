"use client";

import { useQueryClient } from "@tanstack/react-query";
import { MailPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { inviteTeamStaff } from "@/actions/team-membership.actions";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { ArenaSelect } from "@/components/arena/form-field";
import { openInvitationsKey } from "@/components/arena/pending-invitations";
import { SCREEN_HEADER_PRIMARY_ACTION } from "@/components/arena/screen-header";
import { TeamInvitationReceipt } from "@/components/arena/team-invitation-receipt";
import { STAFF_TITLES } from "@/lib/staff-permissions";

interface StaffInvitationSheetProps {
  teamId: number;
  onClose: () => void;
}

const fieldClass =
  "min-h-11 w-full rounded-arena-control border border-arena-border bg-arena-surface px-3 text-arena-section text-arena-text";

export function StaffInvitationSheet({
  teamId,
  onClose,
}: StaffInvitationSheetProps) {
  const t = useTranslations("teamInvitation");
  const fields = useTranslations("arenaAddPlayer.labels");
  const staff = useTranslations("teamStaff");
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const [created, setCreated] = useState<{
    name: string;
    path: string;
    emailSent: boolean;
  } | null>(null);
  const [error, setError] = useState("");

  async function submit(form: FormData) {
    setPending(true);
    setError("");
    try {
      const result = await inviteTeamStaff({
        teamId,
        name: form.get("name"),
        email: form.get("email"),
        title: form.get("title"),
        joinRoster: form.get("roster") === "yes",
      });
      if (result.success) {
        setCreated(result.data);
        void queryClient.invalidateQueries({
          queryKey: openInvitationsKey(teamId, "staff"),
        });
      }
      if (!result.success) {
        const code = result.error.code;
        if (code === "INVITATION_DAILY_LIMIT") setError(t("dailyLimit"));
        else if (code === "STAFF_ALREADY_IN_TEAM") setError(t("alreadyStaff"));
        else if (code === "PLAYER_ALREADY_INVITED_TO_TEAM")
          setError(t("alreadyInvited"));
        else if (code === "PLAYER_LIMIT_REACHED") setError(t("rosterFull"));
        else setError(t("sendError"));
      }
    } catch {
      setError(t("sendError"));
    } finally {
      setPending(false);
    }
  }

  return (
    <BottomSheet title={t("staffTitle")} onClose={() => !pending && onClose()}>
      {created ? (
        <TeamInvitationReceipt invitation={created} onClose={onClose} />
      ) : (
        <form className="flex flex-col gap-4" action={submit}>
          <label className="grid gap-1 text-arena-body font-semibold">
            {fields("fullName")}
            <input
              name="name"
              className={fieldClass}
              minLength={2}
              maxLength={100}
              required
            />
          </label>
          <label className="grid gap-1 text-arena-body font-semibold">
            {fields("email")}
            <input
              name="email"
              type="email"
              className={fieldClass}
              maxLength={254}
              required
            />
          </label>
          <label className="grid gap-1 text-arena-body font-semibold">
            {t("roleLabel")}
            <ArenaSelect
              name="title"
              defaultValue="coach"
              options={STAFF_TITLES.map(title => ({
                value: title,
                label: staff(`titles.${title}`),
              }))}
            />
          </label>
          <fieldset className="space-y-1">
            <legend className="text-arena-body font-bold">
              {t("alsoInRoster")}
            </legend>
            <label className="press flex min-h-11 items-center gap-2 text-arena-body">
              <input type="radio" name="roster" value="no" defaultChecked />
              {t("staffOnly")}
            </label>
            <label className="press flex min-h-11 items-center gap-2 text-arena-body">
              <input type="radio" name="roster" value="yes" />
              {t("plays")}
            </label>
          </fieldset>
          {error && (
            <p role="alert" className="text-arena-body text-arena-danger">
              {error}
            </p>
          )}
          <button
            type="submit"
            className={SCREEN_HEADER_PRIMARY_ACTION}
            disabled={pending}
          >
            <MailPlus size={17} aria-hidden />
            {t(pending ? "sending" : "send")}
          </button>
        </form>
      )}
    </BottomSheet>
  );
}
