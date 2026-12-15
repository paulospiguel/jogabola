"use client";

import { Instagram } from "lucide-react";
import Link from "next/link";

import { useTranslations } from "next-intl";
import { APP } from "@/constants/app";
import { useHeaderButtons } from "@/hooks/use-header-buttons";
import { useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { XTwitter } from "./icons";
import { Logo } from "./logo";

type FooterProps = {
  className?: string;
};

export default function Footer({ className }: FooterProps) {
  const { data: session } = useSession();
  const { buttons, isLoading } = useHeaderButtons();
  const t = useTranslations("footer");
  const translation = useTranslations();

  const currentYear = new Date().getFullYear();

  const logoHref =
    session?.user?.id && !isLoading && buttons.length > 0 && buttons[0].href
      ? buttons[0].href
      : "/";

  const footerLinks = [
    {
      title: t("columns.product"),
      links: [
        { label: t("links.features"), href: "/#produto" },
        { label: t("links.plans"), href: "/pricing" },
        { label: t("links.roadmap"), href: "/roadmap" },
        { label: t("links.timer"), href: "/timer" },
      ],
    },
    {
      title: t("columns.institutional"),
      links: [
        { label: t("links.about"), href: "/#impacto" },
        { label: t("links.contact"), href: "/contact" },
      ],
    },
    {
      title: t("columns.legal"),
      links: [
        { label: t("links.terms"), href: "/terms" },
        { label: t("links.privacy"), href: "/privacy" },
        { label: t("links.disclaimer"), href: "/disclaimer" },
      ],
    },
  ];

  const socialLinks = [
    { icon: Instagram, href: APP.SOCIAL.INSTAGRAM, label: "Instagram" },
    { icon: XTwitter, href: APP.SOCIAL.TWITTER, label: "XTwitter" },
    // { icon: MessageSquare, href: APP.SOCIAL.DISCORD, label: "Discord" },
  ];

  return (
    <footer
      className={cn(
        "relative overflow-hidden border-t border-arena-border pt-8 pb-5 sm:pt-12 sm:pb-8",
        "bg-arena-surface",
        className,
      )}
    >
      <div className="relative z-10 container mx-auto max-w-7xl px-4 md:px-6">
        <div className="mb-5 grid gap-5 sm:mb-10 sm:gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="flex items-center gap-3">
              <Logo variant="default" className="h-16 w-28" href={logoHref} />
            </div>
            <p className="max-w-sm text-base leading-6 sm:leading-8 text-arena-text-sec">
              {t("description")}
            </p>
            <div className="flex gap-4">
              {socialLinks.map(social => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press flex h-12 w-12 items-center justify-center rounded-2xl border border-arena-border bg-white/4 text-arena-text-sec transition-colors duration-300 hover:border-arena-primary/50 hover:text-arena-primary active:scale-95"
                  aria-label={social.label}
                >
                  <social.icon className="h-6 w-6" />
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-8 lg:col-span-7">
            {footerLinks.map(column => (
              <div
                key={column.title}
                className="space-y-2 first:row-span-2 sm:space-y-4 sm:first:row-span-1"
              >
                <h2 className="text-xs font-bold tracking-[0.2em] text-arena-text-muted uppercase">
                  {column.title}
                </h2>
                <ul className="space-y-1">
                  {column.links.map(link => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="press inline-flex min-h-11 items-center text-sm font-medium text-arena-text-sec transition-colors hover:text-arena-text"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-2 border-t border-arena-border pt-4 sm:gap-8 sm:pt-10 md:flex-row">
          <p className="text-sm font-medium text-arena-text-muted">
            {t("copyright", {
              year: currentYear,
              company: translation(APP.COMPANY.NAME),
            })}
          </p>
          <button
            type="button"
            className="press min-h-11 text-sm text-arena-text-sec underline underline-offset-4 hover:text-arena-text"
            onClick={() =>
              window.dispatchEvent(new Event("jb:open-cookie-settings"))
            }
          >
            {t("links.cookies")}
          </button>
        </div>
      </div>
    </footer>
  );
}
