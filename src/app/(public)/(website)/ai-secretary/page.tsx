import {
  ArrowDown,
  ClipboardCheck,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { FEATURES } from "@/lib/features";
import { SecretarySignal } from "../_components/secretary-signal";
import { SiteLink } from "../_components/site-links";
import { pageMetadata } from "../_components/site-metadata";
import { CallupDemo } from "./callup-demo";
import "./secretary-page.css";

function SecretaryOpening() {
  const t = useTranslations("touchline");
  return (
    <section className="secretary-opening">
      <div className="secretary-photo">
        <Image
          src="/images/website/capitao.webp"
          alt=""
          fill
          sizes="100vw"
          priority
        />
        <SecretarySignal />
      </div>
      <div className="secretary-promise">
        <p>
          <Sparkles size={19} aria-hidden />
          {t("pilot")}
        </p>
        <h1>
          {t("secretary.lead")} <em>{t("secretary.accent")}</em>
        </h1>
        <p>{t("secretary.intro")}</p>
        <a className="site-cta press" href="#evolution">
          {t("secretary.explore")}
          <ArrowDown aria-hidden size={19} />
        </a>
      </div>
    </section>
  );
}

const controls = [
  { title: "doubtTitle", body: "doubt", Icon: ClipboardCheck },
  {
    title: "accessTitle",
    body: FEATURES.clubCalendar ? "access" : "teamAccess",
    Icon: LockKeyhole,
  },
  { title: "budgetTitle", body: "budget", Icon: ShieldCheck },
] as const;

function PilotControl() {
  const t = useTranslations("touchline");
  return (
    <section className="secretary-control" id="control">
      <div className="secretary-team">
        <Image
          src="/images/website/huddle.webp"
          fill
          alt=""
          sizes="(min-width: 760px) 48vw, 100vw"
        />
        <h2>{t("control")}</h2>
      </div>
      <div>
        {controls.map(({ title, body, Icon }) => (
          <article key={title}>
            <Icon size={25} aria-hidden />
            <h3>{t(title)}</h3>
            <p>{t(body)}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function AiSecretaryPage() {
  const t = useTranslations("touchline");
  return (
    <main className="site-pages secretary-page">
      <SecretaryOpening />
      <CallupDemo />
      <PilotControl />
      <section className="site-end">
        <h2>{t("try")}</h2>
        <p>{t("general")}</p>
        <SiteLink primary href="/waitlist">
          {t("list")}
        </SiteLink>
        <SiteLink href="/roadmap">{t("seeRoad")}</SiteLink>
      </section>
    </main>
  );
}

export const generateMetadata = pageMetadata("ai-secretary");
