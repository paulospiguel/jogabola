"use client";

import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Link2, Plus, TriangleAlert } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { CreateTeamSheet } from "@/components/arena/create-team-sheet";
import { Cta } from "@/components/arena/cta";
import type { TeamSummary } from "@/db/queries/club-calendar";
import { useTeams } from "@/hooks/use-teams";
import {
  useAttachableTeams,
  useInvalidateClub,
} from "../_hooks/use-club-calendar";
import { useClubMessages } from "../_hooks/use-club-messages";
import { attachWithConfirmation } from "../_utils/attach-with-confirmation";
import { clubErrorCode } from "../_utils/club-action-error";
import { useClub } from "./club-context";
import { ClubQueryProblem, ClubSkeletonRows } from "./club-ui";

// The header can resolve the shared plan query before a streamed page hydrates.
const subscribe = () => () => {};

type Pick = { teams: TeamSummary[]; created?: boolean };
type Outcome = TeamSummary & { error: string | null };

function AttachSheet({ pick, onClose }: { pick: Pick; onClose: () => void }) {
  const t = useTranslations("clubWorkspace");
  const start = useTranslations("managementStart");
  const { accountId, club } = useClub();
  const messages = useClubMessages();
  const invalidate = useInvalidateClub();
  const cache = useQueryClient();
  const router = useRouter();
  const [selected, setSelected] = useState<number[]>([]);
  const [outcomes, setOutcomes] = useState<Outcome[] | null>(null);
  const [pending, setPending] = useState(false);
  const lock = useRef(false);
  const chosen = pick.created
    ? pick.teams
    : pick.teams.filter(x => selected.includes(x.id));
  const close = () => {
    if (!lock.current) onClose();
  };
  async function submit() {
    if (lock.current || !chosen.length || outcomes) return;
    lock.current = true;
    setPending(true);
    const results: Outcome[] = [];
    for (const team of chosen) {
      try {
        const result = await attachWithConfirmation({
          clubId: club.id,
          teamId: team.id,
          expectedAccountId: accountId,
        });
        results.push({
          ...team,
          error: result.success ? null : messages.error(result.error.code),
        });
      } catch {
        results.push({ ...team, error: t("uncertain") });
      }
    }
    await Promise.allSettled([
      invalidate(),
      cache.invalidateQueries({ queryKey: ["dashboard", "teams"] }),
    ]);
    setOutcomes(results);
    lock.current = false;
    setPending(false);
    router.refresh();
  }
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (outcomes) resultRef.current?.focus({ preventScroll: true });
  }, [outcomes]);
  const failed = outcomes?.some(item => item.error);
  return (
    <BottomSheet
      scrollHeader
      hideClose={pending}
      closeOnOutsideClick={!pending}
      title={
        outcomes ? t("result") : pick.created ? start("confirm") : t("attach")
      }
      onClose={close}
    >
      {outcomes ? (
        <div
          className="min-h-0 overflow-y-auto space-y-4 p-1 pb-3"
          ref={resultRef}
          tabIndex={-1}
          aria-live="polite"
        >
          <p className="wrap-anywhere text-arena-body font-bold">{club.name}</p>
          <ul className="space-y-3">
            {outcomes.map(team => (
              <li
                key={team.id}
                className="flex items-start gap-3 text-arena-body"
              >
                {team.error ? (
                  <TriangleAlert
                    className="shrink-0 text-arena-warning"
                    size={18}
                    aria-hidden
                  />
                ) : (
                  <CheckCircle2
                    size={18}
                    className="shrink-0 text-arena-primary"
                    aria-hidden
                  />
                )}
                <div className="min-w-0 wrap-anywhere">
                  <strong>{team.name}</strong>
                  <p className="text-arena-text-sec">
                    {team.error ?? t("joined")}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          {failed && (
            <p className="text-arena-body text-arena-text-sec">{t("resume")}</p>
          )}
          <Cta className="btn-press min-h-11 w-full" onClick={close}>
            {t("done")}
          </Cta>
        </div>
      ) : (
        <div className="min-h-0 overflow-y-auto space-y-4 p-1 pb-3">
          <p className="text-arena-body font-bold wrap-anywhere">
            {pick.created
              ? t("created", { team: pick.teams[0].name, club: club.name })
              : t("pick", { club: club.name })}
          </p>
          {!pick.created && (
            <ul className="divide-y divide-arena-border">
              {pick.teams.map(team => (
                <li key={team.id}>
                  <label className="press flex min-h-14 cursor-pointer items-center gap-3 py-2 text-arena-body font-bold">
                    <input
                      type="checkbox"
                      className="jb-check size-5 shrink-0 focus-visible:outline-2 focus-visible:outline-arena-primary"
                      disabled={pending}
                      checked={selected.includes(team.id)}
                      onChange={event =>
                        setSelected(
                          event.target.checked
                            ? [...selected, team.id]
                            : selected.filter(id => id !== team.id),
                        )
                      }
                    />
                    <span className="min-w-0 wrap-anywhere">{team.name}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          <p className="text-arena-meta leading-relaxed text-arena-text-sec">
            {t("keep")}
          </p>
          <Cta
            className="btn-press h-auto min-h-11 w-full whitespace-normal py-3"
            loading={pending}
            disabled={!chosen.length || pending}
            onClick={submit}
          >
            {pending
              ? start("attaching")
              : pick.created
                ? start("attach")
                : t("confirm", { count: chosen.length })}
          </Cta>
          <Cta
            variant="secondary"
            className="btn-press min-h-11 w-full"
            disabled={pending}
            onClick={close}
          >
            {start("later")}
          </Cta>
        </div>
      )}
    </BottomSheet>
  );
}

export function ClubTeamActions({
  afterCreation = false,
}: {
  afterCreation?: boolean;
}) {
  const t = useTranslations("clubWorkspace");
  const start = useTranslations("managementStart");
  const state = useTranslations("arenaClubCalendar.states");
  const { club, isAdmin, accountId } = useClub();
  const pathname = usePathname();
  const params = useSearchParams();
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const offer = afterCreation && params.get("setup") === "teams";
  const allowed = isAdmin && !club.archivedAt && (!afterCreation || offer);
  const free = useAttachableTeams(allowed);
  const { canCreateTeam, isPlanLoading, planError, refetchPlan } = useTeams();
  const [creating, setCreating] = useState(false);
  const [pick, setPick] = useState<Pick | null>(null);
  const prompted = useRef(false);
  useEffect(() => {
    if (
      !allowed ||
      !offer ||
      prompted.current ||
      !free.isSuccess ||
      free.isFetching
    )
      return;
    prompted.current = true;
    if (free.data.length) setPick({ teams: free.data });
    const next = new URLSearchParams(params.toString());
    next.delete("setup");
    window.history.replaceState(
      null,
      "",
      pathname + (next.size ? `?${next.toString()}` : ""),
    );
  }, [
    allowed,
    offer,
    free.isFetching,
    free.isSuccess,
    free.data,
    params,
    pathname,
  ]);
  if (!isAdmin || club.archivedAt || (!allowed && !pick)) return null;
  const teams = free.data ?? [];
  const close = () => setPick(null);
  const dialog = pick ? (
    <AttachSheet pick={pick} onClose={close} />
  ) : creating ? (
    <CreateTeamSheet
      expectedAccountId={accountId}
      onClose={() => setCreating(false)}
      onCreated={team => {
        setCreating(false);
        setPick({ created: true, teams: [team] });
        void free.refetch();
      }}
    />
  ) : null;
  const retry = free.isError ? (
    <ClubQueryProblem
      retryLabel={t("retryFree")}
      code={clubErrorCode(free.error)}
      onRetry={() => void free.refetch()}
      isRetrying={free.isFetching}
    />
  ) : null;
  if (afterCreation) return dialog ?? retry;
  return (
    <section className="jb-card min-w-0 space-y-3 p-4 sm:p-5">
      {dialog}
      <h2 className="jb-section-label !pt-0">{t("add")}</h2>
      {retry ??
        (free.isLoading ? (
          <ClubSkeletonRows rows={1} />
        ) : teams.length ? (
          <Cta
            className="btn-press h-auto min-h-11 w-full whitespace-normal py-3"
            onClick={() => setPick({ teams })}
          >
            <Link2 size={18} aria-hidden />
            {t("attach")}
          </Cta>
        ) : (
          <p className="text-arena-body text-arena-text-sec">{t("noFree")}</p>
        ))}
      {hydrated &&
        !isPlanLoading &&
        (planError ? (
          <button
            className="press min-h-11 text-arena-body font-bold"
            type="button"
            onClick={() => void refetchPlan()}
          >
            {start("loadError")} {state("retry")}
          </button>
        ) : canCreateTeam ? (
          <>
            <Cta
              variant="secondary"
              className="btn-press h-auto min-h-11 w-full whitespace-normal py-3"
              onClick={() => setCreating(true)}
            >
              <Plus size={18} aria-hidden />
              {start("create")}
            </Cta>
            <p className="text-arena-meta leading-relaxed text-arena-text-sec wrap-anywhere">
              {t("twoSteps", { club: club.name })}
            </p>
          </>
        ) : (
          <p className="text-arena-meta text-arena-text-sec">{t("quota")}</p>
        ))}
    </section>
  );
}
