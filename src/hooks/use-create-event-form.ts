"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { createEvent } from "@/actions/match-sessions.actions";
import type { SetFormField } from "@/components/arena/create-event-form-types";
import { useEventDraft } from "@/hooks/use-event-draft";
import { useTeamSquad } from "@/hooks/use-squad";
import type { CallupFixture } from "@/lib/event-creation";
import { creationInput, feeInCents, validSchedule } from "@/lib/event-creation";

interface Options {
  fixture?: CallupFixture;
  teamId: number;
  userId: string;
  onCreated?: () => void;
  onCreateError?: () => void;
  onRosterChanged: () => void;
}

export function useCreateEventForm({
  teamId,
  userId,
  fixture,
  onCreated,
  onCreateError,
  onRosterChanged,
}: Options) {
  const language = useLocale();
  const t = useTranslations("arenaCreateEvent");
  const c = useTranslations("callups");
  const {
    players,
    isLoading,
    isFetching,
    error: rosterError,
    refetch,
  } = useTeamSquad(teamId, true);
  const { draft, setDraft, resumed, clearDraft } = useEventDraft(
    userId,
    teamId,
    fixture,
  );
  const { form, fee: inputFee } = draft;
  const [searchQuery, setSearchQuery] = useState("");
  const lock = useRef(false);
  const [sending, setSending] = useState(false);
  const [created, setCreated] = useState<{
    id: number;
    count: number;
    title: string;
  }>();
  const [error, setError] = useState<string | null>(null);
  const rosterPlayers = useMemo(
    () => players.filter(p => p.status !== "refused" && p.canInvite !== false),
    [players],
  );
  const selectedPlayerIds =
    draft.selected ?? rosterPlayers.map(player => player.id);
  const filteredPlayers = rosterPlayers.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );
  const missing = selectedPlayerIds.some(
    id => !rosterPlayers.some(player => player.id === id),
  );
  const set: SetFormField = (key, value) =>
    setDraft(prev => ({ ...prev, form: { ...prev.form, [key]: value } }));
  const scheduleValid = validSchedule(form);
  const canAdvance =
    !!form.title.trim() &&
    !!form.location.trim() &&
    scheduleValid &&
    !isLoading &&
    !isFetching &&
    !rosterError &&
    !missing &&
    feeInCents(inputFee) !== null;
  function handleFeeChange(e: React.ChangeEvent<HTMLInputElement>) {
    const fee = e.target.value;
    setDraft(prev => ({
      ...prev,
      fee,
      form: { ...prev.form, priceCents: feeInCents(fee) ?? 0 },
    }));
  }
  function handleFeeBlur() {
    const cents = feeInCents(inputFee);
    if (cents === null) return;
    setDraft(prev => ({
      ...prev,
      fee: cents
        ? `${new Intl.NumberFormat(language === "pt" ? "pt-PT" : language, { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false }).format(cents / 100)} €`
        : "",
    }));
  }
  function choose(selected: string[]) {
    setDraft(prev => ({ ...prev, selected }));
  }
  function reconcile() {
    choose(
      rosterPlayers
        .filter(p => selectedPlayerIds.includes(p.id))
        .map(p => p.id),
    );
    onRosterChanged();
  }

  async function handleSend() {
    if (lock.current || created || !canAdvance) return;
    const input = creationInput(
      form,
      teamId,
      selectedPlayerIds,
      draft.requestId,
      fixture?.id,
    );
    if (!input) {
      setError(c("future"));
      return;
    }
    lock.current = true;
    setSending(true);
    setError(null);
    try {
      const result = await createEvent(input);
      if (result.success) {
        setCreated({
          id: result.data.id,
          title: result.data.title,
          count: selectedPlayerIds.length,
        });
        clearDraft();
        onCreated?.();
        return;
      }
      const code = result.error.code;
      onCreateError?.();
      if (code === "ROSTER_CHANGED") {
        const next = await refetch();
        if (next.isSuccess)
          choose(
            selectedPlayerIds.filter(id =>
              next.data.some(
                p =>
                  p.id === id &&
                  p.status !== "refused" &&
                  p.canInvite !== false,
              ),
            ),
          );
        setSearchQuery("");
        onRosterChanged();
        return;
      }
      setError(
        code === "REQUEST_CHANGED"
          ? c("attemptChanged")
          : t.has(`errors.${code}`)
            ? t(`errors.${code}`)
            : t("error"),
      );
    } catch {
      onCreateError?.();
      setError(c("creationUncertain"));
    } finally {
      lock.current = false;
      setSending(false);
    }
  }

  return {
    form,
    set,
    resumed,
    clearDraft,
    searchQuery,
    setSearchQuery,
    isLoading,
    isFetching,
    rosterError,
    refetch,
    rosterPlayers,
    filteredPlayers,
    scheduleValid,
    inputFee,
    feeInvalid: feeInCents(inputFee) === null,
    handleFeeChange,
    handleFeeBlur,
    handleFeeFocus: () => {
      if (inputFee.endsWith("€"))
        setDraft(prev => ({ ...prev, fee: prev.fee.slice(0, -1).trimEnd() }));
    },
    sending,
    created,
    canAdvance,
    error,
    clearError: () => setError(null),
    selectedPlayerIds,
    needsReconciliation: missing && !isFetching && !rosterError,
    reconcile,
    handleSend,
    togglePlayer: (id: string) =>
      choose(
        selectedPlayerIds.includes(id)
          ? selectedPlayerIds.filter(item => item !== id)
          : [...selectedPlayerIds, id],
      ),
    selectAllPlayers: () => choose(rosterPlayers.map(p => p.id)),
    clearAllPlayers: () => choose([]),
  };
}
