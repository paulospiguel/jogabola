"use client";

import "./create-event.css";
import { ArrowRight, ChevronLeft, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { Loader } from "@/components/ui/loader";
import { useCreateEventForm } from "@/hooks/use-create-event-form";
import type { CallupFixture } from "@/lib/event-creation";
import { CreateEventCoverPicker } from "./create-event-cover-picker";
import { CreateEventStepConfirm } from "./create-event-step-confirm";
import { CreateEventStepDetails } from "./create-event-step-details";
import { CreateEventStepInvite } from "./create-event-step-invite";
import { CreateEventSuccess } from "./create-event-success";
import { CreateEventTicket } from "./create-event-ticket";

interface CreateEventSheetProps {
  fixture?: CallupFixture;
  onClose: () => void;
  onCreated?: () => void;
  onCreateError?: () => void;
  teamId: number;
  teamName: string;
  userId: string;
}

export function CreateEventSheet({
  fixture,
  onClose,
  onCreated,
  onCreateError,
  teamId,
  teamName,
  userId,
}: CreateEventSheetProps) {
  const c = useTranslations("callups");
  const t = useTranslations("arenaCreateEvent");
  const [view, setView] = useState<"ticket" | "invite" | "review">("ticket");
  const [rosterChanged, setRosterChanged] = useState(false);
  const [discard, setDiscard] = useState(false);
  const editing = view === "ticket";
  const inviting = view === "invite";
  const title = editing
    ? t("ticket.create")
    : inviting
      ? t("ticket.invite")
      : t("ticket.review");
  const [coverUploading, setCoverUploading] = useState(false);

  const {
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
    created,
    clearError,
    resumed,
    clearDraft,
    feeInvalid,
    isFetching,
    needsReconciliation,
    reconcile,
    error,
    selectedPlayerIds,
    rosterPlayers,
    filteredPlayers,
    canAdvance,
    handleFeeChange,
    handleFeeFocus,
    handleFeeBlur,
    handleSend,
    togglePlayer,
    selectAllPlayers,
    clearAllPlayers,
  } = useCreateEventForm({
    userId,
    teamId,
    fixture,
    onCreated,
    onCreateError,
    onRosterChanged: () => {
      setRosterChanged(true);
      setView("ticket");
    },
  });

  if (created)
    return <CreateEventSuccess created={created} onClose={onClose} />;
  const busy = isLoading || isFetching;
  const audience = rosterError
    ? t("ticket.retry")
    : busy
      ? t("ticket.loading")
      : !rosterPlayers.length
        ? t("invite.empty")
        : !selectedPlayerIds.length
          ? t("ticket.choose")
          : c("selected", { count: selectedPlayerIds.length });
  function back() {
    if (sending || coverUploading) return;
    if (discard) {
      setDiscard(false);
      return;
    }
    clearError();
    if (editing) onClose();
    else setView("ticket");
  }
  return (
    <BottomSheet
      fullScreenLabel={title}
      onClose={back}
      noPad
      closeOnOutsideClick={false}
    >
      <header className="callup-create-head grid min-h-16 shrink-0 grid-cols-[1fr_auto_1fr] items-center bg-arena-surface px-3 text-arena-text sm:min-h-18">
        <button
          type="button"
          className="press grid size-11 place-items-center"
          aria-label={editing ? t("actions.close") : t("actions.back")}
          onClick={back}
          disabled={sending || coverUploading}
        >
          {editing ? <X size={21} /> : <ChevronLeft size={23} />}
        </button>
        <h2
          className="jb-font-esports text-center text-arena-heading leading-tight font-bold"
          aria-live="polite"
        >
          {title}
        </h2>
        <span />
      </header>
      {resumed && editing && (
        <div className="callup-draft flex shrink-0 flex-wrap items-center justify-between gap-x-3 bg-arena-surface px-5 text-arena-body text-arena-text">
          <output>{discard ? c("discardQuestion") : c("resumed")}</output>
          <div className="flex items-center gap-3">
            {discard && (
              <button
                type="button"
                className="press min-h-11 font-bold"
                onClick={() => setDiscard(false)}
              >
                {t("actions.cancel")}
              </button>
            )}
            <button
              type="button"
              disabled={coverUploading}
              className="press min-h-11 font-bold underline underline-offset-4"
              onClick={() => {
                if (!discard) {
                  setDiscard(true);
                  return;
                }
                clearDraft();
                setRosterChanged(false);
                clearError();
                setDiscard(false);
              }}
            >
              {discard ? c("discard") : c("restart")}
            </button>
          </div>
        </div>
      )}
      <div
        key={view + (resumed ? "saved" : "fresh")}
        className="callup-create min-h-0 flex-1 overflow-y-auto overscroll-contain bg-arena-bg text-arena-text"
      >
        {editing && (
          <>
            {rosterChanged && (
              <p
                role="alert"
                className="mb-3 rounded-arena-control bg-arena-warning/10 px-4 py-3 text-arena-body font-bold text-arena-warning"
              >
                {t("errors.ROSTER_CHANGED")}
              </p>
            )}
            <CreateEventTicket
              coverPicker={
                <CreateEventCoverPicker
                  value={form.coverImageUrl}
                  teamId={teamId}
                  onChange={url => set("coverImageUrl", url)}
                  onUploadingChange={setCoverUploading}
                  t={t}
                />
              }
              teamName={teamName}
              form={form}
              set={set}
              audience={audience}
              loading={
                busy ||
                coverUploading ||
                (!rosterError && !rosterPlayers.length)
              }
              busy={busy}
              onInvite={() => {
                if (rosterError) {
                  void refetch();
                  return;
                }
                setDiscard(false);
                setSearchQuery("");
                setView("invite");
              }}
            />
            <CreateEventStepDetails
              single={Boolean(fixture)}
              form={form}
              inputFee={inputFee}
              feeInvalid={feeInvalid}
              set={set}
              onFeeChange={handleFeeChange}
              onFeeFocus={handleFeeFocus}
              onFeeBlur={handleFeeBlur}
              t={t}
            />
            {!scheduleValid && (
              <p role="alert" className="text-arena-body text-arena-danger">
                {form.startDate && form.startDate.getTime() <= Date.now()
                  ? c("future")
                  : form.scheduleType === "recurring" && !form.recurrenceEndDate
                    ? t("errors.VALIDATION_RECURRENCE_END_REQUIRED")
                    : t("ticket.invalid")}
              </p>
            )}
            <p className="callup-hint">{c("hint")}</p>
          </>
        )}
        {inviting && (
          <CreateEventStepInvite
            rosterPlayers={rosterPlayers}
            filteredPlayers={filteredPlayers}
            selectedPlayerIds={selectedPlayerIds}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onTogglePlayer={togglePlayer}
            onSelectAll={selectAllPlayers}
            onClearAll={clearAllPlayers}
            t={t}
          />
        )}
        {view === "review" && (
          <CreateEventStepConfirm
            teamName={teamName}
            form={form}
            rosterPlayers={rosterPlayers}
            selectedPlayerIds={selectedPlayerIds}
            t={t}
          />
        )}
      </div>
      {(error || needsReconciliation || (!editing && rosterError)) && (
        <div
          role="alert"
          className="max-h-[28dvh] shrink-0 overflow-y-auto bg-arena-surface px-5 py-2 text-arena-body font-bold text-arena-text"
        >
          {error ||
            (rosterError ? t("ticket.retry") : t("errors.ROSTER_CHANGED"))}
          {(needsReconciliation || rosterError) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                clearError();
                if (rosterError) {
                  void refetch();
                } else reconcile();
              }}
              className="press block min-h-11 underline underline-offset-4"
            >
              {rosterError ? c("retryRoster") : c("checkSelection")}
            </button>
          )}
        </div>
      )}
      <footer className="callup-create-foot flex shrink-0 gap-3 bg-arena-bg px-5 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {view === "review" && (
          <button
            type="button"
            className="press min-h-12 px-2 font-semibold text-arena-text"
            disabled={sending}
            onClick={back}
          >
            {t("actions.back")}
          </button>
        )}
        <button
          key={view}
          aria-busy={sending}
          type="button"
          className="press flex min-h-12 flex-1 items-center justify-center gap-2 rounded-arena-control bg-arena-primary px-2 text-arena-section font-bold text-arena-on-primary disabled:opacity-50"
          disabled={sending || coverUploading || (!inviting && !canAdvance)}
          onClick={event => {
            if (event.detail > 1) return;
            setDiscard(false);
            clearError();
            if (editing) {
              setRosterChanged(false);
              setView("review");
            } else if (inviting) setView("ticket");
            else void handleSend();
          }}
        >
          {sending && <Loader />}
          {editing
            ? t("ticket.review")
            : inviting
              ? t("ticket.save")
              : t("ticket.create")}
          {editing && <ArrowRight size={18} />}
        </button>
      </footer>
    </BottomSheet>
  );
}
