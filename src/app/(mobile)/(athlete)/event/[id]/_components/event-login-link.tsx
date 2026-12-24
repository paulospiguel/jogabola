"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Not-found pages get no params, so the way back comes from the address. */
export function EventLoginLink({ label }: { label: string }) {
  return (
    <Link
      href={`/auth?next=${encodeURIComponent(usePathname())}`}
      className="press flex min-h-11 items-center rounded-arena-control bg-arena-primary px-5 font-bold text-arena-on-primary"
    >
      {label}
    </Link>
  );
}
