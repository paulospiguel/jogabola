"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  type Dispatch,
  type FormEvent,
  type ReactNode,
  type SetStateAction,
  useState,
} from "react";
import {
  closeMatchReport,
  getMatchReport,
} from "@/actions/match-reports.actions";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Loader } from "@/components/ui/loader";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type Status = "present" | "absent" | "unknown";
type Presence = { status: Status; goals: number };
const statuses = ["present", "absent", "unknown"] as const;
const unknown: Presence = { status: "unknown", goals: 0 };

interface Props {
  eventId: number;
  completed: boolean;
  onClose: () => void;
}

type ReportError =
  | "score"
  | "scorers"
  | "rosterChanged"
  | "reportChanged"
  | "failed";
type MatchReport = Extract<
  Awaited<ReturnType<typeof getMatchReport>>,
  { success: true }
>["data"];

const inputStyle =
  "min-h-11 w-full rounded-arena-control border border-arena-border bg-arena-bg px-3 text-arena-body text-arena-text";

function PlayerPresence({
  name,
  value,
  withGoals,
  disabled,
  onChange,
}: {
  name: string;
  value: Presence;
  withGoals: boolean;
  disabled: boolean;
  onChange: (value: Presence) => void;
}) {
  const t = useTranslations("matchReport");
  return (
    <fieldset className="space-y-2 py-2">
      <legend className="pt-2 text-arena-meta font-bold">{name}</legend>
      <div className="grid grid-cols-3 gap-1">
        {statuses.map(status => (
          <button
            key={status}
            type="button"
            aria-pressed={status === value.status}
            disabled={disabled}
            onClick={() =>
              onChange({
                status,
                goals: status === "present" ? value.goals : 0,
              })
            }
            className={cn(
              "press min-h-11 rounded-arena-control border px-1 text-arena-meta",
              status === value.status
                ? "border-arena-primary text-arena-primary"
                : "border-arena-border text-arena-text-sec",
            )}
          >
            {t(status)}
          </button>
        ))}
      </div>
      {withGoals && value.status === "present" && (
        <label className="flex items-center justify-between gap-2 text-arena-meta">
          {t("playerGoals", { name })}
          <input
            type="number"
            min={0}
            max={999}
            className={cn(inputStyle, "max-w-24")}
            placeholder="0"
            value={value.goals || ""}
            onChange={event =>
              onChange({
                status: "present",
                goals: Number(event.currentTarget.value) || 0,
              })
            }
          />
        </label>
      )}
    </fieldset>
  );
}

function ReportSummary({
  report,
  error,
  balance,
  children,
}: {
  report: NonNullable<MatchReport["report"]>;
  error?: ReportError;
  balance: ReactNode;
  children: ReactNode;
}) {
  const t = useTranslations("matchReport");
  return (
    <div className="max-h-[65dvh] space-y-4 overflow-y-auto text-arena-text">
      {error && (
        <p role="alert" className="text-arena-body text-arena-text">
          {t(error === "score" ? "scoreError" : error)}
        </p>
      )}
      {report.goalsFor !== null && (
        <p className="text-arena-heading font-bold">
          {t("scoreLine", {
            goalsFor: report.goalsFor,
            goalsAgainst: report.goalsAgainst ?? 0,
          })}
        </p>
      )}
      {report.closedByName && (
        <p className="text-arena-meta text-arena-text-sec">
          {t("closedBy", { name: report.closedByName })}
        </p>
      )}
      {balance}
      <h3 className="text-arena-section font-bold">{t("physical")}</h3>
      <ul className="divide-y divide-arena-border">
        {report.participants.map(player => (
          <li
            key={player.id}
            className="flex items-center justify-between gap-3 py-2 text-arena-meta"
          >
            <span>{player.name ?? t("player")}</span>
            <span className="text-right text-arena-text-sec">
              {t(player.status)}
              {player.goals > 0 &&
                ` · ${t("goalCount", { count: player.goals })}`}
            </span>
          </li>
        ))}
      </ul>
      {children}
    </div>
  );
}

const saveErrors: Record<string, ReportError | undefined> = {
  INVALID_SCORERS: "scorers",
  INVALID_SCORE: "score",
  REPORT_CHANGED: "reportChanged",
  ROSTER_CHANGED: "rosterChanged",
};

function ScoreFields({
  goalsFor,
  goalsAgainst,
  onGoalsFor,
  onGoalsAgainst,
}: {
  goalsFor: string;
  goalsAgainst: string;
  onGoalsFor: (value: string) => void;
  onGoalsAgainst: (value: string) => void;
}) {
  const t = useTranslations("matchReport");
  return (
    <fieldset className="grid grid-cols-2 gap-3">
      <legend className="mb-2 text-arena-section font-bold">
        {t("score")}
      </legend>
      <label className="space-y-1 text-arena-meta">
        <span>{t("goalsFor")}</span>
        <input
          type="number"
          min={0}
          max={999}
          required
          value={goalsFor}
          className={inputStyle}
          onChange={event => onGoalsFor(event.currentTarget.value)}
        />
      </label>
      <label className="space-y-1 text-arena-meta">
        <span>{t("goalsAgainst")}</span>
        <input
          type="number"
          min={0}
          max={999}
          required
          value={goalsAgainst}
          className={inputStyle}
          onChange={event => onGoalsAgainst(event.currentTarget.value)}
        />
      </label>
    </fieldset>
  );
}

type ReportPlayer = { key: string; name: string | null; confirmed: boolean };

function RosterFields({
  players,
  picked,
  withGoals,
  disabled,
  setPicked,
}: {
  players: ReportPlayer[];
  picked: Record<string, Presence>;
  withGoals: boolean;
  disabled: boolean;
  setPicked: Dispatch<SetStateAction<Record<string, Presence>>>;
}) {
  const t = useTranslations("matchReport");
  const confirmed = players.filter(player => player.confirmed);
  return (
    <div>
      <h3 className="text-arena-section font-bold">{t("physical")}</h3>
      {players.length ? (
        <>
          <p className="text-arena-meta text-arena-text-sec">
            {t("physicalHint")}
          </p>
          {confirmed.length > 0 && (
            <Button
              type="button"
              variant="outline"
              className="press mt-2 min-h-11 h-auto w-full whitespace-normal"
              disabled={disabled}
              onClick={() =>
                setPicked(prev => ({
                  ...prev,
                  ...Object.fromEntries(
                    confirmed.map(({ key }) => [
                      key,
                      {
                        status: "present" as const,
                        goals: prev[key]?.goals ?? 0,
                      },
                    ]),
                  ),
                }))
              }
            >
              {t("confirmedPresent", { count: confirmed.length })}
            </Button>
          )}
          <div className="divide-y divide-arena-border">
            {players.map(player => (
              <PlayerPresence
                key={player.key}
                name={player.name ?? t("player")}
                value={picked[player.key] ?? unknown}
                withGoals={withGoals}
                disabled={disabled}
                onChange={value =>
                  setPicked(prev => ({
                    ...prev,
                    [player.key]: value,
                  }))
                }
              />
            ))}
          </div>
        </>
      ) : (
        <p className="text-arena-meta text-arena-text-sec">{t("noPlayers")}</p>
      )}
    </div>
  );
}

function BalanceSummary({
  totals,
  currency,
}: {
  totals: NonNullable<MatchReport["balance"]>;
  currency: MatchReport["currency"];
}) {
  const t = useTranslations("matchReport");
  const locale = useLocale();
  return (
    <dl className="grid grid-cols-2 gap-3 rounded-arena-card border border-arena-border p-3 text-arena-meta">
      {(["received", "outstanding"] as const).map(key => (
        <div key={key}>
          <dt className="text-arena-text-sec">{t(key)}</dt>
          <dd className="font-bold tabular-nums text-arena-text">
            {formatMoney(totals[key], currency, locale)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function LoadFailure({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations("matchReport");
  const common = useTranslations("common");
  return (
    <>
      <p role="alert" className="mb-3 text-arena-danger">
        {t("failed")}
      </p>
      <Button type="button" className="press" onClick={onRetry}>
        {common("retry")}
      </Button>
    </>
  );
}

/** A closed report is corrected from its own participants, not the current roster. */
function reportPlayers(data: MatchReport, correcting: boolean): ReportPlayer[] {
  if (!correcting || !data.report) return data.players;
  return data.report.participants.map(({ id, name }) => ({
    key: `participant:${id}`,
    name,
    confirmed: false,
  }));
}

function useMatchReport(eventId: number) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState<Record<string, Presence>>({});
  const [goalsFor, setGoalsFor] = useState("");
  const [goalsAgainst, setGoalsAgainst] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<ReportError>();
  // Baseline of the closed report being corrected.
  const [version, setVersion] = useState<Date>();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["event", eventId, "match-report"],
    queryFn: async () => {
      const result = await getMatchReport({ eventId });
      if (!result.success) throw new Error(result.error.code);
      return result.data;
    },
    retry: false,
  });
  const report = data?.report;
  const training = data?.eventType === "training";
  const correcting = Boolean(report && version);
  function startCorrection() {
    if (!report) return;
    setPicked(
      Object.fromEntries(
        report.participants.map(({ id, status, goals }) => [
          `participant:${id}`,
          { status, goals },
        ]),
      ),
    );
    setGoalsFor(String(report.goalsFor ?? ""));
    setGoalsAgainst(String(report.goalsAgainst ?? ""));
    setError(undefined);
    setVersion(report.closedAt);
  }

  async function settle(result: Awaited<ReturnType<typeof closeMatchReport>>) {
    if (result.success || result.error.code === "REPORT_ALREADY_CLOSED") {
      await queryClient.invalidateQueries({ queryKey: ["event", eventId] });
      await queryClient.invalidateQueries({ queryKey: ["events"] });
      setVersion(undefined);
      router.refresh();
      return;
    }
    const { code } = result.error;
    if (code === "ROSTER_CHANGED") setPicked({});
    if (code === "ROSTER_CHANGED" || code === "REPORT_CHANGED") await refetch();
    if (code === "REPORT_CHANGED") setVersion(undefined);
    setError(saveErrors[code] ?? "failed");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data || saving) return;
    if (!training && !(goalsFor && goalsAgainst)) return setError("score");
    setSaving(true);
    setError(undefined);
    try {
      const result = await closeMatchReport({
        eventId,
        version,
        score: training
          ? null
          : { goalsFor: Number(goalsFor), goalsAgainst: Number(goalsAgainst) },
        participants: Object.entries(picked).map(([key, value]) => ({
          key,
          ...value,
        })),
      });
      await settle(result);
    } catch {
      setError("failed");
    } finally {
      setSaving(false);
    }
  }

  return {
    data,
    isPending,
    isError,
    refetch,
    report,
    training,
    correcting,
    picked,
    setPicked,
    goalsFor,
    setGoalsFor,
    goalsAgainst,
    setGoalsAgainst,
    saving,
    error,
    startCorrection,
    submit,
  };
}

function ReportForm({
  form,
  data,
  balance,
}: {
  form: ReturnType<typeof useMatchReport>;
  data: MatchReport;
  balance: ReactNode;
}) {
  const t = useTranslations("matchReport");
  const { training, correcting, saving, error } = form;
  return (
    <form
      onSubmit={form.submit}
      className="max-h-[65dvh] space-y-4 overflow-y-auto"
    >
      {!training && (
        <ScoreFields
          goalsFor={form.goalsFor}
          goalsAgainst={form.goalsAgainst}
          onGoalsFor={form.setGoalsFor}
          onGoalsAgainst={form.setGoalsAgainst}
        />
      )}
      {balance}
      <RosterFields
        players={reportPlayers(data, correcting)}
        picked={form.picked}
        withGoals={!training}
        disabled={saving}
        setPicked={form.setPicked}
      />
      {error && (
        <p role="alert" className="text-arena-meta text-arena-danger">
          {t(error === "score" ? "scoreError" : error)}
        </p>
      )}
      <Button
        type="submit"
        className="press min-h-11 w-full"
        disabled={saving}
        loading={saving}
      >
        {t(correcting ? "saveCorrection" : "close")}
      </Button>
    </form>
  );
}

export function MatchReportSheet({ eventId, completed, onClose }: Props) {
  const t = useTranslations("matchReport");
  const form = useMatchReport(eventId);
  const { data, report, correcting } = form;
  const balance = data?.balance && (
    <BalanceSummary totals={data.balance} currency={data.currency} />
  );

  return (
    <BottomSheet
      title={t(correcting ? "correct" : report || completed ? "view" : "close")}
      onClose={onClose}
    >
      {form.isPending && <Loader />}
      {form.isError && <LoadFailure onRetry={() => void form.refetch()} />}
      {report && !correcting ? (
        <ReportSummary report={report} error={form.error} balance={balance}>
          {data?.canCorrect && (
            <Button
              type="button"
              variant="outline"
              className="press min-h-11 w-full"
              onClick={form.startCorrection}
            >
              {t("correct")}
            </Button>
          )}
        </ReportSummary>
      ) : (
        data &&
        !form.isError && (
          <ReportForm form={form} data={data} balance={balance} />
        )
      )}
    </BottomSheet>
  );
}
