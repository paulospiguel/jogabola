"use client";
import {
  ChevronRight,
  CloudOff,
  Eye,
  EyeOff,
  Info,
  LockKeyhole,
  Settings2,
} from "lucide-react";
import { useState } from "react";
import { PaymentMethodIcon } from "@/components/arena/payment-method-icon";
import {
  SCREEN_HEADER_ACTION,
  ScreenHeader,
} from "@/components/arena/screen-header";
import { LoadingStatus } from "@/components/ui/page-loader";
import { useChargeFormat } from "../_hooks/use-charge-format";
import {
  enabled,
  type Kind,
  kinds,
  SettingsForm,
  type SettingsQuery,
} from "./method-settings";
import { Cover } from "./payment-summary-card";

interface Props {
  teamId: number;
  name: string;
  manage: boolean;
  owner: boolean;
  query: SettingsQuery;
  back: () => void;
}
export function Methods({ teamId, name, manage, owner, query, back }: Props) {
  const { t, c, p, method } = useChargeFormat();
  const data = query.settings;
  const [edit, setEdit] = useState<Kind | null>(null),
    [view, setView] = useState<Kind | null>(null),
    [saved, setSaved] = useState(false);
  const active = kinds.filter(k => enabled(data, k)),
    locked = data?.payoutReconfigureRequired;
  const configure = manage;
  const values = {
    mbway: data?.mbwayPhone,
    transfer: data?.transferIban,
    cash: data?.cashInstructions || p("settings.cash.placeholder"),
  };
  return (
    <>
      <ScreenHeader
        className="mb-3 md:mb-5"
        title={manage ? p("tabs.methods") : t("how")}
        back={{ label: c("back"), onClick: back }}
        actions={
          configure &&
          !query.error &&
          !query.isLoading && (
            <button
              type="button"
              className={SCREEN_HEADER_ACTION}
              onClick={() => setEdit("mbway")}
            >
              <Settings2 size={18} aria-hidden />
              {t("configure")}
            </button>
          )
        }
      />
      {query.isLoading ? (
        <LoadingStatus />
      ) : query.error ? (
        <div className="pay-empty" role="alert">
          <CloudOff />
          <h2>{t("methodsError")}</h2>
          <p>{t("methodsRetry")}</p>
          <button
            className="press pay-main"
            type="button"
            onClick={() => void query.refetch()}
          >
            {c("retry")}
          </button>
          <button type="button" className="press pay-link" onClick={back}>
            {t("return")}
          </button>
        </div>
      ) : (
        <div className="pay-grid" data-wide="true">
          <aside>
            <section className="pay-hero">
              <Cover ball />
              <h2>{name}</h2>
              <h3>{t("active", { count: active.length })}</h3>
              <span>{t("teamIncome")}</span>
            </section>
          </aside>
          <div className="pay-body">
            {saved && <output className="pay-note">{t("saved")}</output>}
            <p className={locked ? "pay-note warn" : "pay-note"}>
              {locked ? <LockKeyhole /> : <Info />}
              {locked ? t("locked") : manage ? t("manual") : t("outside")}
            </p>
            {(manage ? kinds : active).map(k => {
              const on = enabled(data, k),
                hidden = locked && k !== "cash",
                raw = values[k],
                show = view === k;
              const masked =
                raw && k !== "cash" && !show
                  ? `••• ${raw.slice(k === "mbway" ? -3 : -4)}`
                  : raw;
              const holder = k === "cash" ? null : data?.[`${k}Name`];
              return (
                <div key={k} className="pay-method">
                  <PaymentMethodIcon method={k} size={24} />
                  <button
                    type="button"
                    className="pay-id press"
                    disabled={
                      (!manage && (!on || k === "cash")) || (!!hidden && !owner)
                    }
                    onClick={() =>
                      manage ? setEdit(k) : setView(show ? null : k)
                    }
                  >
                    <strong>{method(k)}</strong>
                    <span>
                      {hidden
                        ? t("hidden")
                        : on
                          ? masked || p("settings.notConfigured")
                          : p("settings.inactive")}
                    </span>
                    {show && holder && <span>{holder}</span>}
                  </button>
                  {manage && (
                    <span data-status={on ? "confirmed" : "inactive"}>
                      {p(on ? "settings.active" : "settings.inactive")}
                    </span>
                  )}
                  {on && k !== "cash" && (
                    <button
                      className="press pay-icon"
                      type="button"
                      aria-label={t(show ? "hide" : "reveal", {
                        name: method(k),
                      })}
                      aria-expanded={show}
                      onClick={() => setView(show ? null : k)}
                    >
                      {show ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  )}
                  {manage && (!hidden || owner) && (
                    <button
                      className="press pay-icon"
                      type="button"
                      aria-label={`${t("configure")} ${method(k)}`}
                      onClick={() => setEdit(k)}
                    >
                      <ChevronRight size={19} />
                    </button>
                  )}
                </div>
              );
            })}
            {!manage && !active.length && (
              <p className="pay-note">{t("none")}</p>
            )}
          </div>
          {edit && manage && (
            <SettingsForm
              key={String(locked)}
              {...{ teamId, owner, data }}
              initial={edit}
              close={() => setEdit(null)}
              success={() => {
                setEdit(null);
                setView(null);
                setSaved(true);
              }}
            />
          )}
        </div>
      )}
    </>
  );
}
