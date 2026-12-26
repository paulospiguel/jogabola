"use client";
import { ArrowLeft, ArrowRight, CircleAlert, UsersRound } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import {
  completeOnboarding,
  saveOnboardingRole,
} from "@/actions/onboarding.actions";
import { ArenaIcon } from "@/components/arena/arena-icon";
import { Cta } from "@/components/arena/cta";
import { Logo } from "@/components/logo";
import { useArenaTask } from "@/hooks/use-arena-task";
import type { SurveyDraft, UserRole } from "@/lib/onboarding";
import {
  type ManagementIntent,
  onboardingDestination,
} from "@/lib/onboarding-continuation";
import { useAnalytics } from "@/providers/analytics";
import { OnboardingMenu } from "./onboarding-menu";
import { RoleCards, SurveyStep } from "./survey-step";

type Step = 1 | 2 | 3;
type Operation = "role" | "save" | "skip";
type Failure = Extract<
  Awaited<ReturnType<typeof completeOnboarding>>,
  { success: false }
>["reason"];

export function OnboardingClient({
  initialRole,
  initialIntent,
  accountId,
}: {
  accountId: string;
  initialRole: UserRole | null;
  initialIntent: ManagementIntent | null;
}) {
  const t = useTranslations("entry");
  const o = useTranslations("onboarding");
  const common = useTranslations("common");
  const track = useArenaTask("onboarding");
  const { logEvent } = useAnalytics();
  const [step, setStep] = useState<Step>(initialRole ? 2 : 1);
  const [selected, select] = useState<UserRole | null>(initialRole);
  const [drafts, setDrafts] = useState<Record<UserRole, SurveyDraft>>({
    captain: {
      intentions: [],
      context: "",
      managementIntent: initialIntent ?? undefined,
    },
    athlete: { intentions: [], context: "" },
  });
  const [pending, setPending] = useState<Operation | null>(null);
  const [error, setError] = useState<Operation | Failure | null>(null);
  const submitting = useRef(false);
  const [destination, setDestination] = useState<ReturnType<
    typeof onboardingDestination
  > | null>(null);
  const leaving = destination !== null;
  const [backwards, setBackwards] = useState(false);
  const previous = useRef(step);
  const title = useRef<HTMLHeadingElement>(null);
  const focusError = useRef<HTMLParagraphElement>(null);
  const athlete = selected === "athlete";
  const busy = !!pending || leaving;
  const draft = selected && drafts[selected];
  const hasAnswers = !!(
    draft &&
    (draft.intentions.length ||
      draft.context ||
      draft.nationality ||
      (step === 3 && draft.managementIntent))
  );
  const refresh = error === "sessionChanged" || error === "invalid";
  const completed =
    error === "alreadyCompleted" ||
    error === "alreadySaved" ||
    error === "alreadySkipped";
  const locked = busy || refresh || completed;
  const count = draft?.intentions.length ?? 0;

  useEffect(() => {
    if (previous.current === step) return;
    previous.current = step;
    title.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);
  useEffect(() => {
    if (error) focusError.current?.focus();
  }, [error]);
  useEffect(() => {
    if (!destination) return;
    const timer = setTimeout(
      () => window.location.replace(destination),
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 340,
    );
    return () => clearTimeout(timer);
  }, [destination]);
  function move(next: Step) {
    setError(null);
    setBackwards(next < step);
    setStep(next);
  }
  async function proceed(operation: Operation) {
    if (!selected || locked || submitting.current) return;
    submitting.current = true;
    setPending(operation);
    setError(null);
    try {
      track("first_action");
      const answers =
        operation === "save" && hasAnswers
          ? { role: selected, ...drafts[selected] }
          : undefined;
      const result =
        operation === "role"
          ? await saveOnboardingRole(accountId, selected)
          : await completeOnboarding(accountId, selected, answers);
      if (!result.success) {
        if (result.reason === "roleChanged") move(1);
        setError(result.reason);
        track("error");
        return;
      }
      if (operation === "role") {
        move(2);
        logEvent("onboarding_role_selected", undefined, { role: selected });
      } else {
        setDestination(onboardingDestination(answers));
        track("completed");
      }
    } catch {
      setError(operation);
      track("error");
    } finally {
      submitting.current = false;
      setPending(null);
    }
  }

  const question =
    step === 1
      ? t("roleTitle")
      : step === 2
        ? t("goalTitle")
        : athlete
          ? t("athleteTitle")
          : t("startTitle");
  function advance() {
    if (refresh) window.location.reload();
    else if (completed) setDestination("/arena");
    else if (step === 2) move(3);
    else void proceed(step === 1 ? "role" : "save");
  }
  function primaryLabel() {
    if (refresh) return t("refresh");
    if (completed) return t("goToArena");
    if (error === "role" || error === "save") return t("retry");
    if (step === 3) return hasAnswers ? t("finish") : t("goToArena");
    return o("cta.continue");
  }
  function errorLabel(reason: Operation | Failure) {
    if (reason === "role") return o("errors.save");
    if (reason === "save") return t("saveError");
    if (reason === "skip") return t("skipError");
    return t(reason);
  }
  return (
    <main className="journey" data-step={step} data-back={backwards}>
      <header className="journey-head">
        {step > 1 && !refresh && !completed && (
          <button
            type="button"
            className="press journey-back"
            disabled={busy}
            onClick={() => move(step === 3 ? 2 : 1)}
          >
            <ArrowLeft size={22} aria-hidden />
            {common("back")}
          </button>
        )}
        <div className="journey-brand">
          <Logo className="h-[50px] w-[88px]" priority />
          <Logo className="h-[50px] w-[88px]" variant="white" />
        </div>
        <OnboardingMenu disabled={locked} />
      </header>
      <div className="journey-progress">
        <div aria-live="polite">
          <b>{o("pilot.step", { step })}</b>
          <span>
            {step === 1 ? t("role") : t(athlete ? "athlete" : "captain")}
          </span>
        </div>
        <div aria-hidden>
          {[1, 2, 3].map(n => (
            <i data-filled={n <= step} key={n} />
          ))}
        </div>
      </div>
      <section key={step} className="journey-stage">
        <div className="journey-heading">
          <div className="journey-mural" aria-hidden>
            <Image
              src={
                step === 1
                  ? "/images/website/huddle.webp"
                  : step === 2
                    ? "/images/website/field-mobile.webp"
                    : "/images/website/tunel.webp"
              }
              sizes="(max-width: 899px) 1px, 42vw"
              alt=""
              fill
            />
          </div>
          <h1 tabIndex={-1} ref={title}>
            {question}
          </h1>
          {step === 3 && (
            <p>{athlete ? t("athleteHint") : t("optionalHint")}</p>
          )}
        </div>
        <div className="journey-body" aria-busy={busy}>
          {step === 2 && (
            <output className="journey-count" aria-atomic="true">
              <span>{count === 3 ? t("maximum") : t("goalHint")}</span>
              <b>{t("count", { count })}</b>
            </output>
          )}
          <fieldset disabled={locked} aria-label={question}>
            {step === 1 ? (
              <RoleCards
                selected={selected}
                choose={r => {
                  select(r);
                  setError(null);
                }}
              />
            ) : (
              selected && (
                <SurveyStep
                  role={selected}
                  context={step === 3}
                  draft={drafts[selected]}
                  update={changes =>
                    setDrafts(current => ({
                      ...current,
                      [selected]: { ...current[selected], ...changes },
                    }))
                  }
                />
              )
            )}
          </fieldset>
          {step === 1 && (
            <p className="journey-info">
              <UsersRound size={23} aria-hidden />
              {t("sameAccount")}
            </p>
          )}
          {error && (
            <p
              className="journey-failure"
              tabIndex={-1}
              ref={focusError}
              role="alert"
            >
              <CircleAlert size={18} aria-hidden />
              {errorLabel(error)}
            </p>
          )}
          <div className="journey-actions">
            <Cta
              type="button"
              fullWidth
              size="lg"
              loading={!!pending && pending !== "skip"}
              disabled={!selected || busy}
              onClick={advance}
            >
              {primaryLabel()}
              <ArrowRight size={20} aria-hidden />
            </Cta>
            {(step === 2 || (step === 3 && hasAnswers)) &&
              !refresh &&
              !completed && (
                <button
                  type="button"
                  className="press journey-skip"
                  disabled={busy}
                  onClick={() => proceed("skip")}
                >
                  {pending === "skip"
                    ? t("entering")
                    : hasAnswers
                      ? t("withoutSaving")
                      : t("skip")}
                </button>
              )}
          </div>
        </div>
      </section>
      {leaving && (
        <output className="journey-exit">
          <ArenaIcon size={64} />
          {t("entering")}
        </output>
      )}
    </main>
  );
}
