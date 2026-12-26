"use client";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Check,
  Info,
  Mail,
  UserPlus,
  UserRound,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { addPlayerToRoster } from "@/actions/teams.actions";
import { OptionPicker } from "@/components/arena/option-picker";
import { useRosterLimits } from "@/hooks/use-roster-limits";
import { useTeams } from "@/hooks/use-teams";
import { POSITIONS } from "@/lib/self-assessment";
import { addPlayerErrorKey, invalidateRosterQueries } from "@/lib/staff-ui";
import { BottomSheet } from "./bottom-sheet";
import "./roster-sheet.css";

interface Props {
  teamId: number;
  onClose: () => void;
  onAdded?: () => void;
}

export function AddPlayerSheet({ teamId, onClose, onAdded }: Props) {
  const t = useTranslations("arenaAddPlayer"),
    s = useTranslations("plantel"),
    c = useTranslations("common");
  const { activeTeam, activeTeamCan } = useTeams();
  const query = useQueryClient();
  const email = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [added, setAdded] = useState("");
  const [position, setPosition] = useState("");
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
      setAdded(result.data.name || name);
      onAdded?.();
      await invalidateRosterQueries(query);
    } catch {
      setError("UNKNOWN_ERROR");
    } finally {
      setSaving(false);
    }
  }
  return (
    <BottomSheet
      title={s("add")}
      onClose={() => {
        if (!saving) onClose();
      }}
      noPad
    >
      {added ? (
        <div className="sq-sheet">
          <p aria-live="polite" className="sq-note">
            <Check />
            {s("added", { name: added })}
          </p>
          <button className="press sq-main" type="button" onClick={onClose}>
            {c("close")}
          </button>
        </div>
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
          <label htmlFor="sq-add-position">
            {t("labels.position")}
            <OptionPicker
              id="sq-add-position"
              name="position"
              value={position}
              onValueChange={setPosition}
              title={t("labels.position")}
              disabled={saving || limit}
              emptyOptionLabel={s("noPosition")}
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
                : t(addPlayerErrorKey(error))}
            </div>
          ) : (
            <div className="sq-note">
              <Info size={19} />
              <span>
                {s("access")}
                <span className="block mt-2">{s("noSend")}</span>
              </span>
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
              {saving ? s("adding") : s("join")}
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
