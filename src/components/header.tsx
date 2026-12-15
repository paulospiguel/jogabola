"use client";

import { Badge, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { UserMenu } from "@/components/arena/user-menu";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { MAIN_DOMAIN } from "@/configs";
import menuHome from "@/constants/menu-home";
import { useHeaderButtons } from "@/hooks/use-header-buttons";
import { useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import LanguageSelector from "./language-selector";
import { Logo } from "./logo";

export default function Header() {
  const { data: session } = useSession();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();
  const isHome = pathname === "/";
  const { buttons, isLoading } = useHeaderButtons();

  const t = useTranslations();

  const logoHref =
    session?.user?.id && !isLoading && buttons.length > 0 && buttons[0].href
      ? buttons[0].href
      : "/";

  return (
    <header
      className={cn(
        "fixed top-0 right-0 left-0 z-50 px-4 py-4 transition-all duration-300",
      )}
    >
      <div
        className={cn(
          "mx-auto flex w-full max-w-7xl items-center justify-between rounded-[28px] border px-4 py-2 transition-all duration-300 md:px-6 md:py-2.5",
          "border-arena-border bg-white/95 shadow-sm backdrop-blur-md",
        )}
      >
        <div className="flex items-center gap-4 lg:gap-6">
          <div className="flex items-center space-x-2">
            <Logo
              size="small"
              variant="default"
              href={logoHref}
              priority
              className="h-11 w-16 shrink-0 md:h-12 md:w-20"
            />
          </div>

          {isHome ? (
            <HomeAnchorNav className="hidden lg:flex" />
          ) : (
            <Navbar className="hidden lg:flex" />
          )}
        </div>

        <div className="flex items-center gap-3 lg:gap-4">
          {isHome && !session?.user && !isLoading && (
            <Link
              href="/auth"
              className="press inline-flex min-h-11 items-center px-2 text-sm font-semibold text-arena-text hover:underline"
            >
              {t("header.signIn")}
            </Link>
          )}
          {!isLoading &&
            buttons.map(button => {
              const key = button.href || button.label;
              if (button.href) {
                return (
                  <Link
                    key={key}
                    href={button.href}
                    className={cn(
                      "hidden rounded-full px-5 py-2.5 whitespace-nowrap no-underline transition-colors duration-300 lg:block",
                      button.variant === "primary"
                        ? "bg-arena-primary font-semibold text-arena-on-primary hover:bg-arena-primary/90"
                        : "border border-arena-border bg-arena-surface font-medium text-arena-text-sec hover:text-arena-text",
                    )}
                  >
                    {button.label.includes("header.")
                      ? t(button.label)
                      : button.label}
                  </Link>
                );
              }
              return (
                <Button
                  key={key}
                  onClick={button.onClick}
                  variant="ghost"
                  className={cn(
                    "hidden rounded-full px-5 py-2.5 whitespace-nowrap no-underline transition-colors duration-300 lg:flex",
                    button.variant === "primary"
                      ? "bg-arena-primary font-semibold text-arena-on-primary hover:bg-arena-primary/90"
                      : "border border-arena-border bg-arena-surface font-medium text-arena-text-sec hover:text-arena-text",
                  )}
                >
                  {button.label.includes("header.")
                    ? t(button.label)
                    : button.label}
                </Button>
              );
            })}

          {session?.user && !isHome && (
            <div className="hidden lg:block">
              <UserMenu
                onlyAvatar
                showDashboardLink
                user={
                  session.user as {
                    id: string | number;
                    name: string;
                    email: string;
                    image?: string | null;
                  }
                }
              />
            </div>
          )}

          <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={cn(
                  "rounded-2xl border border-white/8 bg-white/4 p-2 transition-colors duration-300 hover:bg-arena-surface-el lg:hidden",
                  "text-arena-text border-arena-border bg-arena-bg hover:bg-arena-surface-el",
                )}
                aria-label={t("arena.header.openMenu")}
              >
                <Menu size={24} />
              </Button>
            </SheetTrigger>
            <SheetContent
              side={"right"}
              className="border-arena-border bg-arena-bg text-arena-text [&>button:last-child]:text-arena-text h-dvh w-full max-w-sm border-l p-5 shadow-[0_25px_60px_-40px_rgba(124,255,79,0.25)] backdrop-blur-xl"
            >
              <div className="border-arena-border flex items-center justify-between border-b pb-4">
                <SheetTitle className="text-xl font-semibold text-arena-text">
                  {t("common.menu")}
                </SheetTitle>
              </div>

              {isHome ? (
                <div className="flex-1 overflow-y-auto py-6">
                  <HomeAnchorNav
                    className="flex-col items-start space-y-2 text-base font-medium"
                    onItemClick={() => setIsMenuOpen(false)}
                  />
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto py-6">
                  <Navbar
                    className="flex-col items-start space-y-3 text-base font-medium"
                    onItemClick={() => setIsMenuOpen(false)}
                  />
                </div>
              )}

              <SheetFooter className="border-arena-border flex-col gap-3 border-t pt-4">
                {session?.user && !isHome && (
                  <div className="flex flex-col items-center gap-4 py-4">
                    <UserMenu
                      user={
                        session.user as {
                          id: string | number;
                          name: string;
                          email: string;
                          image?: string | null;
                        }
                      }
                    />
                    <div className="flex flex-col items-center">
                      <p className="text-sm font-medium text-arena-text">
                        {session.user.name}
                      </p>
                      <p className="text-xs text-arena-text-muted">
                        {session.user.email}
                      </p>
                    </div>
                  </div>
                )}
                {!isLoading &&
                  buttons.map(button => {
                    const key = button.href || button.label;
                    if (button.href) {
                      return (
                        <SheetClose key={key} asChild>
                          <Link
                            href={button.href}
                            className={cn(
                              "w-full rounded-full px-4 py-3 text-center text-sm no-underline transition-colors duration-300",
                              button.variant === "primary"
                                ? "bg-arena-primary font-semibold text-arena-on-primary hover:bg-arena-primary/90"
                                : "border border-arena-border bg-arena-surface text-arena-text hover:bg-arena-surface-el",
                            )}
                          >
                            {button.label.includes("header.")
                              ? t(button.label)
                              : button.label}
                          </Link>
                        </SheetClose>
                      );
                    }
                    return (
                      <SheetClose key={key} asChild>
                        <Button
                          onClick={button.onClick}
                          variant="ghost"
                          className={cn(
                            "w-full rounded-full px-4 py-3 text-sm transition-colors duration-300",
                            button.variant === "primary"
                              ? "bg-arena-primary font-semibold text-arena-on-primary hover:bg-arena-primary/90"
                              : "border border-arena-border bg-arena-surface text-arena-text hover:bg-arena-surface-el",
                          )}
                        >
                          {button.label.includes("header.")
                            ? t(button.label)
                            : button.label}
                        </Button>
                      </SheetClose>
                    );
                  })}

                <div className="flex w-full items-center justify-center gap-4 pt-2">
                  <LanguageSelector />
                </div>
              </SheetFooter>
            </SheetContent>
          </Sheet>

          <div className="hidden lg:flex items-center">
            <LanguageSelector />
          </div>
        </div>
      </div>
    </header>
  );
}

const Navbar = ({
  className,
  onItemClick,
}: {
  className?: string;
  onItemClick?: () => void;
}) => {
  const t = useTranslations();
  const pathname = usePathname();

  const getTextColors = () => {
    return {
      default: "text-arena-text-sec font-medium",
      hover: "hover:text-arena-text transition-colors",
    };
  };

  const colors = getTextColors();
  const isMobile = className?.includes("flex-col");

  return (
    <nav
      className={cn(
        "flex items-center text-sm transition-colors duration-300",
        !isMobile && "gap-1 lg:flex-row xl:gap-2",
        colors.default,
        className,
      )}
    >
      {menuHome.header.map(item => {
        const key = item.label;
        const href = item.isExternal
          ? `https://${item.href}.${MAIN_DOMAIN}`
          : item.href;
        const isActive = pathname === item.href;

        const LinkComponent = isMobile ? (
          <SheetClose key={key} asChild>
            <Link
              href={href}
              onClick={onItemClick}
              className={cn(
                "press relative flex w-full cursor-pointer items-center gap-2 rounded-2xl border border-transparent px-4 py-3 text-left no-underline transition-colors duration-300",
                isActive
                  ? "border-arena-primary/25 bg-arena-surface-el text-arena-primary"
                  : "text-arena-text-sec hover:border-arena-border hover:bg-arena-surface-el hover:text-arena-text",
              )}
            >
              {item.icon && (
                <item.icon
                  className={cn(
                    "h-5 w-5",
                    isActive ? "text-arena-primary" : "text-arena-text-muted",
                  )}
                />
              )}
              <span className="flex-1">{t(item.label)}</span>
              {item.isNew && (
                <Badge className="rounded-full px-1 text-[10px] font-bold">
                  {t("header.new")}
                </Badge>
              )}
            </Link>
          </SheetClose>
        ) : (
          <Link
            key={key}
            href={href}
            className={cn(
              "press relative flex min-h-11 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-2 no-underline transition-colors duration-300 xl:px-3",
              isActive && "bg-arena-surface-el text-arena-primary",
              colors.hover,
            )}
          >
            {item.icon && <item.icon className="h-6 w-6" />}
            {t(item.label)}
            {item.isNew && (
              <span className="absolute -top-2 -right-5 rounded bg-arena-highlight px-1 text-[10px] font-bold text-arena-on-primary">
                {t("header.new")}
              </span>
            )}
          </Link>
        );

        return LinkComponent;
      })}
    </nav>
  );
};

const HOME_ANCHORS = [
  { href: "/#produto", key: "product" },
  { href: "/#secretario", key: "evolution" },
  { href: "/#impacto", key: "impact" },
  { href: "/#planos", key: "plans" },
] as const;

const HomeAnchorNav = ({
  className,
  onItemClick,
}: {
  className?: string;
  onItemClick?: () => void;
}) => {
  const t = useTranslations("homePage.nav");
  const isMobile = className?.includes("flex-col");

  return (
    <nav
      className={cn(
        "flex items-center gap-1 text-sm font-medium text-arena-text-sec",
        !isMobile && "lg:flex-row",
        className,
      )}
    >
      {HOME_ANCHORS.map(item =>
        isMobile ? (
          <SheetClose key={item.href} asChild>
            <a
              href={item.href}
              onClick={onItemClick}
              className="press flex w-full items-center rounded-2xl border border-transparent px-4 py-3 text-left text-arena-text-sec no-underline transition-colors hover:border-arena-border hover:bg-arena-surface hover:text-arena-text"
            >
              {t(item.key)}
            </a>
          </SheetClose>
        ) : (
          <a
            key={item.href}
            href={item.href}
            className="press inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-3 py-2 text-arena-text-sec no-underline transition-colors hover:bg-arena-surface/70 hover:text-arena-text"
          >
            {t(item.key)}
          </a>
        ),
      )}
    </nav>
  );
};
