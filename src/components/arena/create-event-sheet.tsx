"use client";

import Lottie from "lottie-react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import SuccessAnimation from "@/assets/lottie/Success.json";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { Loader } from "@/components/ui/loader";
import { useCreateEventForm } from "@/hooks/use-create-event-form";

import { Button } from "../ui/button";
import { CreateEventCoverPicker } from "./create-event-cover-picker";
import { CreateEventStepConfirm } from "./create-event-step-confirm";
import { CreateEventStepDetails } from "./create-event-step-details";
import { CreateEventStepInvite } from "./create-event-step-invite";
import { CreateEventTicket } from "./create-event-ticket";

interface CreateEventSheetProps {
  onClose: () => void;
  onCreated?: () => void;
  teamId?: number;
}

export function CreateEventSheet({
  onClose,
  onCreated,
  teamId,
}: CreateEventSheetProps) {
  const t = useTranslations("arenaCreateEvent");
  const [view, setView] = useState<"ticket" | "invite" | "review">("ticket");
  const [previousSelection, setPreviousSelection] = useState<string[]>([]);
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
  } = useCreateEventForm({ teamId, onCreated });

  if (done) {
    return (
      <BottomSheet onClose={onClose} closeOnOutsideClick={false}>
        <div className="flex flex-col gap-5 px-5 pt-10 pb-8 items-center text-center">
          <div className="relative flex items-center justify-center size-28 my-3 shrink-0">
            <Lottie
              animationData={SuccessAnimation}
              loop={false}
              className="w-[140px] h-[140px]"
            />
          </div>
          <h2 className="text-xl font-extrabold text-arena-text tracking-tight">
            {t("success")}
          </h2>
          <p className="text-sm text-arena-text-muted max-w-[280px] leading-relaxed">
            {selectedPlayerIds.length > 0
              ? t("invite.summary", { count: selectedPlayerIds.length })
              : t("ticket.noInvites")}
          </p>
          <Button
            type="button"
            onClick={onClose}
            className="press mt-4 h-11 w-full rounded-xl border border-arena-border bg-arena-surface text-xs font-bold text-arena-text-sec transition-all hover:bg-arena-surface-el"
          >
            {t("actions.close")}
          </Button>
        </div>
      </BottomSheet>
    );
  }

  const audience = rosterError
    ? t("ticket.retry")
    : isLoading
      ? t("ticket.loading")
      : !rosterPlayers.length
        ? t("invite.empty")
        : !selectedPlayerIds.length
          ? t("ticket.choose")
          : selectedPlayerIds.length === rosterPlayers.length
            ? t("ticket.all")
            : t("invite.summary", { count: selectedPlayerIds.length });
  function back() {
    if (sending) return;
    if (inviting) setSelectedPlayerIds(previousSelection);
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
      <header className="grid min-h-16 shrink-0 grid-cols-[1fr_auto_1fr] items-center bg-arena-surface px-3 text-arena-text sm:min-h-18">
        <button
          type="button"
          className="press grid size-11 place-items-center"
          aria-label={editing ? t("actions.close") : t("actions.back")}
          onClick={back}
          disabled={sending}
        >
          <X size={21} />
        </button>
        <h2
          className="jb-font-esports text-center text-[1.375rem] leading-tight font-bold"
          aria-live="polite"
        >
          {title}
        </h2>
        <div className="justify-self-end">
          {editing && (
            <CreateEventCoverPicker
              value={form.coverImageUrl}
              teamId={teamId}
              onChange={url => set("coverImageUrl", url)}
              onUploadingChange={setCoverUploading}
              t={t}
            />
          )}
        </div>
      </header>
      <div
        key={view}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-arena-bg arena-light:bg-arena-primary/5 px-5 pt-3 pb-1 text-arena-text"
      >
        {editing && (
          <>
            <CreateEventTicket
              form={form}
              set={set}
              audience={audience}
              loading={
                isLoading ||
                coverUploading ||
                (!rosterError && !rosterPlayers.length)
              }
              busy={isLoading}
              onInvite={() => {
                if (rosterError) {
                  void refetch();
                  return;
                }
                setPreviousSelection(selectedPlayerIds);
                setSearchQuery("");
                setView("invite");
              }}
            />
            <CreateEventStepDetails
              form={form}
              inputFee={inputFee}
              set={set}
              onFeeChange={handleFeeChange}
              onFeeFocus={handleFeeFocus}
              onFeeBlur={handleFeeBlur}
              t={t}
            />
            {!scheduleValid && !!form.location.trim() && (
              <p role="alert" className="text-sm text-arena-danger">
                {t("ticket.invalid")}
              </p>
            )}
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
            form={form}
            rosterPlayers={rosterPlayers}
            selectedPlayerIds={selectedPlayerIds}
            error={error}
            t={t}
          />
        )}
      </div>
      <footer className="flex shrink-0 gap-3 bg-arena-bg arena-light:bg-arena-primary/5 px-5 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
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
          aria-busy={sending}
          type="button"
          className="press flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-arena-primary px-2 text-base font-bold text-arena-on-primary disabled:opacity-50"
          disabled={sending || coverUploading || (!inviting && !canAdvance)}
          onClick={() => {
            if (editing) setView("review");
            else if (inviting) setView("ticket");
            else void handleSend();
          }}
        >
          {sending && <Loader />}
          {editing
            ? t("ticket.review")
            : inviting
              ? t("ticket.save")
              : t("ticket.create")}
        </button>
      </footer>
    </BottomSheet>
  );
}
