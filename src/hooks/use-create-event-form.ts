"use client";

import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { createEvent, updateEvent } from "@/actions/match-sessions.actions";
import type { CreateEventFormState } from "@/components/arena/create-event-form-types";
import { useSquad } from "@/hooks/use-squad";
import { useTeamPaymentSettings } from "@/hooks/use-team-payment-settings";
import { useTeams } from "@/hooks/use-teams";
import {
  generateRecurringOccurrences,
  validateEventRange,
} from "@/lib/event-recurrence";
import { markPasskeyPromptEligible } from "@/lib/passkey-prompt";
import { canManagePayments } from "@/lib/staff-ui";

interface UseCreateEventFormOptions {
  teamId?: number;
  onCreated?: () => void;
  eventToEdit?: {
    id: number;
    title: string;
    coverImageUrl?: string | null;
    type: string;
    location: string;
    startDate: Date | string;
    status: string;
    recurrence: string;
    teamId: number;
    maxParticipants?: string | null;
    priceCents?: number;
    paymentRequired?: boolean;
    paymentDeadlineHours?: number | null;
    rosterOnly?: boolean;
    mbwayEnabled?: boolean;
    mbwayPhone?: string;
    transferRequiresProof?: boolean;
  };
}

export function useCreateEventForm({
  teamId,
  onCreated,
  eventToEdit,
}: UseCreateEventFormOptions) {
  const t = useTranslations("arenaCreateEvent");
  const {
    players,
    isLoading,
    error: rosterError,
    refetch,
    activeTeamId,
  } = useSquad();
  const { settings } = useTeamPaymentSettings(teamId);
  const { myTeams } = useTeams();
  const paymentTeamId = eventToEdit?.teamId ?? teamId;
  // Only the owner or payments.manage staff write team payment settings.
  const canEditPaymentSettings = canManagePayments(
    myTeams.find(team => team.id === paymentTeamId) ?? null,
  );

  function defaultDate() {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(18, 0, 0, 0);
    return d;
  }

  const [form, setForm] = useState<CreateEventFormState>(() => {
    if (eventToEdit) {
      return {
        type:
          eventToEdit.type === "training" ||
          eventToEdit.type === "game" ||
          eventToEdit.type === "challenge"
            ? eventToEdit.type
            : "game",
        title: eventToEdit.title,
        coverImageUrl: eventToEdit.coverImageUrl ?? null,
        location: eventToEdit.location,
        startDate:
          typeof eventToEdit.startDate === "string"
            ? new Date(eventToEdit.startDate)
            : eventToEdit.startDate,
        maxPlayers: eventToEdit.maxParticipants || "14",
        scheduleType: "fixed",
        endDate: null,
        recurrenceEndDate: null,
        recurrence:
          eventToEdit.recurrence === "weekly" ||
          eventToEdit.recurrence === "monthly"
            ? eventToEdit.recurrence
            : "once",
        priceCents: eventToEdit.priceCents || 0,
        paymentRequired: eventToEdit.paymentRequired || false,
        paymentDeadlineHours:
          eventToEdit.paymentDeadlineHours?.toString() || "",
        rosterOnly: eventToEdit.rosterOnly || false,
        rosterPriorityHours: 0,
        mbwayEnabled: eventToEdit.mbwayEnabled || false,
        mbwayPhone: eventToEdit.mbwayPhone || "",
        transferRequiresProof: eventToEdit.transferRequiresProof !== false,
      };
    }
    return {
      type: "game",
      title: "",
      coverImageUrl: null,
      location: "",
      startDate: defaultDate(),
      maxPlayers: "14",
      scheduleType: "fixed",
      endDate: null,
      recurrenceEndDate: null,
      recurrence: "once",
      priceCents: 0,
      paymentRequired: false,
      paymentDeadlineHours: "",
      rosterOnly: false,
      rosterPriorityHours: 0,
      mbwayEnabled: false,
      mbwayPhone: "",
      transferRequiresProof: true,
    };
  });

  const [inputFee, setInputFee] = useState(() => {
    if (eventToEdit?.priceCents && eventToEdit.priceCents > 0) {
      return `${(eventToEdit.priceCents / 100).toFixed(2)}€`;
    }
    return t("placeholders.fee");
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([]);

  useEffect(() => {
    if (settings) {
      setForm(f => ({
        ...f,
        mbwayEnabled: settings.mbwayEnabled,
        mbwayPhone: settings.mbwayPhone || f.mbwayPhone,
      }));
    }
  }, [settings]);

  const rosterPlayers = useMemo(
    () => players.filter(player => player.status !== "refused"),
    [players],
  );

  const filteredPlayers = useMemo(
    () =>
      rosterPlayers.filter(p =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()),
      ),
    [rosterPlayers, searchQuery],
  );

  const set = <K extends keyof CreateEventFormState>(
    k: K,
    v: CreateEventFormState[K],
  ) => setForm(f => ({ ...f, [k]: v }));

  const scheduleValid =
    !form.startDate ||
    form.startDate.getTime() < new Date().setHours(0, 0, 0, 0) ||
    form.location.trim().length === 0
      ? false
      : form.scheduleType === "range"
        ? !!form.endDate &&
          validateEventRange(form.startDate, form.endDate).success
        : form.scheduleType === "recurring"
          ? !form.recurrenceEndDate ||
            generateRecurringOccurrences({
              start: form.startDate,
              frequency: form.recurrence === "monthly" ? "monthly" : "weekly",
              endDate: form.recurrenceEndDate,
            }).success
          : true;

  const canAdvance =
    !!form.title.trim() &&
    scheduleValid &&
    !isLoading &&
    !rosterError &&
    !!teamId &&
    activeTeamId === teamId;

  function handleFeeChange(e: React.ChangeEvent<HTMLInputElement>) {
    setInputFee(e.target.value);
  }

  function handleFeeFocus() {
    const freeLabel = t("placeholders.fee");
    if (inputFee === freeLabel) {
      setInputFee("");
    } else {
      setInputFee(inputFee.replace("€", "").trim());
    }
  }

  function handleFeeBlur() {
    const sanitized = inputFee.replace(",", ".").replace(/[^0-9.]/g, "");
    const parsed = parseFloat(sanitized);
    if (Number.isNaN(parsed) || parsed <= 0) {
      setInputFee(t("placeholders.fee"));
      set("priceCents", 0);
    } else {
      setInputFee(`${parsed.toFixed(2)}€`);
      set("priceCents", Math.round(parsed * 100));
    }
  }

  async function handleSend() {
    if (sending || !canAdvance) return;
    setSending(true);
    setError(null);
    try {
      const paymentSettingsInput = canEditPaymentSettings
        ? { mbwayEnabled: form.mbwayEnabled, mbwayPhone: form.mbwayPhone }
        : {};
      const result = eventToEdit
        ? await updateEvent(eventToEdit.id, {
            title: form.title || t("noTitle"),
            coverImageUrl: form.coverImageUrl,
            startDate: form.startDate || new Date(),
            recurrence: form.recurrence,
            location: form.location || "",
            maxParticipants: form.maxPlayers,
            priceCents: form.priceCents,
            paymentRequired: form.paymentRequired,
            paymentDeadlineHours: form.paymentDeadlineHours
              ? Number.parseInt(form.paymentDeadlineHours, 10)
              : null,
            rosterOnly: form.rosterOnly,
            transferRequiresProof: form.transferRequiresProof,
            ...paymentSettingsInput,
          })
        : await createEvent({
            title: form.title || t("noTitle"),
            coverImageUrl: form.coverImageUrl,
            type: form.type === "other" ? "challenge" : form.type,
            location: form.location || "",
            startDate: form.startDate || new Date(),
            endDate:
              form.scheduleType === "range"
                ? (form.endDate ?? undefined)
                : undefined,
            maxParticipants: form.maxPlayers,
            isPublic: true,
            recurrence:
              form.scheduleType === "recurring" ? form.recurrence : "once",
            recurrenceFrequency:
              form.scheduleType === "recurring" && form.recurrence !== "once"
                ? form.recurrence
                : undefined,
            recurrenceEndDate:
              form.scheduleType === "recurring"
                ? (form.recurrenceEndDate ?? undefined)
                : undefined,
            teamId,
            priceCents: form.priceCents,
            paymentRequired: form.paymentRequired,
            paymentDeadlineHours: form.paymentDeadlineHours
              ? Number.parseInt(form.paymentDeadlineHours, 10)
              : null,
            rosterOnly: form.rosterOnly,
            rosterPriorityHours: form.rosterPriorityHours,
            ...paymentSettingsInput,
            transferRequiresProof: form.transferRequiresProof,
            invitedPlayers: rosterPlayers
              .filter(player => selectedPlayerIds.includes(player.id))
              .map(player => ({
                id: player.id,
                name: player.name,
                email: player.email,
                isVerified: player.isVerified,
              })),
          });

      if (result.success) {
        setDone(true);
        markPasskeyPromptEligible();
        onCreated?.();
      } else {
        const code = result.error.code;
        setError(t.has(`errors.${code}`) ? t(`errors.${code}`) : t("error"));
      }
    } catch {
      setError(t("error"));
    } finally {
      setSending(false);
    }
  }

  function togglePlayer(id: string) {
    setSelectedPlayerIds(current =>
      current.includes(id) ? current.filter(i => i !== id) : [...current, id],
    );
  }

  function selectAllPlayers() {
    setSelectedPlayerIds(rosterPlayers.map(p => p.id));
  }

  function clearAllPlayers() {
    setSelectedPlayerIds([]);
  }

  return {
    t,
    isLoading,
    rosterError,
    refetch,
    scheduleValid,
    form,
    set,
    inputFee,
    searchQuery,
    setSearchQuery,
    sending,
    done,
    error,
    selectedPlayerIds,
    rosterPlayers,
    filteredPlayers,
    canAdvance,
    handleFeeChange,
    handleFeeFocus,
    handleFeeBlur,
    handleSend,
    setSelectedPlayerIds,
    togglePlayer,
    selectAllPlayers,
    clearAllPlayers,
  };
}
