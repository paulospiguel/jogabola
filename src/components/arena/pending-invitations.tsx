"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MailCheck, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import {
  getOpenTeamInvitations,
  revokeTeamInvitation,
} from "@/actions/team-membership.actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { formatArenaDate } from "@/lib/arena-date";

interface PendingInvitationsProps {
  teamId: number;
  kind: "staff" | "roster";
}

export const openInvitationsKey = (
  teamId: number,
  kind: PendingInvitationsProps["kind"],
) => ["team-invitations", teamId, kind];

/** Shown only to people who may send this kind of invitation. */
export function PendingInvitations({ teamId, kind }: PendingInvitationsProps) {
  const t = useTranslations("teamInvitation");
  const staff = useTranslations("teamStaff");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const queryKey = openInvitationsKey(teamId, kind);
  const [target, setTarget] = useState<{ id: string; name: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const { data = [] } = useQuery({
    queryKey,
    queryFn: async () => {
      const result = await getOpenTeamInvitations({ teamId, kind });
      if (!result.success) throw new Error(result.error.code);
      return result.data;
    },
    retry: false,
  });
  if (!data.length && !failed) return null;

  async function revoke() {
    if (!target || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const result = await revokeTeamInvitation({ invitationId: target.id });
      setFailed(!result.success);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
      setTarget(null);
      await queryClient.invalidateQueries({ queryKey });
    }
  }

  return (
    <section aria-label={t("pendingTitle")} className="my-4 space-y-2.5">
      <h2 className="flex items-center gap-2 text-arena-body font-bold text-arena-text">
        <MailCheck size={17} aria-hidden />
        {t("pendingTitle")} · {data.length}
      </h2>
      {failed && (
        <p role="alert" className="text-arena-body text-arena-danger">
          {t("revokeError")}
        </p>
      )}
      <ul className="motion-lineup divide-y divide-arena-border rounded-arena-card border border-arena-border bg-arena-surface">
        {data.map(invite => (
          <li key={invite.id} className="flex items-center gap-2 py-1 pl-3.5">
            <div className="min-w-0 flex-1 wrap-anywhere py-2">
              <p className="text-arena-body font-bold text-arena-text">
                {invite.name}
              </p>
              <p className="text-arena-meta text-arena-text-sec">
                {invite.staffTitle &&
                  `${staff(`titles.${invite.staffTitle}`)} · `}
                {invite.email}
              </p>
              <p className="text-arena-meta text-arena-text-sec">
                {t("expires", {
                  date: formatArenaDate(invite.expiresAt, locale, {
                    showTime: false,
                  }),
                })}
              </p>
            </div>
            <button
              type="button"
              aria-label={t("revokeFor", { name: invite.name })}
              className="press grid size-11 shrink-0 place-items-center text-arena-text-sec hover:text-arena-danger"
              onClick={() => setTarget({ id: invite.id, name: invite.name })}
            >
              <X size={18} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <AlertDialog
        open={target !== null}
        onOpenChange={open => !open && !busy && setTarget(null)}
      >
        <AlertDialogContent className="border-arena-border bg-arena-surface text-arena-text">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("revokeFor", { name: target?.name ?? "" })}
            </AlertDialogTitle>
            <AlertDialogDescription>{t("revokeHint")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="press min-h-11" disabled={busy}>
              {t("keep")}
            </AlertDialogCancel>
            <AlertDialogAction
              className="press min-h-11"
              disabled={busy}
              aria-busy={busy}
              onClick={event => {
                event.preventDefault();
                void revoke();
              }}
            >
              {t("revoke")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
