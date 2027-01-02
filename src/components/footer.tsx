"use client";

import { Instagram, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { BallMark } from "@/app/(public)/(website)/_components/ball-mark";
import logoWhite from "@/assets/logos/jogabola-white.svg";
import { APP } from "@/constants/app";
import { FEATURES } from "@/lib/features";
import LanguageSelector from "./language-selector";

const SOCIAL = [
  { key: "instagram", icon: Instagram, href: APP.SOCIAL.INSTAGRAM },
  { key: "x", icon: X, href: APP.SOCIAL.TWITTER },
] as const;

export default function Footer() {
  const t = useTranslations();
  const columns = [
    {
      key: "product",
      links: [
        ["/#product", t("home.footer.how")],
        ["/pricing", t("homePage.nav.plans")],
        ["/roadmap", t("footer.links.roadmap")],
        ["/timer", t("home.footer.timer")],
      ],
    },
    {
      key: "club",
      links: [
        ...(FEATURES.clubCalendar ? [["/#club", t("home.footer.clubs")]] : []),
        ["/ai-secretary", t("homePage.nav.evolution")],
        ["/waitlist", t("home.footer.waitlist")],
      ],
    },
    {
      key: "help",
      links: [
        ["/#faq", t("home.nav.faq")],
        ["/contact", t("footer.links.contact")],
      ],
    },
    {
      key: "legal",
      links: [
        ["/privacy", t("footer.links.privacy")],
        ["/terms", t("footer.links.terms")],
        ["/disclaimer", t("footer.links.disclaimer")],
      ],
    },
  ] as const;

  return (
    <footer className="ui foot">
      <div className="wrap">
        <div className="ftop">
          <div className="fb">
            <Link href="/" className="press" aria-label={t("home.nav.home")}>
              <Image src={logoWhite} alt="" width={130} unoptimized />
            </Link>
            <p>{t("home.footer.tagline")}</p>
            <div className="soc">
              {SOCIAL.map(({ key, icon: Icon, href }) => (
                <a
                  key={key}
                  className="press"
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t(`contactPage.methods.${key}.label`)}
                >
                  <Icon className="i" aria-hidden />
                </a>
              ))}
            </div>
          </div>
          <nav aria-label={t("home.footer.label")}>
            {columns.map(({ key, links }) => (
              <div key={key}>
                <h2 id={`footer-${key}`}>{t(`home.footer.${key}`)}</h2>
                <ul aria-labelledby={`footer-${key}`}>
                  {links.map(([href, label]) => (
                    <li key={href}>
                      <Link className="press" href={href}>
                        {label}
                      </Link>
                    </li>
                  ))}
                  {key === "legal" && (
                    <li>
                      <button
                        type="button"
                        className="press"
                        onClick={() =>
                          window.dispatchEvent(
                            new Event("jb:open-cookie-settings"),
                          )
                        }
                      >
                        {t("insideGame.cookies")}
                      </button>
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <Link
          className="word press"
          href="/"
          aria-label={t("home.footer.top")}
          translate="no"
        >
          <span>jogabola</span>
          <BallMark />
          <span>app</span>
        </Link>
        <div className="fend">
          <span>
            © {new Date().getFullYear()} {t(APP.COMPANY.NAME)}
          </span>
          <LanguageSelector />
        </div>
      </div>
    </footer>
  );
}
