"use client";

import { Check, PencilLine } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import "./secretary-shared.css";

function focusReview(node: HTMLTextAreaElement | null) {
  node?.focus();
}

export function SecretaryDraft({
  draft,
  onDone,
}: {
  draft: string;
  onDone: (message: string) => void;
}) {
  const t = useTranslations("homeSecretary.demo");
  const site = useTranslations("touchline");
  const [review, setReview] = useState<string | null>(null);
  const reviewButton = useRef<HTMLButtonElement>(null);

  function closeReview() {
    setReview(null);
    reviewButton.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <div className="pilot-tools">
        <span id="pilot-draft">{site("draft")}</span>
        <button
          type="button"
          className="press"
          ref={reviewButton}
          aria-expanded={review !== null}
          aria-controls="pilot-message"
          onClick={() => (review === null ? setReview(draft) : closeReview())}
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
                onDone(review.trim());
                closeReview();
              }}
            >
              <Check size={17} aria-hidden />
              {t("done")}
            </button>
          </>
        )}
      </div>
    </>
  );
}
