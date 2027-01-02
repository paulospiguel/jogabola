"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";
import {
  addCareerEntry,
  removeCareerEntry,
} from "@/actions/player-profile.actions";
import { Loader } from "@/components/ui/loader";
import { CAREER_MIN_YEAR } from "@/lib/player-profile";

const inputClass =
  "h-11 w-full rounded-arena-control border border-arena-border bg-arena-bg px-3 text-arena-body text-arena-text focus-visible:border-arena-primary focus-visible:outline-none";

interface Props {
  entries: Array<{
    id: number;
    teamName: string;
    startYear: number;
    endYear: number | null;
  }>;
}

export function CareerEditor({ entries }: Props) {
  const t = useTranslations("playerProfile");
  const id = useId();
  const v = useTranslations("profileV5");
  const [adding, setAdding] = useState(false);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  // Entry being removed, or null while adding.
  const [removingId, setRemovingId] = useState<number | null>(null);
  const isAdding = isPending && removingId === null;
  const currentYear = new Date().getFullYear();

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    setRemovingId(null);
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const end = String(data.get("endYear") ?? "");
    setError(null);
    startTransition(async () => {
      const result = await addCareerEntry({
        teamName: String(data.get("teamName") ?? ""),
        startYear: Number(data.get("startYear")),
        endYear: end ? Number(end) : null,
      }).catch(() => null);
      if (!result) {
        setError("generic");
        return;
      }
      if (result.success) {
        form.reset();
        setAdding(false);
        router.refresh();
        return;
      }
      setError(
        result.error.code === "CAREER_LIMIT"
          ? "CAREER_LIMIT"
          : "INVALID_CAREER",
      );
    });
  };

  const remove = (entryId: number) => {
    setError(null);
    setRemovingId(entryId);
    startTransition(async () => {
      const result = await removeCareerEntry({ id: entryId }).catch(() => null);
      if (result?.success) router.refresh();
      else setError("generic");
    });
  };

  return (
    <section className="pf-stack border-t border-arena-border pt-5">
      <h2 className="pf-kicker">{v("declared")}</h2>
      <p className="pf-muted">{v("declaredHint")}</p>

      {entries.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {entries.map(entry => (
            <li
              key={entry.id}
              className="flex items-center justify-between gap-3 rounded-arena-control border border-arena-border py-1 pr-1 pl-4"
            >
              <span className="min-w-0">
                <span className="block truncate font-bold text-arena-body text-arena-text">
                  {entry.teamName}
                </span>
                <span className="text-arena-meta text-arena-text-muted tabular-nums">
                  {entry.startYear} – {entry.endYear ?? t("history.present")}
                </span>
              </span>
              <button
                type="button"
                onClick={() => remove(entry.id)}
                disabled={isPending}
                aria-label={t("career.remove", { team: entry.teamName })}
                aria-busy={isPending && removingId === entry.id}
                className="press flex size-11 shrink-0 items-center justify-center rounded-arena-control text-arena-text-muted hover:text-arena-danger"
              >
                {isPending && removingId === entry.id ? (
                  <Loader />
                ) : (
                  <Trash2 aria-hidden="true" className="size-4" />
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <button
        type="button"
        className="press pf-soft"
        aria-expanded={adding}
        disabled={isPending}
        onClick={() => setAdding(!adding)}
      >
        <Plus className={adding ? "rotate-45" : ""} size={17} />
        {v("addTeam")}
      </button>
      {adding && (
        <form onSubmit={submit} className="grid grid-cols-2 gap-3">
          <div className="col-span-2 flex flex-col gap-1.5">
            <label htmlFor={`${id}-teamName`} className="jb-kicker mb-0!">
              {t("career.team")}
            </label>
            <input
              id={`${id}-teamName`}
              name="teamName"
              className={inputClass}
              minLength={2}
              maxLength={60}
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-startYear`} className="jb-kicker mb-0!">
              {t("career.start")}
            </label>
            <input
              id={`${id}-startYear`}
              name="startYear"
              type="number"
              inputMode="numeric"
              className={inputClass}
              min={CAREER_MIN_YEAR}
              max={currentYear}
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-endYear`} className="jb-kicker mb-0!">
              {t("career.end")}
            </label>
            <input
              id={`${id}-endYear`}
              name="endYear"
              type="number"
              inputMode="numeric"
              className={inputClass}
              min={CAREER_MIN_YEAR}
              max={currentYear}
            />
          </div>
          <button
            type="submit"
            disabled={isPending}
            aria-busy={isAdding}
            className="press col-span-2 flex h-11 items-center justify-center gap-2 rounded-arena-control border border-arena-primary/40 bg-arena-primary/15 font-black text-arena-body text-arena-primary disabled:opacity-60"
          >
            {isAdding ? (
              <Loader />
            ) : (
              <Plus aria-hidden="true" className="size-4" />
            )}
            {t("career.add")}
          </button>
        </form>
      )}

      {error ? (
        <p role="alert" className="text-arena-body text-arena-danger">
          {t(`errors.${error}`)}
        </p>
      ) : null}
    </section>
  );
}
