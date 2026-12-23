"use client";
import { Check, Copy, Mail, Send, SquarePen } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { sendRosterPlayerEmail } from "@/actions/teams.actions";
import { JbAvatar } from "@/components/arena/avatar";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { useRosterLimits } from "@/hooks/use-roster-limits";
import type { SquadPlayer } from "@/hooks/use-squad";
import type { TeamSummary } from "@/hooks/use-teams";

export function SquadEmailSheet({
  player,
  team,
  onClose,
}: {
  player: Pick<SquadPlayer, "id" | "name" | "image"> & {
    isVerified?: boolean | null;
  };
  team: TeamSummary;
  onClose: () => void;
}) {
  const s = useTranslations("plantel"),
    t = useTranslations("arenaSquad.email"),
    c = useTranslations("common");
  const { data, isError, refetch, isFetching } = useRosterLimits(team.id);
  const [message, setMessage] = useState("");
  const [subject, setSubject] = useState(t("defaultSubject"));
  const [state, setState] = useState<
    "ready" | "busy" | "sent" | "error" | "copied" | "failed" | "cooldown"
  >("ready");
  const busy = state === "busy",
    sent = state === "sent";
  const max = data?.maxEmailsPerMonth;
  const used = data?.emailsAttemptedThisMonth ?? 0;
  const limited = max != null && used >= max;
  async function send() {
    if (!data || limited || sent || busy || isFetching || isError) return;
    setState("busy");
    try {
      const result = await sendRosterPlayerEmail({
        teamId: team.id,
        playerId: player.id,
        subject: subject.trim(),
        message: message.trim(),
      });
      if (!result.success) {
        setState(
          result.error.code === "ROSTER_EMAIL_COOLDOWN" ? "cooldown" : "error",
        );
        void refetch();
        return;
      }

      setState("sent");
      void refetch();
    } catch {
      setState("error");
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setState("copied");
    } catch {
      setState("failed");
    }
  }
  return (
    <BottomSheet
      title={t("open")}
      noPad
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form
        className="sq-sheet"
        onSubmit={e => {
          e.preventDefault();
          void send();
        }}
      >
        <div className="sq-recipient">
          <JbAvatar
            size={46}
            image={player.image}
            verified={player.isVerified}
            name={player.name}
          />
          <div>
            <strong>{player.name}</strong>
            <p>{team.name}</p>
          </div>
        </div>
        {sent ? (
          <p aria-live="polite" className="sq-note">
            <Check />
            {t("sent")}
          </p>
        ) : (
          <>
            <label>
              {t("subject")}
              <input
                value={subject}
                onChange={e => setSubject(e.target.value)}
                minLength={3}
                maxLength={120}
                required
                disabled={busy}
              />
              <SquarePen size={19} />
            </label>
            <label>
              {t("message")}
              <textarea
                value={message}
                minLength={5}
                maxLength={2000}
                required
                rows={5}
                onChange={e => {
                  setMessage(e.target.value);
                  setState("ready");
                }}
                disabled={busy}
              />
            </label>
            {(state === "error" || state === "cooldown") && (
              <p role="alert" className="sq-note">
                {t(state)}
              </p>
            )}
            {isError ? (
              <button
                type="button"
                className="press sq-link"
                onClick={() => void refetch()}
              >
                {s("retry")}
              </button>
            ) : (
              data && (
                <div
                  className={limited ? "sq-note" : "sq-usage"}
                  aria-live="polite"
                >
                  <Mail size={18} />
                  <span>
                    {limited && (
                      <strong className="block">{t("limitReached")}</strong>
                    )}
                    {s("usage", { used, limit: data.maxEmailsPerMonth })}
                  </span>
                </div>
              )
            )}
            {limited ? (
              <>
                <button
                  className="press sq-main"
                  type="button"
                  disabled={!message.trim()}
                  onClick={copy}
                >
                  {state === "copied" ? s("copied") : s("copy")}
                  <Copy size={18} />
                </button>
                {state === "failed" && <p role="alert">{s("failed")}</p>}
              </>
            ) : (
              <>
                <p>{s("recipient", { name: player.name })}</p>
                <button
                  type="submit"
                  className="press sq-main"
                  aria-busy={busy}
                  disabled={
                    busy ||
                    !data ||
                    isFetching ||
                    isError ||
                    subject.trim().length < 3 ||
                    message.trim().length < 5
                  }
                >
                  {busy ? s("sending") : t("send")}
                  <Send size={18} />
                </button>
              </>
            )}
          </>
        )}
        <button
          type="button"
          className="press sq-link"
          onClick={onClose}
          disabled={busy}
        >
          {sent || limited ? c("close") : c("cancel")}
        </button>
      </form>
    </BottomSheet>
  );
}
