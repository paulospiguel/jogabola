"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useId, useRef, useState } from "react";
import { createFixture } from "@/actions/fixtures.actions";
import {
  ArenaFormActions,
  ArenaInput,
  ArenaSelect,
} from "@/components/arena/form-field";
import { Loader } from "@/components/ui/loader";
import { useTeams } from "@/hooks/use-teams";
import { formatArenaDate } from "@/lib/arena-date";
import { cn } from "@/lib/utils";
import {
  clubCalendarKeys,
  type FixtureDto,
  type OpponentDto,
  type SeasonDto,
  useInvalidateClub,
  useTeamCallups,
} from "../_hooks/use-club-calendar";
import { useClubMessages } from "../_hooks/use-club-messages";
import { unwrapClubResult } from "../_utils/club-action-error";
import { CLUB_CALENDAR_TIME_ZONE } from "../_utils/club-calendar-time";
import { competitionSuggestions } from "../_utils/club-calendar-view";
import {
  FIXTURE_FIELD_ORDER,
  type FixtureFieldErrors,
  type FixtureFieldName,
  mapFixtureMutationError,
  validateFixtureForm,
} from "../_utils/fixture-form-validation";
import { useClub } from "./club-context";
import { CLUB_LINK_BUTTON_CLASS, ClubField, ClubFormAlert } from "./club-ui";
import { OpponentFormSheet } from "./opponent-form-sheet";

interface FixtureFormProps {
  seasons: SeasonDto[];
  opponents: OpponentDto[];
  fixtures: FixtureDto[];
  /** Presentation only: club admins may add an opponent inline. */
  canCreateOpponent: boolean;
}

export function FixtureForm({
  seasons,
  opponents,
  fixtures,
  canCreateOpponent,
}: FixtureFormProps) {
  const t = useTranslations("arenaClubCalendar.create");
  const messages = useClubMessages();
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const invalidate = useInvalidateClub();
  const { club } = useClub();
  const { activeTeamId } = useTeams();
  const baseId = useId();
  const ids = Object.fromEntries(
    FIXTURE_FIELD_ORDER.map(name => [name, `${baseId}-${name}`]),
  ) as Record<FixtureFieldName, string>;
  const opponentSelectRef = useRef<HTMLButtonElement | null>(null);
  const [creatingOpponent, setCreatingOpponent] = useState(false);

  const defaultTeam =
    club.fixtureTeams.find(team => team.id === activeTeamId) ??
    club.fixtureTeams[0];
  const [teamId, setTeamId] = useState(String(defaultTeam?.id ?? ""));
  const [seasonId, setSeasonId] = useState(String(seasons[0]?.id ?? ""));
  const [opponentId, setOpponentId] = useState("");
  const [competitionName, setCompetitionName] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [matchSessionId, setMatchSessionId] = useState("");
  const [errors, setErrors] = useState<FixtureFieldErrors>({});
  const [formError, setFormError] = useState("");

  const callupsQuery = useTeamCallups(teamId ? Number(teamId) : null);
  const linkedIds = new Set(
    fixtures
      .map(f => f.linkedMatchSessionId)
      .filter((id): id is number => id !== null),
  );
  const callups = (callupsQuery.data ?? []).filter(c => !linkedIds.has(c.id));
  const suggestions = competitionSuggestions(fixtures);

  function showErrors(next: FixtureFieldErrors, alert = "") {
    setErrors(next);
    setFormError(alert);
    const first = FIXTURE_FIELD_ORDER.find(name => next[name]);
    if (first) {
      requestAnimationFrame(() => document.getElementById(ids[first])?.focus());
    }
  }

  function clearError(name: FixtureFieldName) {
    if (errors[name]) setErrors(current => ({ ...current, [name]: undefined }));
  }

  const mutation = useMutation({
    mutationFn: async (input: Record<string, unknown>) =>
      unwrapClubResult(await createFixture(input)),
    onSuccess: async fixture => {
      queryClient.setQueryData(clubCalendarKeys.fixture(fixture.id), fixture);
      await invalidate(club.id);
      router.push(`/arena/club/${club.id}/fixtures/${fixture.id}`);
    },
    onError: error => {
      const mapped = mapFixtureMutationError(error, messages);
      showErrors(mapped.errors, mapped.alert);
    },
  });

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const result = validateFixtureForm(
      {
        teamId,
        seasonId,
        opponentId,
        competitionName,
        date,
        time,
        matchSessionId,
      },
      messages,
    );
    if (!result.input) {
      showErrors(result.errors, messages.error("VALIDATION_ERROR"));
      return;
    }
    setErrors({});
    setFormError("");
    mutation.mutate(result.input);
  }

  const callupHint = callupsQuery.isLoading ? (
    <output className="inline-flex items-center gap-1.5">
      <Loader className="size-3.5" />
      {t("callupLoading")}
    </output>
  ) : callupsQuery.error ? (
    t("callupError")
  ) : callups.length === 0 ? (
    t("callupEmpty")
  ) : (
    t("callupHint")
  );

  const opponentHint =
    canCreateOpponent && opponents.length === 0
      ? t("opponentEmptyHint")
      : undefined;

  const teamOptions = club.fixtureTeams.map(team => ({
    value: team.id,
    label: team.name,
  }));
  const seasonOptions = seasons.map(season => ({
    value: season.id,
    label: season.name,
  }));
  const opponentOptions = opponents.map(opponent => ({
    value: opponent.id,
    label: opponent.name,
  }));
  const callupOptions = callups.map(callup => ({
    value: callup.id,
    label: t("callupOption", {
      title: callup.title,
      date: formatArenaDate(callup.startDate, locale, {
        timeZone: CLUB_CALENDAR_TIME_ZONE,
      }),
    }),
  }));

  return (
    <>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="jb-card flex w-full min-w-0 max-w-full flex-col gap-5 p-4 md:p-6"
        aria-describedby={`${baseId}-tz`}
      >
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <ClubField id={ids.teamId} label={t("team")} error={errors.teamId}>
            <ArenaSelect
              value={teamId}
              options={teamOptions}
              onValueChange={value => {
                setTeamId(value);
                setMatchSessionId("");
                clearError("teamId");
              }}
            />
          </ClubField>

          <ClubField
            id={ids.seasonId}
            label={t("season")}
            error={errors.seasonId}
          >
            <ArenaSelect
              value={seasonId}
              options={seasonOptions}
              onValueChange={value => {
                setSeasonId(value);
                clearError("seasonId");
              }}
            />
          </ClubField>

          <ClubField
            id={ids.opponentId}
            label={t("opponent")}
            error={errors.opponentId}
            hint={opponentHint}
          >
            <div className="flex w-full min-w-0 max-w-full flex-col gap-2 sm:flex-row">
              <ArenaSelect
                ref={opponentSelectRef}
                className="min-h-11 min-w-0 sm:flex-1"
                value={opponentId}
                disabled={opponents.length === 0}
                placeholder={
                  opponents.length === 0
                    ? t("opponentEmpty")
                    : t("opponentPlaceholder")
                }
                options={opponentOptions}
                onValueChange={value => {
                  setOpponentId(value);
                  clearError("opponentId");
                }}
              />
              {canCreateOpponent && (
                <button
                  type="button"
                  onClick={() => setCreatingOpponent(true)}
                  className={cn(
                    CLUB_LINK_BUTTON_CLASS,
                    "h-11 w-full shrink-0 whitespace-nowrap rounded-arena-control border border-arena-primary/35 bg-arena-primary/8 px-3.5 text-arena-meta text-arena-primary hover:border-arena-primary/60 hover:bg-arena-primary/12 sm:w-auto",
                  )}
                >
                  <Plus size={15} strokeWidth={2.2} aria-hidden="true" />
                  {t("newOpponent")}
                </button>
              )}
            </div>
          </ClubField>

          <ClubField
            id={ids.competitionName}
            label={t("competition")}
            error={errors.competitionName}
            hint={t("competitionHint")}
          >
            <ArenaInput
              value={competitionName}
              maxLength={80}
              suggestions={suggestions}
              placeholder={t("competitionPlaceholder")}
              onChange={event => {
                setCompetitionName(event.target.value);
                clearError("competitionName");
              }}
            />
          </ClubField>

          <ClubField
            id={ids.startsAt}
            label={t("date")}
            error={errors.startsAt}
          >
            <ArenaInput
              type="date"
              value={date}
              onChange={event => {
                setDate(event.target.value);
                clearError("startsAt");
              }}
            />
          </ClubField>

          <ClubField
            id={ids.time}
            label={t("time")}
            error={errors.time}
            describedBy={errors.time ? undefined : `${baseId}-tz`}
          >
            <ArenaInput
              type="time"
              step={300}
              value={time}
              onChange={event => {
                setTime(event.target.value);
                clearError("time");
              }}
            />
          </ClubField>
        </div>

        <ClubField
          id={ids.matchSessionId}
          label={t("callup")}
          optional
          error={errors.matchSessionId}
          hint={callupHint}
        >
          <ArenaSelect
            value={matchSessionId}
            disabled={callupsQuery.isLoading}
            emptyOptionLabel={t("callupNone")}
            options={callupOptions}
            onValueChange={value => {
              setMatchSessionId(value);
              clearError("matchSessionId");
            }}
          />
        </ClubField>

        <p
          id={`${baseId}-tz`}
          className="break-words px-0.5 text-arena-meta text-arena-text-muted"
        >
          {t("timeZoneNote", { zone: CLUB_CALENDAR_TIME_ZONE })}
        </p>

        <ClubFormAlert message={formError} />

        <ArenaFormActions
          cancelLabel={t("cancel")}
          submitLabel={t("submit")}
          submittingLabel={t("submitting")}
          isSubmitting={mutation.isPending}
          onCancel={() => router.push(`/arena/club/${club.id}/calendar`)}
        />
      </form>
      {creatingOpponent && (
        <OpponentFormSheet
          clubId={club.id}
          opponent={null}
          onSaved={created => {
            setOpponentId(String(created.id));
            clearError("opponentId");
            // Focus returns to the trigger on close; then move it to the
            // select that now shows the new opponent.
            requestAnimationFrame(() => opponentSelectRef.current?.focus());
          }}
          onClose={() => setCreatingOpponent(false)}
        />
      )}
    </>
  );
}
