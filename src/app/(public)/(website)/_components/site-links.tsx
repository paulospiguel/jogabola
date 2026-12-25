import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
export function SiteLink({
  href,
  children,
  primary = false,
}: {
  href: string;
  children: ReactNode;
  primary?: boolean;
}) {
  const Arrow = primary ? ArrowUpRight : ArrowRight;
  return (
    <Link
      href={href}
      className={primary ? "site-cta press" : "site-link press"}
    >
      {children}
      <Arrow aria-hidden size={18} />
    </Link>
  );
}
