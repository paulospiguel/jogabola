"use client";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { saveSelfAssessment } from "@/actions/player-ratings.actions";
import { OptionPicker } from "@/components/arena/option-picker";
import { useToast } from "@/hooks/use-toast-custom";
import {
  computeOverall,
  GK_SKILL,
  OUTFIELD_SKILLS,
  POSITIONS,
  type Position,
  RATING_MAX,
  type SelfAssessment,
  selfAssessmentInputSchema,
} from "@/lib/self-assessment";
import { invalidateRosterQueries } from "@/lib/staff-ui";
import { ProfileRadar } from "../../_components/profile-radar";

type Skill = (typeof OUTFIELD_SKILLS)[number] | typeof GK_SKILL;

export function SelfAssessmentClient({
  initial,
}: {
  initial: SelfAssessment | null;
}) {
  const t = useTranslations("arenaSelfAssessment"),
    v = useTranslations("profileV5");
  const router = useRouter(),
    format = useFormatter();
  const cache = useQueryClient();
  const { toast } = useToast();
  const [primary, setPrimary] = useState<Position | null>(
    initial?.primaryPosition ?? null,
  );
  const [secondary, setSecondary] = useState<Position | null>(
    initial?.secondaryPosition ?? null,
  );
  const [ratings, setRatings] = useState<Partial<Record<Skill, number | null>>>(
    initial ?? {},
  );
  const [index, setIndex] = useState(0);
  const [saving, startSaving] = useTransition();
  const [error, setError] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const skills: readonly Skill[] =
    primary === "GK" ? [...OUTFIELD_SKILLS, GK_SKILL] : OUTFIELD_SKILLS;
  const skill = skills[index - 1],
    review = index === skills.length + 1;
  const value = ratings[skill];
  const valid = index === 0 ? primary !== null : review || value != null;

  function go(next: number) {
    setError(false);
    setIndex(next);
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "start" });
    });
  }
  const parsed = review
    ? selfAssessmentInputSchema.safeParse({
        ...ratings,
        primaryPosition: primary,
        secondaryPosition: secondary,
        goalkeeping: primary === "GK" ? ratings.goalkeeping : null,
      })
    : null;
  const rating: SelfAssessment | null = parsed?.success
    ? {
        ...parsed.data,
        secondaryPosition: secondary,
        goalkeeping: parsed.data.goalkeeping ?? null,
        overall: computeOverall(parsed.data),
      }
    : null;

  function advance() {
    if (!valid || saving) return;
    if (!review) {
      go(index + 1);
      return;
    }
    if (!rating) {
      setError(true);
      return;
    }
    setError(false);
    startSaving(async () => {
      const result = await saveSelfAssessment(rating).catch(() => null);
      if (!result?.success) {
        setError(true);
        return;
      }
      void invalidateRosterQueries(cache);
      void cache.invalidateQueries({ queryKey: ["athlete-profile"] });
      toast.success(t("actions.saved"));
      router.push("/arena/profile");
      router.refresh();
    });
  }
  return (
    <div className="pf-page pf-assessment">
      <header className="pf-inline">
        {index === 0 ? (
          <Link
            className="press pf-back"
            href="/arena/profile"
            aria-label={t("actions.back")}
          >
            <ArrowLeft />
          </Link>
        ) : (
          <button
            type="button"
            className="press pf-back"
            onClick={() => go(index - 1)}
            aria-label={t("actions.back")}
            disabled={saving}
          >
            <ArrowLeft />
          </button>
        )}
        <h1 tabIndex={-1} ref={heading}>
          {t("card.title")}
        </h1>
      </header>
      <progress
        className="pf-progress"
        aria-label={t("card.title")}
        value={index + 1}
        max={skills.length + 2}
      />
      <section className="pf-stack pf-enter" key={index} aria-live="polite">
        {index === 0 ? (
          <>
            <p className="pf-kicker">{v("position")}</p>
            <h2>{t("position.title")}</h2>
            <p>{t("position.description")}</p>
            <fieldset className="grid gap-2">
              <legend className="sr-only">{t("position.primaryLabel")}</legend>
              {POSITIONS.map(pos => (
                <label key={pos} className="pf-choice press">
                  <input
                    type="radio"
                    name="position"
                    checked={primary === pos}
                    onChange={() => {
                      setPrimary(pos);
                      if (pos === secondary) setSecondary(null);
                    }}
                  />
                  <span>
                    {t(`positions.${pos}.label`)}
                    <small className="pf-muted">
                      {t(`positions.${pos}.hint`)}
                    </small>
                  </span>
                </label>
              ))}
            </fieldset>
            <label htmlFor="pf-secondary-position">
              {t("position.secondaryLabel")} · {t("position.optional")}
              <OptionPicker
                id="pf-secondary-position"
                value={secondary ?? ""}
                title={t("position.secondaryLabel")}
                emptyOptionLabel={v("noSecondary")}
                onValueChange={next =>
                  setSecondary(POSITIONS.find(p => p === next) ?? null)
                }
                options={POSITIONS.filter(pos => pos !== primary).map(pos => ({
                  value: pos,
                  label: t(`positions.${pos}.label`),
                }))}
              />
            </label>
          </>
        ) : review ? (
          rating && (
            <>
              <p className="pf-kicker">{t("review.eyebrow")}</p>
              <h2>{t("review.title")}</h2>
              <div className="pf-inline pf-summary">
                <ProfileRadar rating={rating} />
                <div>
                  <b>
                    {[primary, secondary]
                      .filter(Boolean)
                      .map(pos => t(`positions.${pos}.label`))
                      .join(" · ")}
                  </b>
                  <strong className="pf-display">
                    {format.number(rating.overall, {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    })}{" "}
                    / {RATING_MAX}
                  </strong>
                  <span className="pf-muted">
                    {v("average", { count: skills.length })}
                  </span>
                </div>
              </div>
              <div>
                {skills.map((key, i) => (
                  <button
                    type="button"
                    disabled={saving}
                    className="pf-stat press"
                    key={key}
                    onClick={() => go(i + 1)}
                  >
                    <b>{t(`skills.${key}.label`)}</b>
                    <progress
                      aria-hidden="true"
                      className="pf-progress"
                      value={rating[key] ?? 0}
                      max={RATING_MAX}
                    />
                    <span>{rating[key]}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="press pf-soft"
                disabled={saving}
                onClick={() => go(0)}
              >
                <Pencil size={16} />
                {t("review.edit")}
              </button>
            </>
          )
        ) : (
          <>
            <p className="pf-kicker">
              {v("skillIndex", { step: index, total: skills.length })}
            </p>
            <h2>{t(`skills.${skill}.label`)}</h2>
            <p>{t(`skills.${skill}.description`)}</p>
            <div className="pf-number">
              <strong className="pf-display" key={value}>
                {value ?? "–"}
              </strong>
              {value == null
                ? t("scale.prompt")
                : t(
                    value <= 3
                      ? "scale.weak"
                      : value <= 6
                        ? "scale.medium"
                        : value <= 8
                          ? "scale.good"
                          : "scale.excellent",
                  )}
            </div>
            <fieldset className="pf-scale">
              <legend className="sr-only">{t("scale.prompt")}</legend>
              {Array.from({ length: RATING_MAX }, (_, i) => i + 1).map(n => (
                <button
                  type="button"
                  className="press"
                  key={n}
                  aria-pressed={value === n}
                  onClick={() => setRatings(prev => ({ ...prev, [skill]: n }))}
                >
                  {n}
                </button>
              ))}
            </fieldset>
            <div className="flex justify-between">
              <small>{t("scale.minHint")}</small>
              <small>{t("scale.maxHint")}</small>
            </div>
          </>
        )}
      </section>
      <footer>
        {error && <p role="alert">{t("errors.save")}</p>}
        <button
          type="button"
          className="press pf-button w-full"
          disabled={saving || !valid}
          onClick={advance}
        >
          {saving
            ? t("actions.saving")
            : review
              ? v("saveAssessment")
              : t("actions.continue")}
        </button>
      </footer>
    </div>
  );
}
