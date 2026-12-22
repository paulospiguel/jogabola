"use client";

import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { CreateEventFormState } from "@/components/arena/create-event-form-types";
import { draftKey, newCallup } from "@/lib/event-creation";

interface Draft {
  form: CreateEventFormState;
  fee: string;
  selected: string[];
  requestId: string;
}

export function useHasEventDraft(userId: string, teamId: number) {
  return (
    useQuery<Draft | null, Error, boolean>({
      queryKey: draftKey(userId, teamId),
      queryFn: skipToken,
      select: draft => Boolean(draft),
      gcTime: 60 * 60 * 1000,
    }).data === true
  );
}

function blank(): Draft {
  return {
    form: newCallup(),
    fee: "",
    selected: [],
    requestId: crypto.randomUUID(),
  };
}

// Keep the draft in this tab's QueryClient, never in the URL or persistent storage.
export function useEventDraft(userId: string, teamId: number) {
  const client = useQueryClient();
  const [saved] = useState(() =>
    client.getQueryData<Draft>(draftKey(userId, teamId)),
  );
  const [initial, setInitial] = useState(() => saved ?? blank());
  const [draft, setDraft] = useState(initial);
  const [resumed, setResumed] = useState(!!saved);
  useEffect(() => {
    if (draft !== initial) client.setQueryData(draftKey(userId, teamId), draft);
  }, [draft, initial, client, userId, teamId]);

  function clearDraft() {
    client.setQueryData(draftKey(userId, teamId), null);
    const next = blank();
    setInitial(next);
    setDraft(next);
    setResumed(false);
  }
  return { draft, setDraft, clearDraft, resumed };
}
