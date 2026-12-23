"use client";

import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { CreateEventFormState } from "@/components/arena/create-event-form-types";
import { type CallupFixture, draftKey, newCallup } from "@/lib/event-creation";

interface Draft {
  form: CreateEventFormState;
  fee: string;
  selected: string[] | null;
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

function blank(fixture?: CallupFixture): Draft {
  const form = newCallup();
  return {
    form: fixture
      ? {
          ...form,
          title: fixture.title,
          startDate: new Date(fixture.startsAt),
        }
      : form,
    fee: "",
    selected: null,
    requestId: crypto.randomUUID(),
  };
}

// Keep the draft in this tab's QueryClient, never in the URL or persistent storage.
export function useEventDraft(
  userId: string,
  teamId: number,
  fixture?: CallupFixture,
) {
  const client = useQueryClient();
  const [saved] = useState(() =>
    client.getQueryData<Draft>(draftKey(userId, teamId, fixture?.id)),
  );
  const [initial, setInitial] = useState(() => saved ?? blank(fixture));
  const [draft, setDraft] = useState(initial);
  const [resumed, setResumed] = useState(!!saved);
  useEffect(() => {
    if (draft !== initial)
      client.setQueryData(draftKey(userId, teamId, fixture?.id), draft);
  }, [draft, initial, client, userId, teamId, fixture?.id]);

  function clearDraft() {
    client.setQueryData(draftKey(userId, teamId, fixture?.id), null);
    const next = blank(fixture);
    setInitial(next);
    setDraft(next);
    setResumed(false);
  }
  return { draft, setDraft, clearDraft, resumed };
}
