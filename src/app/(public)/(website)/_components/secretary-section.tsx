"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useAnalytics } from "@/providers/analytics";
import { CONFIRMED, useSampleSquad } from "./sample-squad";
import { SecretaryLiveSignal } from "./secretary-live-signal";
import "./secretary.css";

const REPLIES = ["yes", "maybe", "silent"] as const;
type Reply = (typeof REPLIES)[number];

function SecretaryDemo() {
  const t = useTranslations("home.secretary");
  const demo = useTranslations("homeSecretary.demo");
  const draftLabel = useTranslations("touchline")("draft");
  const [reply, setReply] = useState<Reply>("maybe");
  const [pulse, setPulse] = useState(0);
  const [approved, setApproved] = useState(false);
  const asked = useSampleSquad()[1];

  function answer(next: Reply) {
    setReply(next);
    setApproved(false);
    setPulse(value => value + 1);
  }

  return (
    <>
      <fieldset className="ask">
        <legend>
          <Image
            src="/images/tiago-avatar.webp"
            alt=""
            width={40}
            height={40}
          />
          {t("try", { name: asked.firstName })}
        </legend>
        <div className="ops">
          {REPLIES.map(option => (
            <button
              key={option}
              className="press"
              type="button"
              aria-pressed={reply === option}
              onClick={() => answer(option)}
            >
              {demo(option)}
            </button>
          ))}
        </div>
      </fieldset>
      <SecretaryLiveSignal pulse={pulse} />
      <div className="out">
        <div aria-live="polite" aria-atomic="true">
          <small>
            {demo("tally", {
              count: reply === "yes" ? CONFIRMED + 1 : CONFIRMED,
            })}
          </small>
          <h3>{demo(`${reply}Read`)}</h3>
          <div className="dr">
            <small>{draftLabel}</small>
            <p>{demo(`${reply}Draft`)}</p>
          </div>
        </div>
        <div className="r">
          <small>{t("simulation")}</small>
          <button
            type="button"
            className="btn press"
            aria-pressed={approved}
            onClick={() => setApproved(value => !value)}
          >
            {t(approved ? "approved" : "approve")}
          </button>
        </div>
      </div>
    </>
  );
}

export function SecretarySection() {
  const t = useTranslations("home.secretary");
  const site = useTranslations("homeSecretary");
  const { logEvent } = useAnalytics();

  return (
    <section id="secretary" aria-labelledby="secretary-title" className="sec">
      <Image
        src="/images/website/capitao.webp"
        alt=""
        width={1376}
        height={768}
        sizes="(max-width: 1000px) 710px, 100vw"
      />
      <div className="wrap desk">
        <div>
          <h2 id="secretary-title">
            {t("lead")} <em>{t("accent")}</em>
          </h2>
          <p className="lead">{t("body")}</p>
          <SecretaryDemo />
          <div className="cta ends">
            <Link
              href="/waitlist"
              className="btn lime press"
              onClick={() =>
                logEvent("landing_cta_clicked", undefined, {
                  location: "secretary_pilot",
                  destination: "waitlist",
                })
              }
            >
              {site("cta")}
            </Link>
            <Link className="lnk press" href="/ai-secretary">
              {site("learn")}
              <ArrowRight className="i" aria-hidden />
            </Link>
          </div>
          <p className="st">{t("state")}</p>
        </div>
      </div>
    </section>
  );
}
