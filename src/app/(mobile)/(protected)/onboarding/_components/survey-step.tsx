"use client";

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import type { UserRole } from "@/actions/onboarding.actions";
import { Cta } from "@/components/arena/cta";
import { NationalityFlag } from "@/components/arena/nationality-flag";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getRegionDisplayName,
  PROFILE_COUNTRY_CODES,
} from "@/lib/profile-details";
import { cn } from "@/lib/utils";
import { toggleSurveyChoice } from "./survey-choices";

const CAPTAIN_INTENTION_OPTIONS = [
  "organize_games",
  "payments",
  "grow_team",
  "stats",
  "communication",
  "competitions",
] as const;

const ATHLETE_INTENTION_OPTIONS = [
  "stats",
  "competitions",
  "payments",
  "communication",
] as const;

const CAPTAIN_CONTEXT_OPTIONS = [
  "new_team",
  "casual",
  "league",
  "migrated",
  "manual",
] as const;

const ATHLETE_CONTEXT_OPTIONS = ["casual", "league", "migrated"] as const;

type IntentionSlug = (typeof CAPTAIN_INTENTION_OPTIONS)[number];
type ContextSlug = (typeof CAPTAIN_CONTEXT_OPTIONS)[number];

export interface SurveyDraft {
  intentions: string[];
  context: ContextSlug | null;
  nationality?: string;
}

interface SurveyStepProps {
  draft: SurveyDraft;
  setDraft: (draft: SurveyDraft) => void;
  question: "intentions" | "context" | "both";
  onNext: () => void;
  onBack: () => void;
  role: UserRole;
  onSubmit: (
    intentions: string[],
    context: string,
    nationality?: string,
  ) => Promise<void>;
  onSkip: () => void;
}

interface TagChipProps {
  label: string;
  selected: boolean;
  onClick: () => void;
}

function TagChip({ label, selected, onClick }: TagChipProps) {
  return (
    <motion.button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.12, ease: [0.4, 0, 0.2, 1] }}
      className={cn(
        "min-h-11 cursor-pointer rounded-[10px] border px-3 py-2.5 text-left text-[12px] arena-pilot:text-base font-semibold leading-snug transition-all duration-200",
        selected
          ? "border-arena-primary bg-arena-primary/10 text-arena-primary shadow-[0_0_22px_rgba(124,255,79,.10)]"
          : "border-arena-border bg-arena-surface text-arena-text-sec hover:border-arena-primary/40 hover:bg-arena-surface-el",
      )}
    >
      {label}
    </motion.button>
  );
}

export function SurveyStep({
  role,
  onSubmit,
  onSkip,
  question,
  onNext,
  onBack,
  draft,
  setDraft,
}: SurveyStepProps) {
  const t = useTranslations("onboarding.survey");
  const common = useTranslations("common");
  const cta = useTranslations("onboarding.cta");
  const locale = useLocale();
  const { intentions, context, nationality = "" } = draft;
  const [submitting, setSubmitting] = useState(false);

  const intentionOptions =
    role === "athlete" ? ATHLETE_INTENTION_OPTIONS : CAPTAIN_INTENTION_OPTIONS;
  const contextOptions =
    role === "athlete" ? ATHLETE_CONTEXT_OPTIONS : CAPTAIN_CONTEXT_OPTIONS;

  function toggleIntention(slug: IntentionSlug) {
    setDraft({ ...draft, intentions: toggleSurveyChoice(intentions, slug) });
  }

  async function handleSubmit() {
    setSubmitting(true);
    try {
      await onSubmit(intentions, context ?? "", nationality || undefined);
    } catch {
      // Error copy is rendered by the parent onboarding shell.
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative w-full max-w-[480px]" data-role={role}>
      <div className="mb-8 flex items-center justify-between px-1">
        <div>
          <h1 className="font-sora text-[26px] font-extrabold leading-tight text-arena-text">
            {t("header")}
          </h1>
          <p className="mt-1.5 text-[13px] arena-pilot:text-base leading-relaxed text-arena-text-sec">
            {t("tagline")}
          </p>
        </div>

        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-1.5 w-1.5 rounded-full bg-arena-primary" />
          <span className="h-1.5 w-5 rounded-full bg-arena-primary" />
        </div>
      </div>

      <div className="space-y-6">
        <section hidden={question === "context"}>
          <div className="mb-3 flex items-end justify-between gap-3 arena-pilot:flex-wrap">
            <h2 className="font-sora text-[15px] arena-pilot:text-base font-bold text-arena-text">
              {t("q1Label")}
            </h2>
            <span className="shrink-0 text-[10px] arena-pilot:text-sm font-bold tracking-[0.12em] text-arena-text-muted uppercase">
              {t("q1Hint")}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {intentionOptions.map(slug => (
              <TagChip
                key={slug}
                label={t(`intentions.${slug}`)}
                selected={intentions.includes(slug)}
                onClick={() => toggleIntention(slug)}
              />
            ))}
          </div>
        </section>

        <section hidden={question === "intentions"}>
          <h2 className="mb-3 font-sora text-[15px] arena-pilot:text-base font-bold text-arena-text">
            {t("q2Label")}
          </h2>

          <div className="grid grid-cols-1 gap-2.5">
            {contextOptions.map(slug => (
              <TagChip
                key={slug}
                label={t(`context.${slug}`)}
                selected={context === slug}
                onClick={() => setDraft({ ...draft, context: slug })}
              />
            ))}
          </div>
        </section>

        <section hidden={question === "intentions"}>
          <div className="mb-2.5 flex items-end justify-between gap-3">
            <h2 className="font-sora text-[15px] arena-pilot:text-base font-bold text-arena-text">
              {t("nationalityLabel")}
            </h2>
            <span className="shrink-0 text-[10px] arena-pilot:text-xs font-bold tracking-[0.12em] text-arena-text-muted uppercase">
              {t("nationalityOptional")}
            </span>
          </div>
          <Select
            value={nationality || "__none__"}
            onValueChange={value =>
              setDraft({
                ...draft,
                nationality: value === "__none__" ? "" : value,
              })
            }
          >
            <SelectTrigger
              aria-label={t("nationalityLabel")}
              className="h-11 rounded-xl border-arena-border bg-arena-surface px-3.5 text-arena-text hover:border-arena-primary/40"
              style={{ borderRadius: "12px" }}
            >
              <SelectValue>
                <span className="flex items-center gap-2.5">
                  <NationalityFlag
                    nationality={nationality || null}
                    undefinedLabel={t("nationalityUndefined")}
                    size={18}
                  />
                  <span className="truncate">
                    {nationality
                      ? getRegionDisplayName(nationality, locale)
                      : t("nationalityUndefined")}
                  </span>
                </span>
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="border-arena-border bg-arena-surface text-arena-text">
              <SelectItem value="__none__">
                <span className="flex items-center gap-2.5">
                  <NationalityFlag
                    nationality={null}
                    undefinedLabel={t("nationalityUndefined")}
                    size={18}
                  />
                  <span className="text-arena-text-sec">
                    {t("nationalityUndefined")}
                  </span>
                </span>
              </SelectItem>
              {PROFILE_COUNTRY_CODES.map(code => (
                <SelectItem key={code} value={code}>
                  <span className="flex items-center gap-2.5">
                    <NationalityFlag nationality={code} size={18} />
                    <span>{getRegionDisplayName(code, locale)}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </section>
      </div>

      {question !== "both" && (
        <button
          type="button"
          className="press mt-3 min-h-11 px-3 text-base font-semibold text-arena-text"
          disabled={submitting}
          onClick={onBack}
        >
          {common("back")}
        </button>
      )}
      <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row">
        <Cta
          type="button"
          onClick={onSkip}
          disabled={submitting}
          variant="ghost"
          size="lg"
          className="sm:flex-1"
        >
          {t("skip")}
        </Cta>

        <Cta
          type="button"
          onClick={question === "intentions" ? onNext : handleSubmit}
          disabled={submitting}
          size="lg"
          className="gap-2 shadow-[0_0_20px_rgba(124,255,79,0.25)] sm:flex-1"
        >
          {question === "intentions"
            ? cta("continue")
            : submitting
              ? t("submitting")
              : t("submit")}
          {!submitting && <ArrowRight size={16} strokeWidth={2.5} />}
        </Cta>
      </div>
    </div>
  );
}
