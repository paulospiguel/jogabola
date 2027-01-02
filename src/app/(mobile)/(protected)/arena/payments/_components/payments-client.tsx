"use client";
import {
  Archive,
  CloudOff,
  History,
  LockKeyhole,
  ReceiptText,
  WalletCards,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useRef, useState } from "react";
import { ArenaSelect } from "@/components/arena/form-field";
import {
  SCREEN_HEADER_ACTION,
  SCREEN_HEADER_ICON_ACTION,
  ScreenHeader,
} from "@/components/arena/screen-header";
import { LoadingStatus } from "@/components/ui/page-loader";
import { Skeleton } from "@/components/ui/skeleton";
import { type Charge, usePayments } from "@/hooks/use-payments";
import { useTeamPaymentSettings } from "@/hooks/use-team-payment-settings";
import { useTeams } from "@/hooks/use-teams";
import { useChargeFormat } from "../_hooks/use-charge-format";
import { clearFilter, type Filter, isCurrent, selectCharges } from "../ledger";
import { Controls, FilterSheet } from "./payment-controls";
import { PaymentDetail } from "./payment-detail";
import { Methods } from "./payment-methods-tab";
import { Summary } from "./payment-summary-card";
import { PaymentsList } from "./payments-list-tab";
import { ReviewSheet } from "./review";

interface Scope {
  id: number;
  name: string;
  manage: boolean;
  owner?: boolean;
  archived?: boolean;
  paymentId?: string;
}
function Loading() {
  return (
    <div className="pay-loading">
      <Skeleton className="h-40 rounded-arena-card" />
      <LoadingStatus />
      {[1, 2, 3, 4].map(n => (
        <Skeleton key={n} className="h-16 rounded-arena-control" />
      ))}
    </div>
  );
}
export function PaymentsClient({
  archive,
  target,
  paymentId,
}: {
  archive?: Scope;
  target?: Scope;
  paymentId?: string;
}) {
  const {
    activeTeam: team,
    activeTeamCan,
    myTeams,
    isLoading,
    teamsError,
    refetch,
  } = useTeams();
  const h = useTranslations("arenaHome"),
    c = useTranslations("common");
  const scope: Scope | null =
    target ??
    (archive
      ? { ...archive, archived: true }
      : team
        ? {
            id: team.id,
            name: team.name,
            manage: activeTeamCan("payments.manage"),
            owner: team.isOwner,
          }
        : null);
  return (
    <div className="pay-page">
      {!target && !archive && teamsError ? (
        <div className="pay-empty">
          <CloudOff />
          <h1>{h("teamsError")}</h1>
          <button
            type="button"
            className="pay-main press"
            onClick={() => void refetch()}
          >
            {c("retry")}
          </button>
        </div>
      ) : scope ? (
        <Workspace
          key={`${scope.id}-${scope.manage}-${scope.archived}-${paymentId}`}
          {...scope}
          paymentId={paymentId}
        />
      ) : isLoading || myTeams.length ? (
        <Loading />
      ) : (
        <div className="pay-empty">
          <ReceiptText />
          <h1>{h("noTeam")}</h1>
          <p>{h("teamIntro")}</p>
          <Link className="pay-main press" href="/arena">
            {h("nameTeam")}
          </Link>
        </div>
      )}
    </div>
  );
}
function Workspace({ id, name, manage, owner, archived, paymentId }: Scope) {
  const { t, p, c } = useChargeFormat();
  const query = usePayments(archived || paymentId ? id : undefined);
  const settings = useTeamPaymentSettings(archived ? undefined : id);
  const [byEvent, setByEvent] = useState(false),
    [methods, setMethods] = useState(false),
    [history, setHistory] = useState(false);
  const [filter, setFilter] = useState<Filter>(clearFilter),
    [search, setSearch] = useState(""),
    [filters, setFilters] = useState(false);
  const [selected, setSelected] = useState<Charge | null>(null);
  const searchParams = useSearchParams();
  const detailId = paymentId ?? searchParams.get("charge");
  const lastRow = useRef<{ id: string; top: number } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (detailId) {
      window.scrollTo({ top: 0, behavior: "instant" });
      heading.current?.focus({ preventScroll: true });
    } else if (lastRow.current) {
      const previous = lastRow.current;
      lastRow.current = null;
      window.scrollTo({ top: previous.top, behavior: "instant" });
      const control = document.querySelector<HTMLElement>(
        `[data-charge="${previous.id}"]`,
      );
      (control ?? heading.current)?.focus({ preventScroll: true });
    }
  }, [detailId]);
  const [currency, setCurrency] = useState("");
  const all = query.payments;
  const detail = detailId ? all.find(row => row.id === detailId) : undefined;
  const currencies = Array.from(new Set(all.map(p => p.currency)));
  const chosen = currencies.includes(currency) ? currency : currencies[0];
  const rows = all.filter(p => p.currency === chosen);
  const current = rows.filter(isCurrent);
  const filtered = !!(
    search.trim() ||
    filter.eventId ||
    filter.status !== "all"
  );
  const includeClosed = !!(history || archived || !manage || !current.length);
  const visible = selectCharges(rows, search, filter, includeClosed);
  const reset = () => {
    setFilter(clearFilter);
    setSearch("");
  };
  const open = (row: Charge) => {
    if (manage && row.reviewerId && !archived && row.status === "validating")
      setSelected(row);
    else {
      lastRow.current = { id: row.id, top: window.scrollY };
      const url = new URL(window.location.href);
      url.searchParams.set("charge", row.id);
      window.history.pushState(null, "", url);
    }
  };
  const returnToList = () => {
    if (lastRow.current) window.history.back();
    else {
      const url = new URL(window.location.href);
      url.searchParams.delete("charge");
      window.history.replaceState(null, "", url);
    }
  };
  const goHistory = () => {
    setHistory(!history);
    reset();
  };
  const title = history ? t("records") : manage ? p("title") : t("mine");
  const back =
    paymentId || (!detailId && archived)
      ? {
          href: archived ? `/arena/team?teamId=${id}` : "/arena/payments",
          label: c("back"),
        }
      : detailId || history
        ? { label: c("back"), onClick: detailId ? returnToList : goHistory }
        : undefined;
  if (methods)
    return (
      <Methods
        teamId={id}
        name={name}
        manage={manage}
        owner={!!owner}
        query={settings}
        back={() => setMethods(false)}
      />
    );
  function body() {
    if (query.error)
      return (
        <div className="pay-empty" role="alert">
          <CloudOff />
          <h2>{c("loadError")}</h2>
          <p>{t("loadError")}</p>
          <button
            className="press pay-main"
            type="button"
            onClick={() => void query.refetch()}
          >
            {c("retry")}
          </button>
        </div>
      );
    if (query.isLoading) return <Loading />;
    const detailView = detail ? (
      <PaymentDetail
        row={detail}
        teamName={name}
        manage={manage && !archived}
        archived={!!archived}
        review={() => setSelected(detail)}
      />
    ) : (
      <div className="pay-empty">
        <ReceiptText />
        <h2>{p("notFound")}</h2>
        <Link className="press pay-main" href="/arena/payments">
          {p("title")}
        </Link>
      </div>
    );
    if (detailId && !detail) return detailView;
    if (!all.length)
      return (
        <div className="pay-empty">
          <ReceiptText />
          <h2>{t("empty")}</h2>
          <p>{t("emptyInfo")}</p>
          <Link
            className="press pay-main"
            href={archived ? `/arena/team?teamId=${id}` : "/arena/events"}
          >
            {archived ? c("back") : t("events")}
          </Link>
        </div>
      );
    return (
      <>
        {detailId && detailView}
        <div hidden={!!detailId}>
          {currencies.length > 1 && (
            <ArenaSelect
              className="w-auto min-w-28 rounded-full px-4"
              aria-label={t("currency")}
              value={chosen}
              onValueChange={code => {
                setCurrency(code);
                reset();
              }}
              options={currencies.map(code => ({ value: code, label: code }))}
            />
          )}
          <div
            className="pay-grid"
            data-wide={!archived && !history && !filtered && !!current.length}
          >
            {!archived && !history && !filtered && current.length > 0 && (
              <aside>
                <Summary
                  key={chosen}
                  rows={current}
                  byEvent={byEvent}
                  manage={manage}
                  filter={status => {
                    reset();
                    setFilter({ ...clearFilter, status });
                    setByEvent(false);
                    heading.current?.focus({ preventScroll: true });
                    window.scrollTo({ top: 0, behavior: "instant" });
                  }}
                />
              </aside>
            )}
            <div className="pay-body">
              <Controls
                personal={!manage}
                {...{ search, setSearch, byEvent, setByEvent, filter, reset }}
                toggle={manage && !history && !archived}
                show={() => setFilters(true)}
                rows={rows}
              />
              {visible.length ? (
                <PaymentsList
                  key={[byEvent, history, chosen, filtered].join("-")}
                  {...{ open, manage, filtered }}
                  history={!!archived || history}
                  byEvent={byEvent && !history && !archived}
                  rows={visible}
                />
              ) : (
                <div className="pay-empty">
                  <ReceiptText />
                  <h2>{t("noResults")}</h2>
                  <p>{p("noPaymentsSub")}</p>
                  <button
                    className="press pay-main"
                    type="button"
                    onClick={reset}
                  >
                    {t("clearAll")}
                  </button>
                </div>
              )}
              {!manage && (
                <p className="pay-note">
                  <LockKeyhole size={18} />
                  {t("private")}
                </p>
              )}
            </div>
          </div>
        </div>
        {filters && (
          <FilterSheet
            includeClosed={includeClosed}
            rows={rows}
            filter={filter}
            search={search}
            close={() => setFilters(false)}
            apply={v => {
              setFilter(v);
              setFilters(false);
            }}
          />
        )}
      </>
    );
  }
  return (
    <>
      <ScreenHeader
        className="mb-3 md:mb-5"
        title={detailId ? t("charge") : title}
        headingRef={heading}
        back={back}
        actions={
          detailId ? (
            <span className="text-arena-meta text-arena-text-sec">
              {detail?.id}
            </span>
          ) : (
            !archived && (
              <>
                {!history && manage && !!all.length && (
                  <button
                    type="button"
                    className={SCREEN_HEADER_ICON_ACTION}
                    onClick={goHistory}
                    title={t("records")}
                    aria-label={t("records")}
                  >
                    <History size={20} aria-hidden />
                  </button>
                )}
                <button
                  type="button"
                  className={SCREEN_HEADER_ACTION}
                  onClick={() => setMethods(true)}
                >
                  <WalletCards size={18} aria-hidden />
                  {p("tabs.methods")}
                </button>
              </>
            )
          )
        }
      />
      {!archived && (
        <p className="mb-3 wrap-anywhere text-arena-meta font-semibold text-arena-text-sec">
          {name}
        </p>
      )}
      {archived && (
        <p className="pay-note">
          <Archive />
          {name} · {t("archive")}
        </p>
      )}
      {body()}
      {selected && manage && !archived && (
        <ReviewSheet
          key={selected.id}
          row={selected}
          query={query}
          teamName={name}
          close={() => {
            setSelected(null);
            requestAnimationFrame(() => {
              if (document.activeElement === document.body)
                heading.current?.focus({ preventScroll: true });
            });
          }}
          next={setSelected}
          scope={visible}
        />
      )}
    </>
  );
}
