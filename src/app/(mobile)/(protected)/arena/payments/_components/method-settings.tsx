"use client";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import { upsertTeamPaymentSettings } from "@/actions/team-payment-settings.actions";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import type { useTeamPaymentSettings } from "@/hooks/use-team-payment-settings";
import { useChargeFormat } from "../_hooks/use-charge-format";

export type SettingsQuery = ReturnType<typeof useTeamPaymentSettings>;
export type Data = SettingsQuery["settings"];
export const kinds = ["mbway", "transfer", "cash"] as const;
export type Kind = (typeof kinds)[number];
export const enabled = (data: Data, kind: Kind) =>
  data?.[`${kind}Enabled`] ?? kind === "cash";
interface EditProps {
  teamId: number;
  owner: boolean;
  data: Data;
  initial: Kind;
  close: () => void;
  success: () => void;
}
export function SettingsForm({
  teamId,
  owner,
  data,
  initial,
  close,
  success,
}: EditProps) {
  const { c, t, p, method } = useChargeFormat();
  const locked = data?.payoutReconfigureRequired;
  const [open, setOpen] = useState<Kind | null>(
    locked && !owner ? "cash" : initial,
  );
  const [draft, setDraft] = useState({
    mbway: enabled(data, "mbway"),
    transfer: enabled(data, "transfer"),
    cash: enabled(data, "cash"),
  });
  const [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const ref = useRef(false),
    cache = useQueryClient();
  const reactivating = locked && (draft.mbway || draft.transfer);
  async function save(form: FormData) {
    if (ref.current) return;
    ref.current = true;
    setPending(true);
    setError("");
    const value = (field: string) =>
      String(form.get(field) ?? "").trim() || undefined;
    try {
      const res = await upsertTeamPaymentSettings({
        teamId,
        cashEnabled: draft.cash,
        cashInstructions: value("cashInstructions") ?? "",
        mbwayEnabled: draft.mbway,
        transferEnabled: draft.transfer,
        mbwayPhone: draft.mbway ? value("mbwayPhone") : undefined,
        mbwayName: draft.mbway ? value("mbwayName") : undefined,
        transferIban: draft.transfer ? value("transferIban") : undefined,
        transferName: draft.transfer ? value("transferName") : undefined,
      });
      if (!res.success) {
        setError(
          res.error.code === "PAYOUT_RECONFIGURE_REQUIRED"
            ? p("settings.payoutReconfigure.error")
            : p("settings.error"),
        );
        return;
      }
      cache.setQueryData(["team-payment-settings", teamId], res.data);
      await cache.invalidateQueries({
        queryKey: ["public-team-payment-settings", teamId],
      });
      success();
    } catch {
      setError(p("settings.error"));
    } finally {
      ref.current = false;
      setPending(false);
    }
  }
  return (
    <BottomSheet
      title={p("configureBtn")}
      noPad
      hideClose={pending}
      onClose={() => {
        if (!pending) close();
      }}
    >
      <form
        className="pay-sheet"
        onSubmit={e => {
          e.preventDefault();
          void save(new FormData(e.currentTarget));
        }}
        onInvalid={e => {
          const el = e.target as HTMLInputElement;
          setOpen(
            el.name.startsWith("transfer")
              ? "transfer"
              : el.name.startsWith("cash")
                ? "cash"
                : "mbway",
          );
        }}
      >
        {locked && <p className="pay-note">{t("locked")}</p>}
        {kinds
          .filter(k => owner || !locked || k === "cash")
          .map(k => (
            <fieldset className="pay-config" key={k}>
              <div className="pay-pair">
                <button
                  type="button"
                  className="press"
                  aria-expanded={open === k}
                  onClick={() => setOpen(open === k ? null : k)}
                >
                  {method(k)}
                  <ChevronRight size={18} />
                </button>
                <button
                  type="button"
                  className="pay-switch press"
                  role="switch"
                  aria-label={method(k)}
                  aria-checked={draft[k]}
                  onClick={() => {
                    setOpen(k);
                    setDraft({ ...draft, [k]: !draft[k] });
                  }}
                >
                  <span>
                    <i />
                  </span>
                </button>
              </div>
              {open === k && !draft[k] && (
                <p className="pay-note">{t("enable")}</p>
              )}
              <div hidden={open !== k || !draft[k]}>
                {k === "cash" ? (
                  <label>
                    {p("settings.cash.instructions")}
                    <textarea
                      className="pay-input"
                      name="cashInstructions"
                      maxLength={300}
                      defaultValue={data?.cashInstructions ?? ""}
                    />
                  </label>
                ) : (
                  <>
                    <label>
                      {k === "mbway"
                        ? t("recipient")
                        : p("settings.transfer.name")}
                      <input
                        className="pay-input"
                        name={`${k}Name`}
                        maxLength={80}
                        required={draft[k]}
                        disabled={!draft[k]}
                        pattern=".*\S.*"
                        defaultValue={data?.[`${k}Name`] ?? ""}
                      />
                    </label>
                    {k === "mbway" ? (
                      <label>
                        {p("settings.mbway.phone")}
                        <input
                          className="pay-input"
                          name="mbwayPhone"
                          type="tel"
                          required={draft.mbway}
                          disabled={!draft.mbway}
                          pattern="[+]?[0-9]{9,15}"
                          defaultValue={
                            data?.mbwayPhone?.replace(/\s/g, "") ?? ""
                          }
                        />
                      </label>
                    ) : (
                      <label>
                        {p("settings.transfer.iban")}
                        <input
                          className="pay-input"
                          name="transferIban"
                          required={draft.transfer}
                          disabled={!draft.transfer}
                          pattern="[a-zA-Z]{2}[0-9]{2}[a-zA-Z0-9 ]{11,40}"
                          defaultValue={data?.transferIban ?? ""}
                        />
                      </label>
                    )}
                  </>
                )}
              </div>
            </fieldset>
          ))}
        <p className={reactivating ? "pay-note warn" : "pay-note"}>
          {reactivating ? t("wipe") : t("visible")}
        </p>
        {error && <p role="alert">{error}</p>}
        <button type="submit" className="press pay-main" disabled={pending}>
          {pending
            ? p("settings.saving")
            : reactivating
              ? t("reactivate")
              : c("save")}
        </button>
      </form>
    </BottomSheet>
  );
}
