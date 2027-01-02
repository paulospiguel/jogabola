"use client";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { BottomSheet } from "./bottom-sheet";
import { GoalNet } from "./motion/goal-net";

interface Props {
  created: { id: number; title: string; count: number };
  onClose: () => void;
}

export function CreateEventSuccess({ created, onClose }: Props) {
  const t = useTranslations("arenaCreateEvent");
  const workflow = useTranslations("callupWorkflow");
  const home = useTranslations("arenaDashboard.panorama");
  return (
    <BottomSheet
      title={t("success")}
      onClose={onClose}
      closeOnOutsideClick={false}
    >
      <div className="callup-success min-h-0 overflow-y-auto overscroll-contain text-center text-arena-text">
        <GoalNet className="mb-3" />
        <h2 className="jb-font-esports wrap-anywhere text-arena-display font-bold">
          {created.title}
        </h2>
        <p className="mb-5 mt-2 text-arena-body text-arena-text-sec">
          {created.count
            ? workflow("inviteSent", { count: created.count })
            : t("ticket.noInvites")}
        </p>
        <Link
          href={`/arena/events/${created.id}`}
          onClick={onClose}
          className="press flex min-h-12 items-center justify-center gap-2 rounded-arena-control bg-arena-primary p-2 font-bold text-arena-on-primary"
        >
          {home("openCallup")}
          <ArrowRight size={18} aria-hidden />
        </Link>
      </div>
    </BottomSheet>
  );
}
