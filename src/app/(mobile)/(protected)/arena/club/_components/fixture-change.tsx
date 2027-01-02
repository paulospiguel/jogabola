"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { type FormEvent, useState } from "react";
import { changeFixture } from "@/actions/fixtures.actions";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { Cta } from "@/components/arena/cta";
import { ArenaField, ArenaInput } from "@/components/arena/form-field";
import type { ChangeFixtureInput } from "@/schemas/club-calendar.schema";
import {
  clubCalendarKeys,
  type FixtureDto,
  useClubOpponents,
  useInvalidateClub,
} from "../_hooks/use-club-calendar";
import { useClubMessages } from "../_hooks/use-club-messages";
import { clubErrorCode, unwrapClubResult } from "../_utils/club-action-error";
import {
  zonedInputValues,
  zonedWallTimeToUtc,
} from "../_utils/club-calendar-time";
import { ClubFormAlert } from "./club-ui";
import { ConfirmSheet } from "./confirm-sheet";

export function FixtureChange({ fixture }: { fixture: FixtureDto }) {
  const t = useTranslations("arenaClubCalendar.change");
  const messages = useClubMessages();
  const queryClient = useQueryClient();
  const invalidate = useInvalidateClub();
  const [dialog, setDialog] = useState<{
    action: "edit" | "cancel";
    baseline: FixtureDto;
  } | null>(null);
  const mutation = useMutation({
    mutationFn: async (input: ChangeFixtureInput) =>
      unwrapClubResult(await changeFixture(input)),
    onSuccess: async updated => {
      queryClient.setQueryData(clubCalendarKeys.fixture(updated.id), updated);
      if (updated.linkedMatchSessionId)
        await queryClient.invalidateQueries({
          queryKey: clubCalendarKeys.callup(updated.linkedMatchSessionId),
        });
      await invalidate(updated.clubId);
      setDialog(null);
    },
    onError: error => {
      if (clubErrorCode(error) === "FIXTURE_CHANGED")
        void queryClient.invalidateQueries({
          queryKey: clubCalendarKeys.fixture(fixture.id),
        });
    },
  });
  const problem = mutation.error
    ? messages.error(clubErrorCode(mutation.error))
    : "";
  const close = () => {
    if (mutation.isPending) return;
    mutation.reset();
    setDialog(null);
  };
  const scope = {
    fixtureId: fixture.id,
    version: dialog?.baseline.version ?? fixture.version,
  };
  if (fixture.cancelledAt) {
    return (
      <output className="font-semibold text-arena-danger">
        {t("cancelled")}
      </output>
    );
  }
  if (!fixture.canManage) return null;

  return (
    <div className="flex flex-wrap gap-2">
      <Cta
        size="md"
        variant="secondary"
        onClick={() => setDialog({ action: "edit", baseline: fixture })}
      >
        {t("edit")}
      </Cta>
      <Cta
        size="md"
        variant="secondary"
        onClick={() => setDialog({ action: "cancel", baseline: fixture })}
      >
        {t("cancel")}
      </Cta>
      {dialog?.action === "edit" && (
        <FixtureEditSheet
          fixture={dialog.baseline}
          conflict={dialog.baseline.version !== fixture.version}
          isPending={mutation.isPending}
          problem={problem}
          onClose={close}
          onSubmit={data =>
            mutation.mutate({ ...scope, ...data, action: "edit" })
          }
        />
      )}
      {dialog?.action === "cancel" && (
        <ConfirmSheet
          title={t("cancel")}
          description={t(
            fixture.linkedMatchSessionId ? "cancelLinked" : "cancelBody",
          )}
          confirmLabel={t("cancel")}
          pendingLabel={t("saving")}
          cancelLabel={t("back")}
          isPending={mutation.isPending}
          errorMessage={problem}
          onConfirm={() => mutation.mutate({ ...scope, action: "cancel" })}
          onClose={close}
        />
      )}
    </div>
  );
}

function FixtureEditSheet({
  fixture,
  isPending,
  conflict,
  problem,
  onClose,
  onSubmit,
}: {
  fixture: FixtureDto;
  isPending: boolean;
  conflict: boolean;
  problem: string;
  onClose: () => void;
  onSubmit: (data: {
    opponentId: number;
    competitionName: string;
    startsAt: string;
  }) => void;
}) {
  const t = useTranslations("arenaClubCalendar.change");
  const opponents = useClubOpponents(fixture.clubId);
  const [invalidTime, setInvalidTime] = useState(false);
  const { date, time } = zonedInputValues(fixture.startsAt);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (conflict || isPending) return;
    const form = new FormData(event.currentTarget);
    const startsAt = zonedWallTimeToUtc(
      String(form.get("date")),
      String(form.get("time")),
    );
    setInvalidTime(!startsAt);
    if (!startsAt) return;
    onSubmit({
      startsAt: startsAt.toISOString(),
      opponentId: Number(form.get("opponent")),
      competitionName: String(form.get("competition")),
    });
  }

  return (
    <BottomSheet title={t("edit")} onClose={onClose}>
      <form className="flex flex-col gap-3" onSubmit={submit}>
        <label className="flex flex-col gap-1 font-semibold">
          {t("opponent")}
          <select
            name="opponent"
            defaultValue={fixture.opponent.id}
            className="min-h-11 rounded-arena-control border border-arena-border bg-arena-surface px-3 text-arena-text"
          >
            <option value={fixture.opponent.id}>{fixture.opponent.name}</option>
            {(opponents.data ?? [])
              .filter(opponent => opponent.id !== fixture.opponent.id)
              .map(opponent => (
                <option key={opponent.id} value={opponent.id}>
                  {opponent.name}
                </option>
              ))}
          </select>
        </label>
        <ArenaField label={t("competition")}>
          <ArenaInput
            name="competition"
            required
            minLength={2}
            maxLength={80}
            defaultValue={fixture.competitionName}
          />
        </ArenaField>
        <div className="grid grid-cols-2 gap-3">
          <ArenaField label={t("date")}>
            <ArenaInput type="date" name="date" required defaultValue={date} />
          </ArenaField>
          <ArenaField label={t("time")}>
            <ArenaInput type="time" name="time" required defaultValue={time} />
          </ArenaField>
        </div>
        {fixture.linkedMatchSessionId && (
          <p className="text-arena-text-sec">{t("editLinked")}</p>
        )}
        <ClubFormAlert message={invalidTime ? t("invalidTime") : problem} />
        <Cta type="submit" size="md" loading={isPending} disabled={conflict}>
          {t(isPending ? "saving" : "save")}
        </Cta>
      </form>
    </BottomSheet>
  );
}
