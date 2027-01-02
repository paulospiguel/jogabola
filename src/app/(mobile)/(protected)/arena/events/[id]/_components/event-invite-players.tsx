"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import {
  addCallupPlayers,
  reviewAdditionalCallup,
} from "@/actions/event-callups.actions";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Loader } from "@/components/ui/loader";

interface Props {
  eventId: number;
  onComplete: (count: number) => void;
  onClose: () => void;
}

export function EventInvitePlayers({ eventId, onComplete, onClose }: Props) {
  const t = useTranslations("callupWorkflow");
  const common = useTranslations("common");
  const callups = useTranslations("callups");
  const queries = useQueryClient();
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const {
    data: players = [],
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["event", eventId, "invite-eligible"],
    queryFn: async () => {
      const result = await reviewAdditionalCallup({ eventId });
      if (!result.success) throw new Error(result.error.code);
      return result.data;
    },
    retry: false,
  });
  const chosen = new Set(selected);
  const selectedIds = players
    .filter(player => chosen.has(player.id))
    .map(player => player.id);

  async function send() {
    setSaving(true);
    setFailed(false);
    try {
      const result = await addCallupPlayers({
        eventId,
        playerIds: selectedIds,
      });
      if (!result.success) {
        setFailed(true);
        if (result.error.code === "ROSTER_CHANGED") await refetch();
        return;
      }
      await queries.invalidateQueries({ queryKey: ["event", eventId] });
      onComplete(result.data.count);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <BottomSheet title={t("inviteRoster")} onClose={onClose}>
      {isPending ? (
        <Loader />
      ) : isError ? (
        <div className="space-y-3">
          <p role="alert">{callups("reviewFailed")}</p>
          <Button
            type="button"
            className="press"
            onClick={() => void refetch()}
          >
            {common("retry")}
          </Button>
        </div>
      ) : players.length ? (
        <>
          <p className="text-arena-body text-arena-text-sec">
            {t("inviteReview")}
          </p>
          <ul className="my-3 max-h-[45vh] overflow-y-auto divide-y divide-arena-border">
            {players.map(player => (
              <li key={player.id}>
                <label className="press flex min-h-11 items-center gap-3">
                  <input
                    type="checkbox"
                    className="size-5 accent-arena-primary"
                    checked={chosen.has(player.id)}
                    disabled={saving}
                    onChange={event => {
                      const checked = event.currentTarget.checked;
                      setSelected(prev =>
                        checked
                          ? [...prev, player.id]
                          : prev.filter(id => id !== player.id),
                      );
                    }}
                  />
                  <span>{player.name}</span>
                </label>
              </li>
            ))}
          </ul>
          {failed && (
            <p role="alert" className="mb-3 text-arena-danger">
              {callups("reviewFailed")}
            </p>
          )}
          <Button
            type="button"
            className="press w-full"
            disabled={saving || !selectedIds.length}
            loading={saving}
            onClick={() => void send()}
          >
            {t("inviteButton")}
          </Button>
        </>
      ) : (
        <p className="text-arena-text-sec">{t("inviteEmpty")}</p>
      )}
    </BottomSheet>
  );
}
