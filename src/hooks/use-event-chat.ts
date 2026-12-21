import * as Ably from "ably";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChatMessage } from "@/actions/event-chat.actions";
import {
  censorMessage,
  deleteMyMessage,
  getEventMessages,
  sendEventMessage,
  uncensorMessage,
} from "@/actions/event-chat.actions";
import { avatarColor, initials } from "@/components/arena/tokens";
import { EVENT_CHAT_MESSAGE_EVENT, eventChannelName } from "@/lib/ably";
import { classifyErrorSafely } from "@/lib/safe-error";

export interface EventChatMessage {
  id: number;
  name: string;
  initials: string;
  color: string;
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
  initialMessages: ChatMessage[];
  active: boolean;
  locale: string;
}

function toTime(iso: string, locale: string): string {
  return new Date(iso).toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function subscribeToEventChat(
  eventId: number,
  onMessage: (message: ChatMessage) => void,
): () => void {
  let disposed = false;

  const client = new Ably.Realtime({
    authUrl: `/api/ably/token?eventId=${eventId}`,
    echoMessages: false,
  });
  const channel = client.channels.get(eventChannelName(eventId));

  const handler = (msg: Ably.Message) => {
    onMessage(msg.data as ChatMessage);
  };

  // Ably v2 subscribe() implicitly calls attach() and returns a Promise that
  // rejects with "Connection closed" if client.close() runs while attaching.
  try {
    Promise.resolve(channel.subscribe(EVENT_CHAT_MESSAGE_EVENT, handler)).catch(
      error => {
        if (disposed) return;
        console.error(
          "event-chat: failed to subscribe to realtime channel",
          classifyErrorSafely(error),
        );
      },
    );
  } catch (error) {
    if (!disposed) {
      console.error(
        "event-chat: failed to subscribe to realtime channel",
        classifyErrorSafely(error),
      );
    }
  }

  return () => {
    disposed = true;
    try {
      channel.unsubscribe(EVENT_CHAT_MESSAGE_EVENT, handler);
      Promise.resolve(client.close()).catch(error => {
        console.error(
          "event-chat: failed to close realtime client",
          classifyErrorSafely(error),
        );
      });
    } catch (error) {
      console.error(
        "event-chat: failed to close realtime client",
        classifyErrorSafely(error),
      );
    }
  };
}

export function useEventDetailChat({
  eventId,
  currentUserId,
  canChat,
  isCaptain,
  initialMessages,
  active,
  locale,
}: UseEventDetailChatOptions) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [inputMessage, setInputMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [historyLoadedFor, setHistoryLoadedFor] = useState<number | null>(null);
  const [busyMessageIds, setBusyMessageIds] = useState<ReadonlySet<number>>(
    () => new Set(),
  );

  const trackMessage = useCallback(
    async (messageId: number, action: () => Promise<void>) => {
      setBusyMessageIds(prev => new Set(prev).add(messageId));
      try {
        await action();
      } finally {
        setBusyMessageIds(prev => {
          const next = new Set(prev);
          next.delete(messageId);
          return next;
        });
      }
    },
    [],
  );
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const appendMessage = useCallback((incoming: ChatMessage) => {
    setMessages(prev =>
      prev.some(m => m.id === incoming.id) ? prev : [...prev, incoming],
    );
  }, []);

  // Subscribe to the Ably channel for real-time delivery.
  useEffect(() => {
    if (!canChat) return;
    return subscribeToEventChat(eventId, appendMessage);
  }, [canChat, eventId, appendMessage]);

  // Refresh history when the tab opens (covers messages missed while closed).
  useEffect(() => {
    if (!active || !canChat) return;
    let cancelled = false;
    getEventMessages(eventId)
      .then(result => {
        if (!cancelled && result.success) {
          setMessages(result.data);
        }
      })
      .finally(() => {
        if (!cancelled) setHistoryLoadedFor(eventId);
      });
    return () => {
      cancelled = true;
    };
  }, [active, canChat, eventId]);

  useEffect(() => {
    if (active) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [active]);

  const handleSendMessage = useCallback(async () => {
    const text = inputMessage.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const result = await sendEventMessage(eventId, text);
      if (result.success) {
        appendMessage(result.data);
        setInputMessage("");
        // Scroll to bottom after send
        setTimeout(() => {
          chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 50);
      }
    } finally {
      setSending(false);
    }
  }, [inputMessage, sending, eventId, appendMessage]);

  const handleDeleteMessage = useCallback(
    (messageId: number) =>
      trackMessage(messageId, async () => {
        const result = await deleteMyMessage(messageId);
        if (result.success) {
          setMessages(prev => prev.filter(m => m.id !== messageId));
        }
      }),
    [trackMessage],
  );

  const handleCensorMessage = useCallback(
    async (messageId: number) => {
      if (!isCaptain) return;
      const msg = messages.find(m => m.id === messageId);
      const alreadyCensored = !!msg?.censoredAt;
      await trackMessage(messageId, async () => {
        const result = alreadyCensored
          ? await uncensorMessage(messageId)
          : await censorMessage(messageId);
        if (result.success) {
          setMessages(prev =>
            prev.map(m =>
              m.id === messageId
                ? {
                    ...m,
                    censoredAt: alreadyCensored
                      ? null
                      : new Date().toISOString(),
                  }
                : m,
            ),
          );
        }
      });
    },
    [isCaptain, messages, trackMessage],
  );

  const chatMessages = useMemo<EventChatMessage[]>(
    () =>
      messages.map(m => ({
        id: m.id,
        name: m.authorName,
        initials: initials(m.authorName),
        color: avatarColor(m.authorId),
        text: m.text,
        time: toTime(m.createdAt, locale),
        self: m.authorId === currentUserId,
        censored: !!m.censoredAt,
      })),
    [messages, locale, currentUserId],
  );

  return {
    chatEndRef,
    chatMessages,
    handleSendMessage,
    handleDeleteMessage,
    handleCensorMessage,
    inputMessage,
    setInputMessage,
    sending,
    isCaptain,
    isLoadingHistory:
      active && canChat && historyLoadedFor !== eventId && !messages.length,
    busyMessageIds,
  };
}
