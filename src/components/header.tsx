"use client";
import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useSiteEntry } from "@/app/(public)/(website)/_components/site-navigation";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { FEATURES } from "@/lib/features";

import LanguageSelector from "./language-selector";
import { Logo } from "./logo";

export default function Header() {
  const { session, isPending, href } = useSiteEntry();
  const t = useTranslations();
  const path = usePathname();
  const home = path === "/";
  const label =
    href === "/waitlist"
      ? t("touchline.list")
      : href === "/arena"
        ? t("header.arena")
        : t("header.launchJourney");
  const links = home
    ? [
        ["/#product", t("homePage.nav.product")],
        [
          "/#impact",
          t(FEATURES.clubCalendar ? "homePage.nav.impact" : "entry.team"),
        ],
        ["/#secretary", t("homePage.nav.evolution")],
        ["/#plans", t("homePage.nav.plans")],
      ]
    : [
        ["/", t("menu.home")],
        ["/pricing", t("footer.links.plans")],
        ["/ai-secretary", t("homePage.nav.evolution")],
        ["/roadmap", t("footer.links.roadmap")],
        ["/contact", t("footer.links.contact")],
      ];
  const action = (mobile = false) => (
    <Link
      className={
        mobile
          ? "press w-full rounded-full bg-[#087a48] py-3 text-center text-sm font-bold text-white"
          : "press hidden min-h-12 items-center rounded-full bg-[#087a48] px-5 text-sm font-bold text-white lg:flex"
      }
      href={href}
    >
      {label}
    </Link>
  );
  const showAction = !isPending && path !== href;
  return (
    <header className="sticky top-0 z-40 bg-[#fbfbf7] px-[5.3%]">
      <div className="mx-auto flex h-[82px] max-w-[1200px] items-center gap-5">
        <Logo
          size="small"
          variant="default"
          href="/"
          priority
          className="h-14 w-[86px]"
        />
        <nav className="hidden items-center text-sm font-medium xl:flex">
          {links.map(([url, text]) => (
            <Link
              className="press inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-3 text-[#425e52] hover:bg-[#e9f3ec] aria-[current=page]:font-bold aria-[current=page]:text-[#087a48]"
              key={url}
              href={url}
              aria-current={path === url ? "page" : undefined}
            >
              {text}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 lg:gap-4">
          {!isPending && (!session || !home) && (
            <Link
              className="press inline-flex min-h-11 items-center px-2 text-sm font-semibold"
              href={session ? "/" : "/auth"}
            >
              {session ? t("menu.home") : t("header.signIn")}
            </Link>
          )}
          {showAction && action()}
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="press -mr-2 size-11 xl:hidden [&_svg]:size-6"
                aria-label={t("arena.header.openMenu")}
              >
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="flex h-dvh w-full max-w-sm flex-col overflow-y-auto bg-[#fbfbf7] p-5 text-[#102e22]"
            >
              <SheetTitle className="border-b pb-4 text-xl">
                {t("common.menu")}
              </SheetTitle>
              <nav className="flex flex-col">
                {links.map(([url, text]) => (
                  <SheetClose key={url} asChild>
                    <Link
                      className="press flex min-h-12 items-center border-b border-[#e1e6e1] font-medium aria-[current=page]:text-[#087a48]"
                      href={url}
                      aria-current={path === url ? "page" : undefined}
                    >
                      {text}
                    </Link>
                  </SheetClose>
                ))}
              </nav>
              <SheetFooter className="gap-4 p-0">
                {showAction && <SheetClose asChild>{action(true)}</SheetClose>}
                <div className="flex justify-center">
                  <LanguageSelector />
                </div>
              </SheetFooter>
            </SheetContent>
          </Sheet>
          <div className="hidden lg:flex">
            <LanguageSelector />
          </div>
        </div>
      </div>
    </header>
  );
}
