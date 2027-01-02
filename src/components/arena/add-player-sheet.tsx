"use client";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Info, Mail, UserPlus, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { addPlayerToRoster } from "@/actions/teams.actions";
import { ArenaSelect } from "@/components/arena/form-field";
import { useRosterLimits } from "@/hooks/use-roster-limits";
import { useTeams } from "@/hooks/use-teams";
import { POSITIONS } from "@/lib/self-assessment";
import { addPlayerErrorKey, invalidateRosterQueries } from "@/lib/staff-ui";
import { BottomSheet } from "./bottom-sheet";
import { openInvitationsKey } from "./pending-invitations";
import { TeamInvitationReceipt } from "./team-invitation-receipt";
import "./roster-sheet.css";

interface Props {
  teamId: number;
  onClose: () => void;
  onAdded?: () => void;
}

export function AddPlayerSheet({ teamId, onClose, onAdded }: Props) {
  const t = useTranslations("arenaAddPlayer"),
    invite = useTranslations("teamInvitation"),
    s = useTranslations("plantel"),
    c = useTranslations("common");
  const { activeTeam, activeTeamCan } = useTeams();
  const query = useQueryClient();
  const email = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [added, setAdded] = useState<{
    name: string;
    path: string;
    emailSent: boolean;
  } | null>(null);
  const limit = error === "PLAYER_LIMIT_REACHED";
  const { data: limits } = useRosterLimits(teamId, limit);
  const duplicate =
    error === "PLAYER_ALREADY_IN_TEAM" ||
    error === "PLAYER_ALREADY_INVITED_TO_TEAM";
  if (activeTeam?.id !== teamId || !activeTeamCan("roster.manage")) return null;
  async function save(form: FormData) {
    if (saving || limit) return;
    const name = String(form.get("name")).trim();
    if (name.length < 2) {
      setError("VALIDATION_ERROR");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const result = await addPlayerToRoster({
        teamId,
        name,
        email: String(form.get("email")).trim(),
        position: form.get("position"),
      });
      if (!result.success) {
        setError(result.error.code);
        return;
      }
      setAdded(result.data);
      onAdded?.();
      void query.invalidateQueries({
        queryKey: openInvitationsKey(teamId, "roster"),
      });
      await invalidateRosterQueries(query);
    } catch {
      setError("UNKNOWN_ERROR");
    } finally {
      setSaving(false);
    }
  }
  return (
    <BottomSheet
      title={invite("rosterTitle")}
      onClose={() => {
        if (!saving) onClose();
      }}
      noPad
    >
      {added ? (
        <TeamInvitationReceipt invitation={added} onClose={onClose} />
      ) : (
        <form
          className="sq-sheet"
          onSubmit={e => {
            e.preventDefault();
            void save(new FormData(e.currentTarget));
          }}
          onChange={() => {
            if (!limit) setError("");
          }}
        >
          <div className="sq-recipient">
            <strong>{activeTeam.name}</strong>
            <small>{s("required")}</small>
          </div>
          <label>
            {t("labels.fullName")}
            <input
              name="name"
              autoComplete="off"
              minLength={2}
              placeholder={t("placeholders.name")}
              required
              disabled={saving || limit}
            />
            <UserRound size={19} />
          </label>
          <label>
            {t("labels.email")}
            <input
              ref={email}
              name="email"
              type="email"
              autoComplete="off"
              placeholder={t("placeholders.email")}
              required
              aria-invalid={duplicate}
              disabled={saving || limit}
            />
            <Mail size={19} />
          </label>
          <label>
            {t("labels.position")}
            <ArenaSelect
              name="position"
              disabled={saving || limit}
              emptyOptionLabel={s("noPosition")}
              onValueChange={() => {
                if (!limit) setError("");
              }}
              options={POSITIONS.map(p => ({
                value: p,
                label: c(`positions.${p}`),
              }))}
            />
          </label>
          {error ? (
            <div className="sq-note" role="alert">
              {limit && limits
                ? s("limit", { count: limits.maxPlayersPerTeam })
                : error === "INVITATION_DAILY_LIMIT"
                  ? invite("dailyLimit")
                  : t(addPlayerErrorKey(error))}
            </div>
          ) : (
            <div className="sq-note">
              <Info size={19} />
              <span>{invite("rosterNote")}</span>
            </div>
          )}
          {limit ? (
            <button className="press sq-main" type="button" onClick={onClose}>
              <ArrowLeft size={18} />
              {onAdded ? s("back") : c("close")}
            </button>
          ) : duplicate ? (
            <button
              className="press sq-main"
              type="button"
              onClick={() => {
                setError("");
                email.current?.select();
              }}
            >
              {s("correct")}
            </button>
          ) : (
            <button
              className="press sq-main"
              disabled={saving}
              aria-busy={saving}
              type="submit"
            >
              {invite(saving ? "sending" : "send")}
              <UserPlus size={19} />
            </button>
          )}
          {!limit && (
            <button
              type="button"
              className="press sq-link"
              disabled={saving}
              onClick={onClose}
            >
              {c("cancel")}
            </button>
          )}
        </form>
      )}
    </BottomSheet>
  );
}
