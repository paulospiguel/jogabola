import { ArrowUpRight, Instagram, Mail } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { XTwitter } from "@/components/icons";
import { APP } from "@/constants/app";
import { FEATURES } from "@/lib/features";
import { pageMetadata } from "../_components/site-metadata";
import { SiteShot } from "../_components/site-shot";
export default function ContactPage() {
  const t = useTranslations("contactPage");
  const s = useTranslations("touchline");
  const email = `mailto:${APP.CONTACT.SUPPORT_EMAIL}`;
  const social = [
    {
      label: t("methods.instagram.label"),
      icon: Instagram,
      href: APP.SOCIAL.INSTAGRAM,
      handle: APP.CONTACT.INSTAGRAM_HANDLE,
    },
    {
      label: t("methods.x.label"),
      icon: XTwitter,
      href: APP.SOCIAL.TWITTER,
      handle: APP.CONTACT.X_HANDLE,
    },
  ];
  const french = useLocale() === "fr";
  return (
    <main className="site-pages site-contact">
      <SiteShot kind="contact">
        <h1>
          {s("talk")}
          {!french && " "}
          <em>{s("us")}</em>
        </h1>
      </SiteShot>
      <section aria-label={t("title")}>
        <p>{s(FEATURES.clubCalendar ? "contact" : "teamContact")}</p>
        <a className="site-email press" href={email}>
          <Mail aria-hidden />
          <span>
            {s("send")}
            <strong>{APP.CONTACT.SUPPORT_EMAIL}</strong>
          </span>
          <ArrowUpRight size={20} aria-hidden />
        </a>
        {social.map(({ label, icon: Icon, href, handle }) => (
          <a
            key={href}
            className="site-social press"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon aria-hidden className="size-5" />
            <b>{label}</b>
            <span>{handle}</span>
            <ArrowUpRight size={20} aria-hidden />
          </a>
        ))}
      </section>
      <section className="site-offer" id="champion">
        <h2>{s("champion")}</h2>
        <p>{s("clubs")}</p>
        <a
          className="press site-link"
          href={`${email}?subject=${encodeURIComponent(s("champion"))}`}
        >
          {s("proposal")}
          <ArrowUpRight size={18} aria-hidden />
        </a>
      </section>
    </main>
  );
}

export const generateMetadata = pageMetadata("contact");
