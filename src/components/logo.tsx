"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type React from "react";
import type { ComponentProps } from "react";
import logo from "@/assets/logos/jogabola-logo.svg";
import logoWhite from "@/assets/logos/jogabola-white.svg";
import newLogoAnimated from "@/assets/logos/logo_animado.gif";
import { APP } from "@/constants/app";
import { cn } from "@/lib/utils";

const sizes = {
  mini: "w-16 h-20",
  small: "h-24 w-28",
  medium: "h-28 w-48",
  large: "h-36 w-72",
  header: "h-8 w-24",
} as const;

type LogoProps = {
  className?: ComponentProps<"div">["className"];
  size?: keyof typeof sizes;
  isAnimate?: boolean;
  variant?: "white" | "default";
  isBeta?: boolean;
  href?: string;
  priority?: boolean;
};

const imageColors = {
  white: logoWhite,
  default: logo,
};

export const Logo: React.FC<LogoProps> = ({
  variant,
  className,
  isAnimate,
  isBeta,
  size = "medium",
  href,
  priority = false,
}) => {
  const t = useTranslations();
  const logoSize = sizes[size];
  let logotipo: StaticImageData;

  if (isAnimate) {
    logotipo = newLogoAnimated;
  } else {
    switch (variant) {
      case "white":
        logotipo = imageColors.white;
        break;
      default:
        logotipo = imageColors.default;
        break;
    }
  }

  const content = (
    <>
      <Image
        unoptimized
        src={logotipo}
        alt={t(APP.COMPANY.NAME)}
        fill
        loading="eager"
        priority={priority}
        sizes="(max-width: 768px) 40vw, 200px"
        className="object-contain"
      />
      <span className="sr-only">
        {t(APP.COMPANY.NAME)} — {t(APP.COMPANY.SLOGAN)}
      </span>
    </>
  );

  if (!href) {
    return (
      <div className={cn("relative flex", logoSize, className)}>{content}</div>
    );
  }

  const headerBetaInline = Boolean(isBeta && size === "header");
  const linkSizing = headerBetaInline ? "items-center gap-1.5" : logoSize;

  return (
    <Link
      href={href}
      className={cn("press relative flex", linkSizing, className)}
    >
      {headerBetaInline ? (
        <span className={cn("relative block shrink-0", logoSize)}>
          {content}
        </span>
      ) : (
        content
      )}

      {isBeta && (
        <span
          className={cn(
            "rounded-full border border-arena-primary/25 bg-arena-primary/10 font-bold tracking-widest text-arena-primary uppercase",
            size === "header"
              ? "shrink-0 px-1.5 py-0.5 text-[10px] leading-none"
              : "absolute -right-4 top-3 px-2 py-0.5 text-[10px]",
          )}
        >
          {t("common.betaLabel")}
        </span>
      )}
    </Link>
  );
};
