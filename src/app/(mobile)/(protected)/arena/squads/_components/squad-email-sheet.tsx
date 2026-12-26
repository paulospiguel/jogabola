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
import { monthKey } from "@/lib/plan-limits";

function key() {
  return `jogabola.rosterEmailUsage.${monthKey(new Date())}`;
}
function usage() {
  try {
    const used = Number(localStorage.getItem(key()));
    return Number.isSafeInteger(used) && used > 0 ? used : 0;
  } catch {
    return 0;
  }
}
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
  const [used, setUsed] = useState(usage);
  const [message, setMessage] = useState("");
  const [subject, setSubject] = useState(t("defaultSubject"));
  const [state, setState] = useState<
    "ready" | "busy" | "sent" | "error" | "copied" | "failed"
  >("ready");
  const busy = state === "busy",
    sent = state === "sent";
  const max = data?.maxEmailsPerMonth;
  const limited = max != null && used >= max;
  async function send() {
    if (!data || sent || busy || isFetching || isError) return;
    const total = usage(),
      storage = key();
    if (max != null && total >= max) {
      setUsed(total);
      return;
    }
    setState("busy");
    try {
      const result = await sendRosterPlayerEmail({
        teamId: team.id,
        playerId: player.id,
        subject: subject.trim(),
        message: message.trim(),
      });
      if (!result.success) {
        setState("error");
        return;
      }
      setState("sent");
      try {
        localStorage.setItem(storage, String(total + 1));
      } catch {
        /* Delivery has already succeeded. */
      }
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
            {state === "error" && (
              <p role="alert" className="sq-note">
                {t("error")}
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
                    {max == null
                      ? t("unlimited")
                      : s("usage", { used, limit: max })}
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
