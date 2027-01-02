"use client";

import {
  Ellipsis,
  Eye,
  EyeOff,
  Lock,
  MessageSquare,
  Radio,
  RefreshCw,
  Send,
  Trash2,
  WifiOff,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Loader } from "@/components/ui/loader";
import { LoadingStatus } from "@/components/ui/page-loader";
import type { useEventDetailChat } from "@/hooks/use-event-chat";
import { cn } from "@/lib/utils";
import { JbAvatar } from "./avatar";

type EventChatTabProps = ReturnType<typeof useEventDetailChat> & {
  onRequestValidate?: () => void;
};

export function EventChatTab({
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
  refreshing,
  historyFailed,
  isLoadingHistory,
  onRequestValidate,
}: EventChatTabProps) {
  const t = useTranslations("arenaEventDetail");
  const list = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const latest = chatMessages.at(-1);
  const lastId = latest?.id;
  const lastSelf = latest?.self;
  useEffect(() => {
    const node = list.current;
    if (node && lastId && (atBottom.current || lastSelf))
      node.scrollTop = node.scrollHeight;
  }, [lastId, lastSelf]);

  if (!canChat || denied) {
    return (
      <div className="m-auto flex min-h-64 max-w-sm flex-col items-center justify-center gap-3 p-6 text-center">
        <div className="grid size-14 place-items-center rounded-arena-card border border-arena-border bg-arena-surface text-arena-primary">
          <Lock aria-hidden />
        </div>
        <p className="text-arena-section font-extrabold text-arena-text">
          {denied ? t("chatDenied") : t("interactive.chatLockedTitle")}
        </p>
        <p className="text-arena-body text-arena-text-sec">
          {onRequestValidate && !denied
            ? t("interactive.chatLockedSub")
            : t("chatMembers")}
        </p>
        {(denied || onRequestValidate) && (
          <button
            type="button"
            className="press mt-1 min-h-12 rounded-arena-control bg-arena-primary px-5 text-arena-section font-bold text-arena-on-primary"
            onClick={denied ? refreshChat : onRequestValidate}
            disabled={refreshing}
          >
            {denied ? t("chatRetry") : t("interactive.chatLockedCta")}
          </button>
        )}
      </div>
    );
  }
  const offline = historyFailed || connection === "delayed";
  const Signal = offline ? WifiOff : Radio;
  return (
    <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col text-arena-text">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-arena-border px-3 text-arena-body sm:px-5">
        <div
          role={historyFailed ? "alert" : "status"}
          className={cn(
            "flex items-center gap-2 py-2 font-medium leading-tight",
            historyFailed ? "text-arena-danger" : "text-arena-text-sec",
          )}
        >
          <Signal
            aria-hidden
            size={17}
            className={cn("shrink-0", !offline && "text-arena-primary")}
          />
          {historyFailed
            ? t("chatReadFailed")
            : t(
                connection === "connecting"
                  ? "chatConnecting"
                  : offline
                    ? "chatDelayed"
                    : "chatLive",
              )}
        </div>
        <button
          type="button"
          disabled={refreshing}
          aria-busy={refreshing}
          className="press flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-arena-control px-2 font-bold hover:bg-arena-surface-el"
          onClick={refreshChat}
        >
          {refreshing ? <Loader /> : <RefreshCw size={16} aria-hidden />}
          {historyFailed ? t("chatRetry") : t("chatRefresh")}
        </button>
      </div>
      <div
        role="log"
        aria-label={t("tabs.chat")}
        ref={list}
        onScroll={ev => {
          const el = ev.currentTarget;
          atBottom.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < 72;
        }}
        className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-3 py-5 sm:px-5"
      >
        {isLoadingHistory ? (
          <LoadingStatus className="m-auto" />
        ) : !chatMessages.length && !historyFailed ? (
          <div className="m-auto flex max-w-xs flex-col items-center gap-3 text-center text-arena-section font-medium text-arena-text-sec">
            <MessageSquare aria-hidden size={28} />
            {t("interactive.chatEmpty")}
          </div>
        ) : (
          chatMessages.map(msg => {
            const Glyph = msg.self ? Trash2 : msg.censored ? Eye : EyeOff;
            const busy = busyMessageIds.has(msg.id);
            return (
              <div
                key={msg.id}
                aria-busy={busy}
                className={cn(
                  "flex shrink-0 items-start gap-2 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1",
                  msg.self && "flex-row-reverse",
                )}
              >
                {!msg.self && (
                  <div aria-hidden className="mt-1 shrink-0">
                    <JbAvatar name={msg.name} size={34} />
                  </div>
                )}
                <div
                  className={cn(
                    "min-w-0 max-w-[78%] rounded-arena-card border px-3.5 py-2.5 sm:max-w-[70%]",
                    msg.self
                      ? "rounded-tr-arena-badge border-arena-primary/20 bg-arena-primary/10"
                      : "rounded-tl-arena-badge border-arena-border bg-arena-surface",
                  )}
                >
                  {!msg.self && (
                    <strong className="mb-1 block wrap-anywhere text-arena-body font-bold">
                      {msg.name}
                    </strong>
                  )}
                  <p className="whitespace-pre-wrap wrap-anywhere text-arena-section leading-snug sm:text-arena-section">
                    {msg.censored ? (
                      <span className="flex items-center gap-2 text-arena-body text-arena-text-sec">
                        <EyeOff size={16} aria-hidden />
                        {t("interactive.messageCensored")}
                      </span>
                    ) : (
                      msg.text
                    )}
                  </p>
                  <time className="mt-1 block text-right text-arena-meta font-medium tabular-nums text-arena-text-sec">
                    {msg.time}
                  </time>
                </div>
                {(msg.self || isCaptain) && (
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      disabled={busy}
                      aria-label={t("chatActions", {
                        name: msg.name,
                        time: msg.time,
                      })}
                      className="press grid size-11 shrink-0 place-items-center self-center rounded-full text-arena-text-sec hover:bg-arena-surface-el focus-visible:ring-2 focus-visible:ring-arena-primary"
                    >
                      <Ellipsis size={20} aria-hidden />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      className="z-[110]"
                      align={msg.self ? "end" : "start"}
                    >
                      <DropdownMenuItem
                        className={cn(
                          "press min-h-11 gap-2 px-4 font-semibold",
                          msg.self && "text-arena-danger",
                        )}
                        onSelect={() => void handleMessageAction(msg)}
                      >
                        <Glyph aria-hidden size={18} />
                        {t(
                          msg.self
                            ? "interactive.deleteMessage"
                            : msg.censored
                              ? "interactive.uncensorMessage"
                              : "interactive.censorMessage",
                        )}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            );
          })
        )}
      </div>
      {operationError && (
        <p
          role="alert"
          className="px-4 py-2 text-arena-body font-semibold text-arena-danger"
        >
          {t(operationError)}
        </p>
      )}
      <form
        className="flex shrink-0 items-center gap-2 border-t border-arena-border bg-arena-bg px-3 py-3 sm:px-5 sm:py-4"
        onSubmit={ev => {
          ev.preventDefault();
          void handleSendMessage();
        }}
      >
        <input
          aria-label={t("interactive.chatPlaceholder")}
          placeholder={t("interactive.chatPlaceholder")}
          value={inputMessage}
          onChange={ev => setInputMessage(ev.target.value)}
          maxLength={2000}
          className="h-12 min-w-0 flex-1 rounded-arena-card border border-arena-border bg-arena-surface px-4 text-arena-section placeholder:text-arena-text-sec focus-visible:outline-2 focus-visible:outline-arena-primary"
        />
        <button
          type="submit"
          className="press grid size-12 shrink-0 place-items-center rounded-arena-card bg-arena-primary text-arena-on-primary disabled:bg-arena-surface-el disabled:text-arena-text-sec"
          disabled={sending || !inputMessage.trim()}
          aria-busy={sending}
          aria-label={t("interactive.sendMessage")}
        >
          <Send size={20} aria-hidden />
        </button>
      </form>
    </div>
  );
}
