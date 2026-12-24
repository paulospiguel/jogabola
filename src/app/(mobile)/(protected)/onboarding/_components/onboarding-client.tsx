"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import {
  completeOnboarding,
  saveSurvey,
  type UserRole,
} from "@/actions/onboarding.actions";
import coachIcon from "@/assets/images/jb-coach.png";
import playerIcon from "@/assets/images/jb-player.png";
import { ArenaAppearance } from "@/components/arena/arena-appearance";
import { Cta } from "@/components/arena/cta";
import { ProgressBar } from "@/components/arena/progress-bar";
import { APP } from "@/constants/app";
import { useArenaTask } from "@/hooks/use-arena-task";
import { cn } from "@/lib/utils";
import { useAnalytics } from "@/providers/analytics";
import { useArenaTheme } from "@/providers/arena-theme";
import { OnboardingMenu } from "./onboarding-menu";
import { type SurveyDraft, SurveyStep } from "./survey-step";

type Step = "role" | "survey" | "context";

interface RoleCardLargeProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  selected: boolean;
  onClick: () => void;
  selectedLabel: string;
  enabled: boolean;
}

function RoleCardLarge({
  icon,
  title,
  description,
  selected,
  onClick,
  selectedLabel,
  enabled,
}: RoleCardLargeProps) {
  return (
    <motion.button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.12, ease: [0.4, 0, 0.2, 1] }}
      className={cn(
        "group relative w-full cursor-pointer overflow-hidden rounded-[18px] border p-4 text-left transition-all duration-300",
        selected
          ? "border-arena-primary bg-arena-primary/10 shadow-[0_0_34px_rgba(124,255,79,.14)]"
          : "border-arena-border bg-arena-surface/80 hover:border-arena-primary/35 hover:bg-arena-surface-el/80",
      )}
    >
      {selected && (
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,rgba(124,255,79,.18),transparent_36%),radial-gradient(circle_at_88%_100%,rgba(56,189,248,.10),transparent_42%)]" />
      )}

      {selected && (
        <span className="absolute top-3 right-3 flex size-6 items-center justify-center rounded-full bg-arena-primary text-arena-on-primary">
          <Check size={13} strokeWidth={2.8} aria-hidden="true" />
        </span>
      )}

      <div className="relative flex items-center gap-4">
        <div
          className={cn(
            "flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-[14px] border transition-all duration-300",
            selected
              ? "border-arena-primary/45 bg-arena-primary/15 shadow-[0_0_28px_rgba(124,255,79,.18)]"
              : "border-arena-border bg-arena-bg/65 group-hover:border-arena-primary/35",
          )}
        >
          {icon}
        </div>

        <div className={cn("min-w-0 flex-1", enabled && "pr-5 wrap-anywhere")}>
          <h3 className="font-sora text-[17px] font-extrabold leading-snug text-arena-text transition-colors duration-200">
            {title}
          </h3>
          <p
            className={cn(
              "mt-0.5 leading-relaxed text-arena-text-sec",
              enabled ? "text-base" : "text-[12px] arena-pilot:text-base",
            )}
          >
            {description}
          </p>
          {selected && enabled && (
            <p className="mt-1 text-sm font-semibold text-arena-primary">
              {selectedLabel}
            </p>
          )}
        </div>
      </div>
    </motion.button>
  );
}

interface OnboardingClientProps {
  userName: string | null;
}

export function OnboardingClient({ userName }: OnboardingClientProps) {
  const t = useTranslations("onboarding");
  const { enabled } = useArenaTheme();
  const trackTask = useArenaTask("onboarding");
  const { logEvent } = useAnalytics();
  const resolvedName = userName ?? t("defaultName");
  const [step, setStep] = useState<Step>("role");
  const [drafts, setDrafts] = useState<Record<UserRole, SurveyDraft>>({
    athlete: { intentions: [], context: null },
    captain: { intentions: [], context: null },
  });
  const [selected, setSelected] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stepNumber = step === "role" ? 1 : step === "survey" ? 2 : 3;
  const APP_NAME = APP.APP_NAME;

  const coachIconEl = (
    <Image
      src={coachIcon}
      alt=""
      width={56}
      height={56}
      className="h-full w-full object-contain"
    />
  );

  const playerIconEl = (
    <Image
      src={playerIcon}
      alt=""
      width={56}
      height={56}
      className="h-full w-full object-contain"
    />
  );

  async function handleRoleConfirm() {
    if (!selected || loading) return;
    trackTask("first_action");
    setLoading(true);
    setError(null);

    try {
      const result = await completeOnboarding(selected);
      if (!result.success) {
        trackTask("error");
        setError(t("errors.save"));
        return;
      }
      logEvent("onboarding_role_selected", undefined, { role: selected });
      setStep("survey");
    } catch {
      trackTask("error");
      setError(t("errors.unexpected"));
    } finally {
      setLoading(false);
    }
  }

  async function handleSurveySubmit(
    intentions: string[],
    context: string,
    nationality?: string,
  ) {
    setError(null);
    let errorMessage = t("errors.unexpected");

    try {
      const result = await saveSurvey({
        role: selected ?? "captain",
        intentions,
        context,
        nationality,
      });
      if (!result.success) {
        errorMessage = t("errors.surveySave");
        throw new Error("Survey save failed");
      }
      trackTask("completed");
      window.location.href = "/arena";
    } catch {
      trackTask("error");
      setError(errorMessage);
      throw new Error("Survey save failed");
    }
  }

  function handleSurveySkip() {
    trackTask("completed");
    window.location.href = "/arena";
  }

  return (
    <div
      className={cn(
        "relative flex min-h-screen items-center justify-center bg-arena-bg px-4 pb-12",
        enabled ? "flex-col pt-4" : "overflow-hidden pt-20",
      )}
    >
      {enabled && (
        <div className="relative z-40 mb-5 flex w-full max-w-[480px] justify-end pr-14">
          <ArenaAppearance compact />
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(124,255,79,.10),transparent_32%),radial-gradient(circle_at_82%_72%,rgba(56,189,248,.08),transparent_38%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(38,50,68,.18)_1px,transparent_1px),linear-gradient(90deg,rgba(38,50,68,.18)_1px,transparent_1px)] bg-[size:72px_72px] opacity-40 [mask-image:radial-gradient(circle_at_center,black_25%,transparent_78%)]" />

      <div className="absolute top-4 right-4 z-50">
        <OnboardingMenu />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
        className="relative w-full max-w-[480px]"
      >
        <div className="mb-6">
          {enabled && (
            <p
              className="mb-2 text-sm font-semibold text-arena-text-sec"
              aria-live="polite"
            >
              {t("pilot.step", { step: stepNumber })}
            </p>
          )}
          <ProgressBar
            value={stepNumber}
            max={enabled ? 3 : 2}
            showPercent={false}
          />
        </div>

        <AnimatePresence mode="wait">
          {step === "role" ? (
            <motion.div
              key="role"
              initial={{ opacity: 0, x: 0 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -60 }}
              transition={{ duration: 0.24, ease: [0.4, 0, 0.2, 1] }}
            >
              {enabled ? (
                <h1 className="jb-title mb-5 text-2xl leading-tight text-arena-text">
                  {t("pilot.question")}
                </h1>
              ) : (
                <div className="mb-8 px-1">
                  <p className="mb-1.5 text-[10px] arena-pilot:text-sm font-bold tracking-[0.16em] text-arena-text-muted uppercase">
                    {t("header.eyebrow")}
                  </p>
                  <h1 className="mb-2 font-sora text-[28px] font-extrabold lowercase leading-none tracking-tight text-arena-text">
                    {APP_NAME.toLowerCase()}
                  </h1>
                  <p className="mb-1 text-[13px] arena-pilot:text-base font-semibold text-arena-text">
                    {t("header.greeting", { name: resolvedName })}
                  </p>
                  <p className="text-[13px] arena-pilot:text-base text-arena-text-sec">
                    {t("header.description")}
                  </p>
                </div>
              )}

              <div className="mb-7 flex flex-col gap-3">
                <RoleCardLarge
                  icon={coachIconEl}
                  title={t(enabled ? "pilot.captain" : "roles.coach.title")}
                  description={t("roles.coach.description")}
                  selected={selected === "captain"}
                  onClick={() => !loading && setSelected("captain")}
                  selectedLabel={t("badge.selected")}
                  enabled={enabled}
                />

                <RoleCardLarge
                  icon={playerIconEl}
                  title={t("roles.athlete.title")}
                  description={t("roles.athlete.description")}
                  selected={selected === "athlete"}
                  onClick={() => !loading && setSelected("athlete")}
                  selectedLabel={t("badge.selected")}
                  enabled={enabled}
                />
              </div>

              <Cta
                type="button"
                onClick={handleRoleConfirm}
                disabled={!selected}
                loading={loading}
                fullWidth
                size="lg"
                className={cn(
                  selected &&
                    !loading &&
                    "shadow-[0_0_20px_rgba(124,255,79,0.25)]",
                )}
              >
                {loading ? t("cta.saving") : t("cta.continue")}
              </Cta>

              <p
                className={cn(
                  "mt-5 text-center",
                  enabled
                    ? "text-sm text-arena-text-sec"
                    : "text-[11px] arena-pilot:text-sm text-arena-text-muted/60",
                )}
              >
                {t("footer.changeLater")}
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="survey"
              initial={{ opacity: 0, x: 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -60 }}
              transition={{ duration: 0.24, ease: [0.4, 0, 0.2, 1] }}
            >
              <SurveyStep
                role={selected ?? "captain"}
                question={
                  enabled
                    ? step === "survey"
                      ? "intentions"
                      : "context"
                    : "both"
                }
                draft={drafts[selected ?? "captain"]}
                setDraft={draft =>
                  setDrafts(current => ({
                    ...current,
                    [selected ?? "captain"]: draft,
                  }))
                }
                onNext={() => setStep("context")}
                onBack={() => {
                  setError(null);
                  setStep(step === "context" ? "survey" : "role");
                }}
                onSubmit={handleSurveySubmit}
                onSkip={handleSurveySkip}
              />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {error && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="alert"
              className="mt-4 text-center text-sm text-arena-danger"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
