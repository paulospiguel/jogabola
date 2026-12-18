"use client";

import { CalendarCheck2, Check, CircleDollarSign, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { SectionHeading, SectionShell } from "./section-shell";

type TaskKey = "availability" | "costs" | "roster";

interface TaskContent {
  label: string;
  title: string;
  description: string;
  outcome: string;
  rows: { name: string; detail: string; state: string }[];
}

const TASKS = [
  { key: "availability", icon: CalendarCheck2 },
  { key: "costs", icon: CircleDollarSign },
  { key: "roster", icon: Users },
] as const;

export function ProductShowcaseSection() {
  const t = useTranslations("homeProduct");
  const [activeTask, setActiveTask] = useState<TaskKey>("availability");
  const content = t.raw(`tasks.${activeTask}`) as TaskContent;

  return (
    <SectionShell
      id="product"
      label={t("kicker")}
      className="border-t-0 bg-[#f5f8f5] px-5 py-10 text-[#102e22] sm:px-8 md:px-10 lg:px-16 lg:py-24 [&>div]:max-w-[1200px]"
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_0.7fr] lg:items-end">
        <SectionHeading className="text-[#102e22]">
          {t("titlePrefix")}{" "}
          <span className="text-[#087a48]">{t("titleAccent")}</span>
        </SectionHeading>
        <p className="max-w-xl text-base leading-7 text-[#456253]">
          {t("subtitle")}
        </p>
      </div>

      <div className="mt-5 overflow-hidden rounded-[24px] border border-[#d8e4da] bg-white shadow-[0_20px_70px_rgba(16,46,34,0.08)]">
        <fieldset
          className="flex flex-wrap gap-2 border-b border-[#e4ece5] p-3 sm:p-4"
          aria-label={t("tabsAriaLabel")}
        >
          {TASKS.map(({ key, icon: Icon }) => {
            const selected = activeTask === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveTask(key)}
                className={cn(
                  "press inline-flex min-h-11 items-center gap-2 rounded-full border px-2 sm:px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087a48]",
                  selected
                    ? "border-[#087a48] bg-[#087a48] text-white"
                    : "border-[#d8e4da] bg-white text-[#456253] hover:border-[#087a48] hover:text-[#102e22]",
                )}
              >
                <Icon aria-hidden="true" className="hidden size-4 sm:block" />
                {t(`tabs.${key}`)}
              </button>
            );
          })}
        </fieldset>

        <div className="grid md:grid-cols-[0.85fr_1.15fr]">
          <div className="p-5 sm:p-7 lg:p-9">
            <p className="text-xs font-bold tracking-[0.14em] text-[#087a48] uppercase">
              {content.label}
            </p>
            <h3 className="mt-3 font-sora text-2xl leading-tight font-bold tracking-tight text-[#102e22] sm:text-3xl">
              {content.title}
            </h3>
            <p className="mt-3 text-base leading-6 text-[#456253]">
              {content.description}
            </p>
            <div className="mt-3 flex items-start gap-3 rounded-2xl bg-[#edf5ee] p-4 text-sm leading-6 text-[#102e22]">
              <Check
                aria-hidden="true"
                className="mt-1 size-4 shrink-0 text-[#087a48]"
              />
              <span>{content.outcome}</span>
            </div>
          </div>

          <div className="border-t border-[#e4ece5] bg-[#f8faf8] p-2 sm:p-6 md:border-t-0 md:border-l">
            <div className="rounded-2xl border border-[#dce7de] bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3 border-b border-[#e8eee9] pb-4">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#496456] uppercase">
                    {t("previewLabel")}
                  </p>
                </div>
                <span className="rounded-full bg-[#e6f4e9] px-3 py-1 text-xs font-bold text-[#087a48]">
                  {t("previewStatus")}
                </span>
              </div>
              <ul className="divide-y divide-[#e8eee9]" aria-live="polite">
                {content.rows.map(row => (
                  <li
                    key={row.name}
                    className="flex min-h-[60px] items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold text-[#102e22]">
                        {row.name}
                      </p>
                      <p className="mt-0.5 text-xs text-[#496456]">
                        {row.detail}
                      </p>
                    </div>
                    <span className="max-w-[48%] rounded-full bg-[#f0f5f1] px-2.5 py-1 text-xs font-semibold text-[#456253]">
                      {row.state}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-3 px-1 text-xs leading-5 text-[#496456]">
              {t("previewFootnote")}
            </p>
          </div>
        </div>
      </div>
    </SectionShell>
  );
}
