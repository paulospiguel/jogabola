"use client";

import {
  ArrowUpRight,
  Check,
  LockKeyhole,
  PencilLine,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { useAnalytics } from "@/providers/analytics";
import { SecretarySignal } from "./secretary-signal";
import "./secretary.css";

const replies = ["yes", "maybe", "silent"] as const;
const tallyMarks = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
type Reply = (typeof replies)[number];

function focusReview(node: HTMLTextAreaElement | null) {
  node?.focus();
}

function SecretaryDemo() {
  const t = useTranslations("homeSecretary.demo");
  const site = useTranslations("touchline");
  const [reply, setReply] = useState<Reply>("maybe");
  const [edits, setEdits] = useState<Partial<Record<Reply, string>>>({});
  const [review, setReview] = useState<string | null>(null);
  const reviewButton = useRef<HTMLButtonElement>(null);
  const count = reply === "yes" ? 9 : 8;
  const draft = edits[reply] ?? t(`${reply}Draft`);

  function closeReview() {
    setReview(null);
    reviewButton.current?.focus({ preventScroll: true });
  }

  return (
    <div className="pilot-demo">
      <div className="pilot-pitch">
        <Image
          src="/images/website/stadium.webp"
          fill
          sizes="(min-width: 760px) 55vw, 100vw"
          alt=""
        />
      </div>
      <div className="pilot-interaction">
        <p className="pilot-match">{site("sample")}</p>
        <fieldset>
          <legend>
            <Image
              src="/images/tiago-avatar.webp"
              alt=""
              width={36}
              height={36}
            />
            {t("try")}
          </legend>
          <div className="pilot-replies">
            {replies.map(option => (
              <button
                key={option}
                className="press"
                type="button"
                aria-pressed={reply === option}
                onClick={() => {
                  if (reply === option) return;
                  setReview(null);
                  setReply(option);
                }}
              >
                {t(option)}
              </button>
            ))}
          </div>
        </fieldset>
        <SecretarySignal key={reply} />
        <div className="pilot-result">
          <div aria-live="polite" aria-atomic="true">
            <div className="pilot-tally">
              <Sparkles size={18} aria-hidden />
              {t("tally", { count })}
              <span aria-hidden="true">
                {tallyMarks.map(mark => (
                  <i key={mark} data-confirmed={mark <= count} />
                ))}
              </span>
            </div>
            <h3 key={reply}>{t(`${reply}Read`)}</h3>
          </div>
          <div className="pilot-tools">
            <span id="pilot-draft">{site("draft")}</span>
            <button
              type="button"
              className="press"
              ref={reviewButton}
              aria-expanded={review !== null}
              aria-controls="pilot-message"
              onClick={() =>
                review === null ? setReview(draft) : closeReview()
              }
            >
              {review === null && <PencilLine size={15} aria-hidden />}
              {t(review === null ? "review" : "cancel")}
            </button>
          </div>
          <div id="pilot-message">
            {review === null ? (
              <p>{draft}</p>
            ) : (
              <>
                <textarea
                  ref={focusReview}
                  autoComplete="off"
                  rows={3}
                  aria-labelledby="pilot-draft"
                  aria-describedby="pilot-notice"
                  maxLength={240}
                  value={review}
                  onKeyDown={event => {
                    if (event.key === "Escape") closeReview();
                  }}
                  onChange={event => setReview(event.target.value)}
                />
                <button
                  className="press"
                  type="button"
                  disabled={!review.trim()}
                  onClick={() => {
                    setEdits({ ...edits, [reply]: review.trim() });
                    closeReview();
                  }}
                >
                  <Check size={17} aria-hidden />
                  {t("done")}
                </button>
              </>
            )}
          </div>
        </div>
        <small id="pilot-notice">
          <LockKeyhole size={14} aria-hidden />
          {t("preview")}
        </small>
      </div>
    </div>
  );
}

export function SecretarySection() {
  const ui = useTranslations();
  const t = useTranslations("homeSecretary");
  const locale = useLocale();
  const { logEvent } = useAnalytics();

  return (
    <section
      id="secretary"
      aria-labelledby="pilot-title"
      className="game-pilot"
    >
      <div className="pilot-copy">
        <p className="pilot-label">
          <Sparkles aria-hidden size={21} />
          {ui("homePage.nav.evolution")}
          <span>{ui("touchline.pilot")}</span>
        </p>
        <h2 id="pilot-title">
          {t("demo.lead")} <em>{t("demo.payoff")}</em>
        </h2>
        <p>{t("demo.body")}</p>
      </div>
      <SecretaryDemo key={locale} />
      <div className="pilot-links">
        <Link
          href="/waitlist"
          className="press game-action"
          onClick={() =>
            logEvent("landing_cta_clicked", undefined, {
              location: "secretary_pilot",
              destination: "waitlist",
            })
          }
        >
          {t("cta")}
          <ArrowUpRight aria-hidden size={19} />
        </Link>
        <Link className="press" href="/ai">
          {t("learn")}
        </Link>
        <p>{ui("touchline.general")}</p>
      </div>
    </section>
  );
}
