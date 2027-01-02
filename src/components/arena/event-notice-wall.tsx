"use client";

import { formatDistanceToNow } from "date-fns";
import { enUS, es, fr, pt } from "date-fns/locale";
import { ChevronRight, Megaphone, Send, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import {
  createEventNotice,
  deleteEventNotice,
  getEventNotices,
} from "@/actions/notices.actions";
import { JbAvatar } from "@/components/arena/avatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Loader } from "@/components/ui/loader";
import { LoadingAnnouncement } from "@/components/ui/page-loader";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface Notice {
  id: number;
  message: string;
  type: string;
  createdAt: Date | null;
  author: {
    name: string | null;
    image: string | null;
  } | null;
}

interface EventNoticeWallProps {
  eventId: number;
  shareToken?: string;
  isManager?: boolean;
  collapsible?: boolean;
}

const LOCALE_MAP = {
  pt: pt,
  en: enUS,
  es: es,
  fr: fr,
};

export function EventNoticeWall({
  eventId,
  shareToken,
  isManager,
  collapsible,
}: EventNoticeWallProps) {
  const t = useTranslations("arenaEventDetail.noticeWall");
  const tCommon = useTranslations("common");
  const locale = useLocale() as keyof typeof LOCALE_MAP;
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [showInput, setShowInput] = useState(false);

  const loadNotices = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await getEventNotices(eventId, shareToken);
      if (res.success) {
        setNotices(res.data as unknown as Notice[]);
      } else {
        setLoadError(true);
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [eventId, shareToken]);

  useEffect(() => {
    void loadNotices();
  }, [loadNotices]);

  async function handleSend() {
    if (!message.trim()) return;
    setSending(true);
    setActionError(null);
    try {
      const res = await createEventNotice({
        matchSessionId: eventId,
        message: message.trim(),
        type: "info",
      });
      if (res.success) {
        setMessage("");
        setShowInput(false);
        await loadNotices();
      } else {
        setActionError(res.error || tCommon("error"));
      }
    } catch {
      setActionError(tCommon("error"));
    } finally {
      setSending(false);
    }
  }

  async function handleDelete(id: number) {
    setDeletingId(id);
    setActionError(null);
    try {
      const res = await deleteEventNotice(id);
      if (res.success) {
        await loadNotices();
      } else {
        setActionError(res.error || tCommon("error"));
      }
    } catch {
      setActionError(tCommon("error"));
    } finally {
      setDeletingId(null);
    }
  }

  const wall = (
    <section className="mb-6 flex flex-col gap-3 rounded-arena-card border border-arena-border/80 bg-arena-surface/40 p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Megaphone
            aria-hidden="true"
            size={16}
            className="shrink-0 text-arena-primary"
          />
          <h3 className="truncate text-arena-meta font-bold uppercase tracking-wider text-arena-text">
            {t("title")}
          </h3>
        </div>
        {isManager && !showInput && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setActionError(null);
              setShowInput(true);
            }}
            className="press h-8 shrink-0 rounded-arena-control px-2.5 text-arena-meta font-bold text-arena-primary hover:bg-arena-primary/10 hover:text-arena-primary"
          >
            + {t("send")}
          </Button>
        )}
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-arena-control border border-arena-danger/35 bg-arena-danger/10 px-3 py-2 text-arena-meta font-semibold text-arena-danger"
        >
          {actionError}
        </div>
      )}

      {showInput && (
        <div className="flex flex-col gap-2.5 rounded-arena-control border border-arena-primary/35 bg-arena-primary/5 p-3">
          <Textarea
            value={message}
            onChange={e => setMessage(e.target.value)}
            placeholder={t("placeholder")}
            disabled={sending}
            className="min-h-[80px] border-arena-border bg-arena-bg text-arena-body text-arena-text placeholder:text-arena-text-muted focus-visible:border-arena-primary"
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={sending}
              onClick={() => {
                setShowInput(false);
                setActionError(null);
              }}
              className="h-9 text-arena-meta text-arena-text-sec hover:bg-arena-surface-el hover:text-arena-text"
            >
              {tCommon("cancel")}
            </Button>
            <Button
              loading={sending}
              type="button"
              size="sm"
              disabled={sending || !message.trim()}
              onClick={handleSend}
              className="press h-9 bg-arena-primary text-arena-meta font-bold text-arena-bg hover:bg-arena-primary/90"
            >
              {t("send")}
              {!sending && <Send size={13} className="ml-1.5" />}
            </Button>
          </div>
        </div>
      )}

      {loading && notices.length === 0 ? (
        <>
          <LoadingAnnouncement />
          <Skeleton className="h-14 rounded-arena-control border border-arena-border/60 bg-arena-surface/70" />
        </>
      ) : loadError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-arena-control border border-arena-danger/35 bg-arena-danger/10 px-3.5 py-2.5 text-arena-meta text-arena-danger"
        >
          <span className="font-semibold">{tCommon("loadError")}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void loadNotices()}
            className="h-8 px-2.5 text-arena-meta font-bold text-arena-danger hover:bg-arena-danger/15 hover:text-arena-danger"
          >
            {tCommon("retry")}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {notices.length === 0 && !showInput && (
            <p className="rounded-arena-control border border-dashed border-arena-border py-4 text-center text-arena-meta text-arena-text-muted">
              {t("empty")}
            </p>
          )}
          {notices.map(notice => (
            <div
              key={notice.id}
              className={cn(
                "group relative flex flex-col gap-2 rounded-arena-control border p-3.5 transition-colors",
                "border-arena-border bg-arena-surface",
                notice.type === "urgent" &&
                  "border-arena-danger/35 bg-arena-danger/10",
                notice.type === "field_change" &&
                  "border-arena-warning/35 bg-arena-warning/10",
                notice.type === "info" &&
                  "border-arena-info/35 bg-arena-info/10",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-arena-body leading-relaxed text-arena-text">
                  {notice.message}
                </p>
                {isManager && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <button
                        aria-busy={deletingId === notice.id}
                        type="button"
                        disabled={deletingId === notice.id}
                        aria-label={t("delete")}
                        className="flex size-8 shrink-0 items-center justify-center rounded-arena-control text-arena-text-muted opacity-100 transition-all hover:bg-arena-danger/15 hover:text-arena-danger focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100 md:aria-busy:opacity-100"
                      >
                        {deletingId === notice.id ? (
                          <Loader className="size-3.5" />
                        ) : (
                          <Trash2 size={14} />
                        )}
                      </button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="border-arena-border bg-arena-surface shadow-2xl">
                      <AlertDialogHeader>
                        <AlertDialogTitle className="text-arena-text">
                          {t("delete")}
                        </AlertDialogTitle>
                        <AlertDialogDescription className="line-clamp-3 text-arena-text-sec">
                          {notice.message}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter className="flex-row gap-3">
                        <AlertDialogCancel className="mt-0 flex-1 border-arena-border bg-transparent text-arena-text hover:bg-arena-surface-el">
                          {tCommon("cancel")}
                        </AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => void handleDelete(notice.id)}
                          className="flex-1 bg-arena-danger text-white hover:bg-arena-danger/90"
                        >
                          {t("delete")}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>

              <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <JbAvatar
                    id={notice.author?.name || "A"}
                    name={notice.author?.name || t("unknownAuthor")}
                    image={notice.author?.image}
                    size={20}
                  />
                  <span className="truncate text-arena-label font-medium text-arena-text-sec">
                    {notice.author?.name || t("unknownAuthor")}
                  </span>
                </div>
                {notice.createdAt && (
                  <span className="shrink-0 text-arena-label text-arena-text-muted">
                    {formatDistanceToNow(new Date(notice.createdAt), {
                      addSuffix: true,
                      locale: LOCALE_MAP[locale] || pt,
                    })}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
  if (!collapsible || loadError || loading) return wall;
  if (!isManager && !notices.length) return null;
  return (
    <details className="fixture-notices">
      <summary className="press">
        <Megaphone size={18} />
        <span>{notices[0]?.message || t("title")}</span>
        <ChevronRight size={17} />
      </summary>
      {wall}
    </details>
  );
}
