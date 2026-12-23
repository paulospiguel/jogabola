"use client";
import { useQueryClient } from "@tanstack/react-query";
import { UserMinus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import {
  type AthleteProfile,
  removePlayerFromRoster,
} from "@/actions/teams.actions";
import { JbAvatar } from "@/components/arena/avatar";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import type { TeamSummary } from "@/hooks/use-teams";
import { invalidateRosterQueries } from "@/lib/staff-ui";
export function RemoveFromRosterDialog({
  team,
  athlete,
  onRemoved,
}: {
  team: TeamSummary;
  athlete: AthleteProfile;
  onRemoved: () => void;
}) {
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const t = useTranslations("arenaAthleteProfile.removeDialog"),
    s = useTranslations("plantel"),
    query = useQueryClient();
  const close = () => {
    if (!busy) setOpen(false);
  };
  async function remove() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await removePlayerFromRoster({
        teamId: team.id,
        playerId: athlete.id,
      });
      if (!result.success) {
        const key = `errors.${result.error.code}`;
        setError(t(t.has(key) ? key : "errors.UNKNOWN_ERROR"));
        return;
      }
      await invalidateRosterQueries(query);
      await query.invalidateQueries({
        queryKey: ["athlete-profile"],
        refetchType: "none",
      });
      setOpen(false);
      onRemoved();
    } catch {
      setError(t("errors.UNKNOWN_ERROR"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className="press sq-remove"
        onClick={() => {
          setOpen(true);
          setError("");
        }}
      >
        <UserMinus size={20} />
        {s("remove")}
      </button>
      {open && (
        <BottomSheet noPad title={t("title")} onClose={close}>
          <div className="sq-sheet">
            <div className="sq-recipient">
              <JbAvatar
                size={46}
                image={athlete.image}
                name={athlete.name}
                verified={athlete.isVerified}
              />
              <div>
                <strong>{athlete.name}</strong>
                <p>{team.name}</p>
              </div>
            </div>
            <p>{t("warning")}</p>
            {athlete.staffTitle && <p>{s("keepStaff")}</p>}
            {error && <p role="alert">{error}</p>}
            <button
              type="button"
              disabled={busy}
              className="press sq-main sq-danger"
              onClick={remove}
            >
              {busy ? t("removing") : s("remove")}
              <UserMinus size={19} />
            </button>
            <button
              type="button"
              disabled={busy}
              className="press sq-link"
              onClick={close}
            >
              {t("cancel")}
            </button>
          </div>
        </BottomSheet>
      )}
    </>
  );
}
