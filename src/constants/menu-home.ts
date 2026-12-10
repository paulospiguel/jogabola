import type { TypeIcon } from "lucide-react";

const menuHome = {
  header: [
    {
      label: "menu.home",
      href: "/",
      icon: null,
    },
    { label: "menu.features", href: "/#produto", icon: null },
    { label: "menu.pricing", href: "/pricing", icon: null },
    { label: "menu.roadmap", href: "/roadmap", icon: null },
    { label: "menu.timer", href: "/timer", icon: null },
    { label: "menu.contact", href: "/contact", icon: null },
  ],
  footer: [
    {
      label: "menu.home",
      href: "/",
      icon: null,
    },
    {
      label: "menu.privacyAndTerms",
      href: "/",
      icon: null,
    },
  ],
} as {
  header: {
    label: string;
    href: string;
    isNew?: boolean;
    icon: typeof TypeIcon | null;
    isExternal?: boolean;
  }[];
  footer: {
    label: string;
    href: string;
    isNew?: boolean;
    icon: typeof TypeIcon | null;
    isExternal?: boolean;
  }[];
};

export default menuHome;
