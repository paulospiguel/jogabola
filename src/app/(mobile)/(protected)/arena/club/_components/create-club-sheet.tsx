"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useId, useRef, useState } from "react";
import { attachTeamToClub, createClubWithTeam } from "@/actions/clubs.actions";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import {
  ARENA_CONTROL_CLASS,
  ArenaFormActions,
  ArenaInput,
} from "@/components/arena/form-field";
import { currentFootballSeason } from "@/lib/club-season";
import { useInvalidateClub } from "../_hooks/use-club-calendar";
import { useClubMessages } from "../_hooks/use-club-messages";
import {
  clubErrorCode,
  firstFieldError,
  unwrapClubResult,
} from "../_utils/club-action-error";
import { ClubField, ClubFormAlert } from "./club-ui";

const NAME_MIN = 2;
const NAME_MAX = 80;

interface CreateClubSheetProps {
  teamId: number;
  teamName: string;
  onClose: () => void;
  setup?: {
    accountId: string;
    destinations: readonly { id: number; name: string }[];
  };
}

export function CreateClubSheet({
  teamId,
  teamName,
  setup,
  onClose,
}: CreateClubSheetProps) {
  const t = useTranslations("arenaClubCalendar.createClub");
  const start = useTranslations("managementStart");
  const entry = useTranslations("entry");
  const cache = useQueryClient();
  const lock = useRef(false);
  const targetId = useId();
  const [target, setTarget] = useState("");
  const destination = setup?.destinations.find(
    club => String(club.id) === target,
  );
  const messages = useClubMessages();
  const router = useRouter();
  const invalidate = useInvalidateClub();
  const nameId = useId();
  const nameRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState(teamName);
  const [localError, setLocalError] = useState<string | undefined>();

  const mutation = useMutation({
    mutationFn: async (clubName: string) => {
      const expectedAccountId = setup?.accountId;
      if (destination) {
        return unwrapClubResult(
          await attachTeamToClub({
            clubId: destination.id,
            teamId,
            expectedAccountId,
          }),
        ).clubId;
      }
      return unwrapClubResult(
        await createClubWithTeam({ name: clubName, teamId, expectedAccountId }),
      ).club.id;
    },
    onError: () => {
      lock.current = false;
    },
    onSuccess: async clubId => {
      await Promise.allSettled([
        invalidate(),
        cache.invalidateQueries({ queryKey: ["dashboard", "teams"] }),
      ]);
      const url = `/arena/club/${clubId}`;
      if (setup) router.replace(url);
      else router.push(url);
      router.refresh();
    },
  });
  const close = () => {
    if (!lock.current) onClose();
  };

  const code = clubErrorCode(mutation.error);
  const sessionChanged = code === "UNAUTHORIZED" && !!setup;
  const nameError =
    localError ??
    messages.field(firstFieldError(mutation.error, "name")) ??
    undefined;
  const formError = sessionChanged
    ? entry("sessionChanged")
    : code && !nameError
      ? messages.error(code)
      : "";

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (sessionChanged) {
      window.location.reload();
      return;
    }
    if (lock.current || (target && !destination)) return;
    const trimmed = name.trim();
    if (
      !destination &&
      (trimmed.length < NAME_MIN || trimmed.length > NAME_MAX)
    ) {
      setLocalError(
        messages.field(
          trimmed.length < NAME_MIN
            ? "VALIDATION_CLUB_CALENDAR_NAME_TOO_SHORT"
            : "VALIDATION_CLUB_CALENDAR_NAME_TOO_LONG",
        ),
      );
      return;
    }
    setLocalError(undefined);
    lock.current = true;
    mutation.mutate(trimmed);
  }

  return (
    <BottomSheet
      onClose={close}
      hideClose={mutation.isPending}
      initialFocusRef={setup ? undefined : nameRef}
      title={setup ? start("confirm") : t("title")}
    >
      <form
        className="flex min-w-0 flex-col gap-4 overflow-y-auto px-1 py-1 [overflow-wrap:anywhere]"
        onSubmit={handleSubmit}
        noValidate
      >
        {setup && (setup.destinations.length > 0 || target) && (
          <label
            htmlFor={targetId}
            className="grid min-w-0 grid-cols-1 gap-1.5 text-sm font-bold text-arena-text"
          >
            {start("destination")}
            <select
              id={targetId}
              className={ARENA_CONTROL_CLASS}
              value={target}
              disabled={mutation.isPending || sessionChanged}
              onChange={event => {
                setTarget(event.target.value);
                setLocalError(undefined);
                mutation.reset();
              }}
            >
              <option value="">{t("title")}</option>
              {target && !destination && (
                <option value={target} disabled>
                  {start("unavailable")}
                </option>
              )}
              {setup.destinations.map(club => (
                <option key={club.id} value={club.id}>
                  {club.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {target ? (
          <p
            className="text-sm leading-5 text-arena-text [overflow-wrap:anywhere]"
            aria-live="polite"
          >
            {destination
              ? start("attachDetail", {
                  team: teamName,
                  club: destination.name,
                })
              : start("unavailable")}
          </p>
        ) : (
          <>
            <p className="text-sm leading-5 text-arena-text-sec [overflow-wrap:anywhere]">
              {t("description", { team: teamName })}
            </p>
            <p className="rounded-[10px] border border-arena-border bg-arena-surface px-3 py-2 text-xs leading-5 text-arena-text-sec">
              {t("seasonNote", { season: currentFootballSeason().name })}
            </p>
            <ClubField
              id={nameId}
              label={t("nameLabel")}
              error={nameError}
              hint={t("nameHint")}
            >
              <ArenaInput
                value={name}
                disabled={mutation.isPending || sessionChanged}
                maxLength={NAME_MAX}
                autoComplete="organization"
                ref={nameRef}
                onChange={event => {
                  setName(event.target.value);
                  setLocalError(undefined);
                  if (nameError) mutation.reset();
                }}
              />
            </ClubField>
          </>
        )}
        {setup && (
          <p className="text-xs leading-5 text-arena-text-sec">
            {start("keep")}
          </p>
        )}
        <ClubFormAlert message={formError} />
        <fieldset
          disabled={mutation.isPending}
          className="min-w-0 disabled:[&_button]:cursor-wait disabled:[&_button]:opacity-65"
        >
          <ArenaFormActions
            layout="sheet"
            className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,7.25rem),1fr))] [&>button]:min-w-0 [&>button]:px-2 [&>button]:py-1"
            cancelLabel={setup ? start("later") : t("cancel")}
            submitDisabled={!!target && !destination}
            submitLabel={
              sessionChanged
                ? entry("refresh")
                : target
                  ? start("attach")
                  : t("submit")
            }
            submittingLabel={target ? start("attaching") : t("submitting")}
            isSubmitting={mutation.isPending}
            onCancel={close}
          />
        </fieldset>
      </form>
    </BottomSheet>
  );
}
