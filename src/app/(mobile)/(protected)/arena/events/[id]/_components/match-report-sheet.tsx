"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { type FormEvent, useState } from "react";
import {
  closeMatchReport,
  getMatchReport,
} from "@/actions/match-reports.actions";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Loader } from "@/components/ui/loader";
import { resolvePaymentIntlLocale } from "@/lib/payment-status";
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

export function MatchReportSheet({ eventId, completed, onClose }: Props) {
  const t = useTranslations("matchReport");
  const common = useTranslations("common");
  const locale = resolvePaymentIntlLocale(useLocale());
  const router = useRouter();
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState<Record<string, Presence>>({});
  const [goalsFor, setGoalsFor] = useState("");
  const [goalsAgainst, setGoalsAgainst] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<
    "score" | "scorers" | "rosterChanged" | "reportChanged" | "failed"
  >();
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
  const players = correcting
    ? (report?.participants ?? []).map(({ id, name }) => ({
        key: `participant:${id}`,
        name,
        confirmed: false,
      }))
    : (data?.players ?? []);
  const confirmed = players.filter(player => player.confirmed);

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

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data || saving) return;
    if (!training && (!goalsFor.length || !goalsAgainst.length)) {
      setError("score");
      return;
    }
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
      if (result.success || result.error.code === "REPORT_ALREADY_CLOSED") {
        await queryClient.invalidateQueries({ queryKey: ["event", eventId] });
        await queryClient.invalidateQueries({ queryKey: ["events"] });
        setVersion(undefined);
        router.refresh();
        return;
      }
      if (result.error.code === "REPORT_CHANGED") {
        await refetch();
        setVersion(undefined);
        setError("reportChanged");
        return;
      }
      if (result.error.code === "ROSTER_CHANGED") {
        setPicked({});
        await refetch();
        setError("rosterChanged");
      } else {
        setError(
          result.error.code === "INVALID_SCORERS"
            ? "scorers"
            : result.error.code === "INVALID_SCORE"
              ? "score"
              : "failed",
        );
      }
    } catch {
      setError("failed");
    } finally {
      setSaving(false);
    }
  }

  const inputStyle =
    "min-h-11 w-full rounded-arena-control border border-arena-border bg-arena-bg px-3 text-arena-body text-arena-text";
  const totals = data?.balance;
  const currency = data?.currency ?? "EUR";
  const balance = totals && (
    <dl className="grid grid-cols-2 gap-3 rounded-arena-card border border-arena-border p-3 text-arena-meta">
      {(["received", "outstanding"] as const).map(key => (
        <div key={key}>
          <dt className="text-arena-text-sec">{t(key)}</dt>
          <dd className="font-bold tabular-nums text-arena-text">
            {new Intl.NumberFormat(locale, {
              style: "currency",
              currency,
            }).format(totals[key] / 100)}
          </dd>
        </div>
      ))}
    </dl>
  );

  return (
    <BottomSheet
      title={t(correcting ? "correct" : report || completed ? "view" : "close")}
      onClose={onClose}
    >
      {isPending && <Loader />}
      {isError && (
        <>
          <p role="alert" className="mb-3 text-arena-danger">
            {t("failed")}
          </p>
          <Button
            type="button"
            className="press"
            onClick={() => void refetch()}
          >
            {common("retry")}
          </Button>
        </>
      )}
      {report && !correcting ? (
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
          {data?.canCorrect && (
            <Button
              type="button"
              variant="outline"
              className="press min-h-11 w-full"
              onClick={startCorrection}
            >
              {t("correct")}
            </Button>
          )}
        </div>
      ) : (
        data &&
        !isError && (
          <form
            onSubmit={submit}
            className="max-h-[65dvh] space-y-4 overflow-y-auto"
          >
            {!training && (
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
                    onChange={event => setGoalsFor(event.currentTarget.value)}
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
                    onChange={event =>
                      setGoalsAgainst(event.currentTarget.value)
                    }
                  />
                </label>
              </fieldset>
            )}
            {balance}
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
                      disabled={saving}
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
                    {players.map(player => {
                      const value = picked[player.key] ?? unknown;
                      const name = player.name ?? t("player");
                      return (
                        <fieldset key={player.key} className="space-y-2 py-2">
                          <legend className="pt-2 text-arena-meta font-bold">
                            {name}
                          </legend>
                          <div className="grid grid-cols-3 gap-1">
                            {statuses.map(status => (
                              <button
                                key={status}
                                type="button"
                                aria-pressed={status === value.status}
                                disabled={saving}
                                onClick={() =>
                                  setPicked(prev => ({
                                    ...prev,
                                    [player.key]: {
                                      status,
                                      goals:
                                        status === "present" ? value.goals : 0,
                                    },
                                  }))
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
                          {!training && value.status === "present" && (
                            <label className="flex items-center justify-between gap-2 text-arena-meta">
                              {t("playerGoals", { name })}
                              <input
                                type="number"
                                min={0}
                                max={999}
                                className={cn(inputStyle, "max-w-24")}
                                value={value.goals}
                                onChange={event => {
                                  const goals = Number(
                                    event.currentTarget.value,
                                  );
                                  setPicked(prev => ({
                                    ...prev,
                                    [player.key]: { status: "present", goals },
                                  }));
                                }}
                              />
                            </label>
                          )}
                        </fieldset>
                      );
                    })}
                  </div>
                </>
              ) : (
                <p className="text-arena-meta text-arena-text-sec">
                  {t("noPlayers")}
                </p>
              )}
            </div>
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
        )
      )}
    </BottomSheet>
  );
}
