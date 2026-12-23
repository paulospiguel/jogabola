"use client";
import { ArrowUpRight, Clock, LockKeyhole } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useAnalytics } from "@/providers/analytics";
export function SecretarySection() {
  const t = useTranslations("insideGame");
  const s = useTranslations("homeSecretary");
  const { logEvent } = useAnalytics();
  return (
    <section id="secretary" className="game-pilot">
      <div className="game-copy">
        <strong>{s("pilot")}</strong>
        <h2>{t("missing")}</h2>
        <p>{t("secretary")}</p>
      </div>
      <div className="game-board">
        <Image
          alt=""
          src="/images/website/board.webp"
          fill
          sizes="(min-width: 600px) 610px, 126vw"
        />
        <div className="game-paper">
          <small>{s("example")}</small>
          <div>
            <strong>{t("player")}</strong>
            <span>
              <Clock size={14} aria-hidden />
              {t("pending")}
            </span>
          </div>
          <p>{t("reply")}</p>
          <p>{t("suggest")}</p>
          <b>{t("draft")}</b>
          <blockquote>{t("ask")}</blockquote>
          <footer>
            <LockKeyhole size={18} aria-hidden />
            {s("notice")}
          </footer>
        </div>
      </div>
      <div className="game-wait">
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
          {s("cta")}
          <ArrowUpRight aria-hidden size={19} />
        </Link>
        <Link
          className="press inline-flex min-h-11 items-center underline underline-offset-4"
          href="/ai"
        >
          {s("learn")}
        </Link>
      </div>
    </section>
  );
}
