"use client";
import {
  Bell,
  Calendar,
  ChevronDown,
  ChevronLeft,
  Coins,
  Pencil,
  Plus,
  Save,
  Search,
  Shield,
  Shirt,
  User,
  Users,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import logo from "@/assets/logos/jogabola-logo.png";
import { ArenaPageSkeleton } from "@/components/arena/arena-page-skeleton";
import { AttendanceTicket } from "@/components/arena/attendance-ticket";
import { TacticalPitch } from "@/components/arena/tactical-pitch";
import { WeeklyAgenda } from "@/components/arena/weekly-agenda";
import { Button } from "@/components/ui/button";
import { Loader } from "@/components/ui/loader";
import { LoadingStatus, PageLoader } from "@/components/ui/page-loader";

const colors = [
  "#04114A",
  "#08120E",
  "#FFFFFF",
  "#16A34A",
  "#22C55E",
  "#C6FF00",
  "#E5E7EB",
  "#374151",
];
const tabs = [Users, Shirt, Calendar, Coins, User];
const names = ["Rui", "Ana", "Joel", "Marco"].map(name => ({ name }));
function Sample({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={n === 3 ? "states" : undefined}
      className="border-t border-slate-300 py-2.5"
    >
      <h2 className="mb-2 flex items-center gap-3 font-display text-2xl font-bold uppercase">
        <span className="-skew-x-12 rounded bg-[#c6ff00] px-2 text-xl">
          {String(n).padStart(2, "0")}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function LoadingStates() {
  const t = useTranslations("visualGuide");
  const common = useTranslations("common");

  return (
    <div className="grid grid-cols-1 gap-3">
      {(["light", "dark"] as const).map(theme => (
        <div
          key={theme}
          data-arena-theme={theme}
          className={
            "space-y-4 rounded-2xl border border-arena-border bg-arena-bg p-4 text-arena-text" +
            (theme === "dark" ? " dark" : "")
          }
        >
          <div className="flex flex-wrap items-end justify-around gap-2 text-arena-primary">
            <Loader />
            <Loader size="md" />
            <Loader size="lg" />
          </div>
          <PageLoader className="py-4" />
          <LoadingStatus label={common("updating")} />
          {/* Auto-height wrapper: .jb-page stretches to a sized parent. */}
          <div className="overflow-x-auto">
            <ArenaPageSkeleton variant="matches" />
          </div>
          <Button loading className="w-full">
            {t("saving")}
          </Button>
        </div>
      ))}
    </div>
  );
}

function Library() {
  const t = useTranslations("visualGuide");
  return (
    <div className="min-w-0 bg-white text-[#051335] p-4 sm:px-6 sm:py-3">
      <h1 className="flex items-center gap-4 border-b-4 border-green-700 pb-2 font-display font-bold text-4xl sm:text-6xl">
        <Image src={logo} className="w-1/4" alt="JogaBola" />
        {t("title")}
      </h1>
      <Sample n={1} title={t("type")}>
        <div className="flex items-center gap-6">
          <strong className="text-7xl sm:text-9xl leading-none font-display">
            Aa
          </strong>
          <div>
            <b className="font-display text-3xl">Barlow Condensed Bold</b>
            <p className="my-2">
              Manrope Regular / <strong>Bold</strong>
            </p>
            <p>0123456789</p>
          </div>
        </div>
      </Sample>
      <div className="grid gap-x-5 sm:grid-cols-[3fr_2fr]">
        <Sample n={2} title={t("colors")}>
          <div className="grid grid-cols-7 gap-1">
            {colors.map(c => (
              <div key={c} className="text-2xs tracking-tight font-bold">
                <div
                  className="rounded-lg border border-slate-300 mb-2 h-16"
                  style={{ background: c }}
                />
                {c}
              </div>
            ))}
          </div>
        </Sample>
        <Sample n={3} title={t("states")}>
          {(["yes", "pending", "due", "cancel"] as const).map((k, i) => (
            <div
              key={k}
              className={
                "mb-1 rounded-full px-3 py-1 text-xs font-bold " +
                [
                  "bg-green-100",
                  "bg-yellow-100",
                  "bg-orange-100",
                  "bg-red-100",
                ][i]
              }
            >
              ● {t(k)}
            </div>
          ))}
        </Sample>
      </div>
      <div className="grid sm:grid-cols-2 gap-x-5">
        <Sample n={4} title={t("buttons")}>
          <div className="grid grid-cols-2 font-display font-bold">
            {[false, true].map(d => (
              <div
                key={String(d)}
                className={
                  "grid p-2 gap-2 rounded-lg " +
                  (d ? "bg-arena-night text-white" : "")
                }
              >
                {[Plus, Pencil, Save].map((Icon, i) => (
                  <span
                    key={Icon.displayName}
                    className={
                      "rounded-md flex items-center justify-between p-2 " +
                      (i === 0
                        ? d
                          ? "bg-[#c6ff00] text-black"
                          : "bg-green-700 text-white"
                        : i === 1
                          ? "border"
                          : "bg-gray-200 text-gray-600")
                    }
                  >
                    {t((["create", "edit", "save"] as const)[i])}
                    <Icon size={16} />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </Sample>
        <Sample n={5} title={t("fields")}>
          {["border-slate-300", "border-green-700", "border-red-600"].map(c => (
            <div
              key={c}
              className={`flex gap-2 p-2 border-2 rounded-lg mb-2 text-sm ${c}`}
            >
              <Search size={18} />
              {t("search")}
            </div>
          ))}
          <p className="text-red-700 text-xs">{t("error")}</p>
        </Sample>
        <Sample n={6} title={t("icons")}>
          <div className="flex justify-between">
            {[Calendar, Users, Shirt, Coins, Bell, User, Search].map(Icon => (
              <Icon key={Icon.displayName} />
            ))}
          </div>
        </Sample>
        <Sample n={7} title={t("space")}>
          <div className="flex items-end justify-between">
            {[4, 8, 12, 16, 24, 32, 48].map(s => (
              <div className="text-xs text-center" key={s}>
                <div
                  className="bg-green-600 mb-1"
                  style={{ width: s, height: s }}
                />
                {s}
              </div>
            ))}
          </div>
        </Sample>
      </div>
      <Sample n={8} title={t("cards")}>
        <div className="grid sm:grid-cols-2 gap-2">
          {["bg-white", "bg-arena-night text-white"].map(c => (
            <div
              key={c}
              className={`p-3 border rounded-lg flex gap-2 items-center ${c}`}
            >
              <div className="flex-1">
                <b className="font-display text-xl uppercase">
                  {t("training")}
                </b>
                <p className="text-xs">{t("field")}</p>
                <strong>12/14</strong>
              </div>
              <div className="w-2/5">
                <TacticalPitch />
              </div>
            </div>
          ))}
        </div>
      </Sample>
      <Sample n={9} title={t("loadingTitle")}>
        <LoadingStates />
      </Sample>
    </div>
  );
}
function Preview({
  dark,
  ticket,
  confirmed = false,
}: {
  dark: boolean;
  ticket?: boolean;
  confirmed?: boolean;
}) {
  const t = useTranslations("visualGuide");
  const locale = useLocale();
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(ticket);
  const [status, setStatus] = useState<string | null>(
    confirmed ? "confirmed" : null,
  );
  const events = [
    {
      id: 1,
      title: t("training"),
      location: t("field"),
      capacity: 14,
      date: new Date(2024, 9, 17, 21),
    },
    {
      id: 2,
      title: t("friendly"),
      location: t("field"),
      capacity: 14,
      date: new Date(2024, 9, 19, 10),
    },
  ];
  const current = events[index];
  return (
    <section
      data-arena-theme={dark ? "dark" : "light"}
      className={
        "flex min-w-0 flex-col rounded-[2rem] border-2 border-slate-400 px-4 py-6 sm:px-5 " +
        (dark ? "dark bg-arena-night text-white" : "bg-white text-[#04114a]")
      }
    >
      {open ? (
        <>
          <header className="mb-7 mt-10 flex items-center justify-between font-display font-bold text-2xl">
            <button
              type="button"
              className="press flex min-h-11 items-center gap-1"
              onClick={() => setOpen(false)}
            >
              <ChevronLeft />
              {t("call")}
            </button>
            <span className="flex items-center gap-1">
              <Shield />
              {t("club")}
            </span>
          </header>
          <AttendanceTicket
            titleLevel={2}
            title={current.title}
            location={current.location}
            date={current.date.toLocaleDateString(locale, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
            time={index ? "10h00" : "21h00"}
            training={!index}
            status={status}
            onConfirm={() => setStatus("confirmed")}
            onDecline={() =>
              setStatus(status === "confirmed" ? null : "unavailable")
            }
          />
        </>
      ) : (
        <>
          <header className="mb-4 flex items-center justify-between">
            <span className="flex items-center gap-3 border rounded-lg px-3 py-2 font-display font-bold text-xl">
              <Shield />
              {t("club")}
              <ChevronDown />
            </span>
            <Bell />
          </header>
          <WeeklyAgenda
            events={events}
            now={events[0].date}
            confirmed={index ? 8 : 12}
            pending={index ? 6 : 2}
            avatars={names}
            canManage
            activeIndex={index}
            onSelect={setIndex}
            onOpen={id => {
              setIndex(id - 1);
              setStatus(null);
              setOpen(true);
            }}
            payments={3}
            onPayments={() =>
              document.getElementById("states")?.scrollIntoView()
            }
          />
          <div className="mt-auto pt-5">
            <div className="flex justify-between border-t pt-2">
              {tabs.map((Icon, i) => (
                <span
                  key={Icon.displayName}
                  className={
                    "flex flex-col items-center gap-1 text-[11px] font-bold p-1 " +
                    (i === 2 ? "rounded-lg bg-lime-200 text-black" : "")
                  }
                >
                  <Icon size={20} />
                  {t(
                    (
                      [
                        "team",
                        "squad",
                        "events",
                        "payments",
                        "profile",
                      ] as const
                    )[i],
                  )}
                </span>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
export function VisualGuide() {
  const card = useTranslations("credentialActions");
  const t = useTranslations("visualGuide");
  return (
    <main className="mx-auto max-w-[1536px] bg-slate-100 font-sans text-[#04114a]">
      <p className="p-3 text-center text-sm">
        {t("demo")} ·{" "}
        <Link
          href="/design-system/player-card"
          className="inline-flex min-h-11 items-center underline"
        >
          {card("title")}
        </Link>{" "}
        ·{" "}
        <a
          className="inline-flex min-h-11 items-center underline"
          href="#tickets"
        >
          {t("tickets")}
        </a>
      </p>
      <div id="guide" className="grid xl:min-h-[1024px] xl:grid-cols-[45%_55%]">
        <Library />
        <div className="grid gap-3 p-2 md:grid-cols-2">
          <Preview dark={false} />
          <Preview dark />
        </div>
      </div>
      <div
        id="tickets"
        className="grid xl:min-h-[1024px] gap-3 p-3 lg:grid-cols-3"
      >
        <Preview ticket dark={false} />
        <Preview ticket dark />
        <Preview ticket dark confirmed />
      </div>
    </main>
  );
}
