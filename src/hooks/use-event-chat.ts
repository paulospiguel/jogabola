import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Ably from "ably";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ChatMessage } from "@/actions/event-chat.actions";
import {
  censorMessage,
  deleteMyMessage,
  getEventMessages,
  sendEventMessage,
  uncensorMessage,
} from "@/actions/event-chat.actions";
import { EVENT_CHAT_MESSAGE_EVENT, eventChannelName } from "@/lib/ably";
import { classifyErrorSafely } from "@/lib/safe-error";

export interface EventChatMessage {
  id: number;
  name: string;
  text: string;
  time: string;
  self: boolean;
  censored: boolean;
}

interface UseEventDetailChatOptions {
  eventId: number;
  currentUserId: string;
  canChat: boolean;
  isCaptain: boolean;
  realtimeEnabled: boolean;
  active: boolean;
  locale: string;
}

function toTime(iso: string, locale: string): string {
  return new Date(iso).toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

type Connection = "connecting" | "live" | "delayed";

// A connected browser can still miss a notification when the REST publisher fails.
export function chatRefreshInterval(
  connection: Connection,
  denied: boolean,
  failed: boolean,
) {
  if (denied) return false;
  return connection === "live" && !failed ? 60000 : 15000;
}

export function subscribeToEventChat(
  eventId: number,
  refresh: () => void,
  report: (state: Connection) => void = () => {},
) {
  let disposed = false;
  const client = new Ably.Realtime({
    authUrl: `/api/ably/token?eventId=${eventId}`,
    echoMessages: false,
  });
  const channel = client.channels.get(eventChannelName(eventId));
  const handleChange = () => {
    if (!disposed) refresh();
  };
  const syncState = () => {
    if (disposed) return;
    const live =
      client.connection.state === "connected" && channel.state === "attached";
    report(live ? "live" : "delayed");
    // There may be a gap between the last read and attaching (or resuming).
    if (live) refresh();
  };
  const failed = (error: unknown) => {
    if (disposed) return;
    report("delayed");
    console.error(
      "event-chat: subscription failed",
      classifyErrorSafely(error),
    );
  };
  client.connection.on(syncState);
  channel.on(syncState);
  try {
    Promise.resolve(
      channel.subscribe(EVENT_CHAT_MESSAGE_EVENT, handleChange),
    ).catch(failed);
  } catch (error) {
    failed(error);
  }
  return () => {
    disposed = true;
    client.connection.off(syncState);
    channel.off(syncState);
    channel.unsubscribe(EVENT_CHAT_MESSAGE_EVENT, handleChange);
    client.close();
  };
}

type ChatOperationError = "sendFailed" | "changeFailed";

export function useEventDetailChat({
  eventId,
  currentUserId,
  canChat,
  isCaptain,
  active,
  realtimeEnabled,
  locale,
}: UseEventDetailChatOptions) {
  const enabled = active && canChat;
  const [connection, setConnection] = useState<Connection>(
    realtimeEnabled ? "connecting" : "delayed",
  );
  const [attempt, setAttempt] = useState(0);
  const [inputMessage, setInputMessage] = useState("");
  const [operationError, setOperationError] =
    useState<ChatOperationError | null>(null);
  const [sending, setSending] = useState(false);
  const submitting = useRef(false);
  const [busyMessageIds, setBusyMessageIds] = useState<ReadonlySet<number>>(
    () => new Set(),
  );
  const queryClient = useQueryClient();
  const key = useMemo(
    () => ["event-chat", eventId, currentUserId] as const,
    [eventId, currentUserId],
  );
  const history = useQuery({
    queryKey: key,
    queryFn: () => getEventMessages(eventId),
    enabled,
    gcTime: 0,
    staleTime: 0,
    retry: false,
    networkMode: "always",
    refetchOnWindowFocus: true,
    refetchInterval: query =>
      chatRefreshInterval(
        connection,
        query.state.data?.success === false,
        Boolean(query.state.error),
      ),
  });
  const denied = history.data?.success === false;
  const { refetch } = history;
  // biome-ignore lint/correctness/useExhaustiveDependencies: a manual retry replaces an exhausted Ably client.
  useEffect(() => {
    if (!enabled || denied || !realtimeEnabled) return;
    setConnection("connecting");
    try {
      return subscribeToEventChat(eventId, () => void refetch(), setConnection);
    } catch (error) {
      console.error(
        "event-chat: connection failed",
        classifyErrorSafely(error),
      );
      setConnection("delayed");
    }
  }, [enabled, denied, eventId, refetch, realtimeEnabled, attempt]);

  function refreshChat() {
    if (realtimeEnabled && connection === "delayed")
      setAttempt(value => value + 1);
    void refetch();
  }

  type History = Awaited<ReturnType<typeof getEventMessages>>;
  async function applyChange(
    change: (messages: ChatMessage[]) => ChatMessage[],
  ) {
    await queryClient.cancelQueries({ queryKey: key });
    queryClient.setQueryData<History>(key, previous =>
      previous?.success
        ? { ...previous, data: change(previous.data) }
        : previous,
    );
    // Reconcile simultaneous writes and restore the original after un-hiding.
    void refetch();
  }

  async function handleSendMessage() {
    const text = inputMessage.trim();
    if (!text || submitting.current || !enabled || denied) return;
    submitting.current = true;
    setSending(true);
    setOperationError(null);
    try {
      const result = await sendEventMessage(eventId, text);
      if (!result.success) {
        setOperationError("sendFailed");
        void refetch();
        return;
      }
      setInputMessage(current => (current === inputMessage ? "" : current));
      await applyChange(prev =>
        prev.some(message => message.id === result.data.id)
          ? prev
          : [...prev, result.data].slice(-100),
      );
    } catch {
      setOperationError("sendFailed");
    } finally {
      submitting.current = false;
      setSending(false);
    }
  }

  async function handleMessageAction(message: EventChatMessage) {
    if (
      !enabled ||
      denied ||
      busyMessageIds.has(message.id) ||
      (!message.self && !isCaptain)
    )
      return;
    const { id } = message;
    setBusyMessageIds(prev => new Set(prev).add(id));
    setOperationError(null);
    try {
      const change = message.self
        ? deleteMyMessage
        : message.censored
          ? uncensorMessage
          : censorMessage;
      const result = await change(id);
      if (!result.success) {
        setOperationError("changeFailed");
        void refetch();
        return;
      }
      await applyChange(prev =>
        message.self
          ? prev.filter(row => row.id !== id)
          : prev.map(row =>
              row.id === id && !message.censored
                ? { ...row, censoredAt: new Date().toISOString(), text: "" }
                : row,
            ),
      );
    } catch {
      setOperationError("changeFailed");
    } finally {
      setBusyMessageIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }

  const chatMessages = useMemo<EventChatMessage[]>(
    () =>
      history.data?.success
        ? history.data.data.map(m => ({
            id: m.id,
            name: m.authorName,
            text: m.text,
            time: toTime(m.createdAt, locale),
            self: m.authorId === currentUserId,
            censored: !!m.censoredAt,
          }))
        : [],
    [history.data, currentUserId, locale],
  );

  return {
    chatMessages,
    canChat,
    isCaptain,
    denied,
    connection,
    operationError,
    refreshChat,
    handleSendMessage,
    handleMessageAction,
    inputMessage,
    setInputMessage,
    sending,
    busyMessageIds,
    refreshing: history.isFetching,
    historyFailed: history.isError,
    isLoadingHistory: enabled && history.isPending,
  };
}
