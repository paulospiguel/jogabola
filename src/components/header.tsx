"use client";
import { Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useEntryLabel } from "@/app/(public)/(website)/_components/home-action";
import { useSiteEntry } from "@/app/(public)/(website)/_components/site-navigation";
import { SiteThemeToggle } from "@/app/(public)/(website)/_components/site-theme";
import logo from "@/assets/logos/jogabola-logo.svg";
import logoWhite from "@/assets/logos/jogabola-white.svg";
import { FEATURES } from "@/lib/features";
import { cn } from "@/lib/utils";

import LanguageSelector from "./language-selector";

/** The home header floats over the hero photo until the page is scrolled. */
function useScrolledPastHero(active: boolean) {
  const [passed, setPassed] = useState(false);
  useEffect(() => {
    if (!active) return;
    const check = () => setPassed(scrollY > innerHeight * 0.6);
    check();
    addEventListener("scroll", check, { passive: true });
    return () => removeEventListener("scroll", check);
  }, [active]);
  return passed;
}

/** Closes on Escape and returns focus to the button that opened the menu. */
function useMobileMenu() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    const wide = matchMedia("(min-width: 1181px)");
    const collapse = () => setOpen(false);
    document.body.style.overflow = "hidden";
    addEventListener("keydown", close);
    wide.addEventListener("change", collapse);
    return () => {
      document.body.style.overflow = "";
      removeEventListener("keydown", close);
      wide.removeEventListener("change", collapse);
    };
  }, [open]);
  return { open, setOpen, trigger };
}

export default function Header() {
  const { session, isPending, href } = useSiteEntry();
  const entryLabel = useEntryLabel();
  const t = useTranslations();
  const path = usePathname();
  const home = path === "/";
  const scrolled = useScrolledPastHero(home);
  const { open, setOpen, trigger } = useMobileMenu();
  const links = home
    ? [
        ["/#product", t("homePage.nav.product")],
        ["/#impact", t("home.nav.who")],
        ...(FEATURES.clubCalendar ? [["/#club", t("home.nav.club")]] : []),
        ["/#secretary", t("homePage.nav.evolution")],
        ["/#plans", t("homePage.nav.plans")],
        ["/#faq", t("home.nav.faq")],
      ]
    : [
        ["/", t("menu.home")],
        ["/pricing", t("footer.links.plans")],
        ["/ai-secretary", t("homePage.nav.evolution")],
        ["/roadmap", t("footer.links.roadmap")],
        ["/contact", t("footer.links.contact")],
      ];
  const close = () => setOpen(false);
  const showSignIn = !isPending && !session;
  const showAction = !isPending && path !== href;
  return (
    <header
      className={cn(
        "ui top",
        home && "over",
        (!home || scrolled) && "on",
        open && "open",
      )}
    >
      <div className="wrap">
        <Link href="/" className="press" aria-label={t("home.nav.home")}>
          <Image className="logo w" src={logoWhite} alt="" unoptimized />
          <Image className="logo c" src={logo} alt="" unoptimized priority />
        </Link>
        <nav id="site-menu" aria-label={t("home.nav.main")}>
          {links.map(([url, text]) => (
            <Link
              className="press"
              key={url}
              href={url}
              aria-current={path === url ? "page" : undefined}
              onClick={close}
            >
              {text}
            </Link>
          ))}
          <div className="extra">
            {showAction && (
              <Link className="btn lime press" href={href} onClick={close}>
                {entryLabel}
              </Link>
            )}
            {showSignIn && (
              <Link className="btn quiet press" href="/auth" onClick={close}>
                {t("header.signIn")}
              </Link>
            )}
            <LanguageSelector />
          </div>
        </nav>
        <div className="end">
          <SiteThemeToggle />
          {showSignIn && (
            <Link className="enter press" href="/auth">
              {t("header.signIn")}
            </Link>
          )}
          {showAction && (
            <Link className="btn lime press" href={href}>
              {entryLabel}
            </Link>
          )}
          <button
            ref={trigger}
            type="button"
            className="ico menu press"
            aria-label={t("home.nav.menu")}
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen(!open)}
          >
            {open ? (
              <X className="i" aria-hidden />
            ) : (
              <Menu className="i" aria-hidden />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
