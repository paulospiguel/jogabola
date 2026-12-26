"use client";

import { Instagram } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { APP } from "@/constants/app";
import { XTwitter } from "./icons";
import LanguageSelector from "./language-selector";
import { Logo } from "./logo";

export default function Footer() {
  const t = useTranslations("footer");
  const translation = useTranslations();
  const currentYear = new Date().getFullYear();
  const socialLinks = [
    {
      icon: Instagram,
      href: APP.SOCIAL.INSTAGRAM,
      label: translation("contactPage.methods.instagram.label"),
    },
    {
      icon: XTwitter,
      href: APP.SOCIAL.TWITTER,
      label: translation("contactPage.methods.x.label"),
    },
  ];

  const links = [
    ["/#product", translation("insideGame.product")],
    ["/pricing", t("links.plans")],
    ["/ai-secretary", translation("homePage.nav.evolution")],
    ["/roadmap", t("links.roadmap")],
    ["/contact", t("links.contact")],
    ["/privacy", t("links.privacy")],
    ["/terms", t("links.terms")],
    ["/disclaimer", t("links.disclaimer")],
  ];
  return (
    <footer className="bg-white text-[#102e22] border-t border-[#e1e6e1] px-[5.3%]">
      <div className="mx-auto max-w-[1200px] py-3 text-sm">
        <div className="flex items-center justify-between py-4">
          <Logo href="/" className="w-20 h-12" />
          <LanguageSelector />
        </div>
        <div className="grid grid-flow-col grid-rows-5 grid-cols-2 gap-x-4 md:grid-rows-3 md:grid-cols-3 lg:grid-cols-5 lg:grid-rows-2">
          {links.map(([href, label]) => (
            <Link
              className="press flex min-h-11 items-center border-b border-[#e8ede8] hover:underline"
              key={href}
              href={href}
            >
              {label}
            </Link>
          ))}
          <button
            type="button"
            className="press min-h-11 text-left border-b border-[#e8ede8] hover:underline"
            onClick={() =>
              window.dispatchEvent(new Event("jb:open-cookie-settings"))
            }
          >
            {translation("insideGame.cookies")}
          </button>
        </div>
        <div className="mt-4 flex items-center border-t border-[#d6dfd6] pt-2">
          <p className="mr-auto text-[13px]">
            © {currentYear} {translation(APP.COMPANY.NAME)}
          </p>
          {socialLinks.map(({ label, href, icon: Icon }) => (
            <a
              target="_blank"
              rel="noopener noreferrer"
              key={label}
              href={href}
              aria-label={label}
              className="press grid size-11 place-items-center"
            >
              <Icon className="size-5" />
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
