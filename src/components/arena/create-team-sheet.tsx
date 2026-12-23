"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ImagePlus, Shield, Trash2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import {
  listTeamCategories,
  type TeamCategoryOption,
} from "@/actions/team-settings.actions";
import { createTeam } from "@/actions/teams.actions";
import { Loader } from "@/components/ui/loader";
import { useTeams } from "@/hooks/use-teams";
import { useToast } from "@/hooks/use-toast-custom";
import { authClient } from "@/lib/auth-client";
import {
  uploadTeamLogoFile,
  validateTeamLogoFile,
} from "@/lib/team-logo-upload";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { AthletePromptStep } from "./athlete-prompt-step";
import { BottomSheet } from "./bottom-sheet";
import { TeamBadge } from "./team-badge";
import { TeamCategoryMultiSelect } from "./team-category-multi-select";

interface CreateTeamSheetProps {
  onClose: () => void;
  expectedAccountId?: string;
  onCreated?: (team: { id: number; name: string }) => void;
}

interface FormState {
  name: string;
  slug: string;
  location: string;
  description: string;
  categoryIds: number[];
  homeGround: string;
}

const inputClass =
  "h-11 rounded-arena-control border-arena-border bg-arena-surface text-arena-body text-arena-text placeholder:text-arena-text-muted/70 focus-visible:ring-arena-primary/40 focus-visible:border-arena-primary/50";
const labelClass = "mb-1 text-arena-meta font-semibold text-arena-text-sec";

function LocalImagePreview({ file, label }: { file: File; label: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    let bitmap: ImageBitmap | null = null;
    if (typeof createImageBitmap !== "function") return;

    void createImageBitmap(file)
      .then(result => {
        if (cancelled) {
          result.close();
          return;
        }
        bitmap = result;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const scale = Math.max(
          canvas.width / result.width,
          canvas.height / result.height,
        );
        const drawWidth = result.width * scale;
        const drawHeight = result.height * scale;
        const dx = (canvas.width - drawWidth) / 2;
        const dy = (canvas.height - drawHeight) / 2;
        ctx.drawImage(result, dx, dy, drawWidth, drawHeight);
      })
      .catch(() => {
        // Ignore decode errors; server validation handles unsupported files.
      });

    return () => {
      cancelled = true;
      bitmap?.close();
    };
  }, [file]);

  return (
    <canvas
      ref={canvasRef}
      width={96}
      height={96}
      role="img"
      aria-label={label}
      className="h-full w-full"
    />
  );
}

function TeamLogoPickerField({
  teamName,
  logoFile,
  disabled,
  title,
  formatsHint,
  uploadAria,
  uploadCta,
  changeCta,
  removeAria,
  onSelectFile,
  onClear,
}: {
  teamName: string;
  logoFile: File | null;
  disabled: boolean;
  title: string;
  formatsHint: string;
  uploadAria: string;
  uploadCta: string;
  changeCta: string;
  removeAria: string;
  onSelectFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClear: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-arena-control border border-arena-border bg-arena-surface/70 p-3">
      <div className="flex min-w-0 flex-[1_1_12rem] items-center gap-3">
        {logoFile ? (
          <div className="size-12 shrink-0 overflow-hidden rounded-arena-control border border-arena-border bg-arena-surface-el">
            <LocalImagePreview file={logoFile} label={teamName || title} />
          </div>
        ) : (
          <TeamBadge
            teamId={1}
            name={teamName || "JB"}
            size="md"
            className="size-12 rounded-arena-control"
          />
        )}
        <div className="min-w-0">
          <p className="text-arena-meta font-bold text-arena-text">{title}</p>
          <p className="text-arena-label text-arena-text-muted">
            {formatsHint}
          </p>
        </div>
      </div>

      <div className="flex grow items-center gap-1.5">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={onSelectFile}
          className="hidden"
          aria-label={uploadAria}
          disabled={disabled}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="press inline-flex min-h-11 grow items-center justify-center gap-1.5 rounded-arena-control border border-arena-primary/35 bg-arena-primary/10 px-3 text-arena-meta font-bold text-arena-primary transition-colors hover:bg-arena-primary/15"
        >
          <ImagePlus size={14} strokeWidth={2.1} />
          {logoFile ? changeCta : uploadCta}
        </button>
        {logoFile && (
          <button
            type="button"
            disabled={disabled}
            onClick={onClear}
            aria-label={removeAria}
            className="press flex size-11 shrink-0 items-center justify-center rounded-arena-control border border-arena-border bg-arena-surface-el text-arena-text-sec hover:border-arena-danger/40 hover:text-arena-danger"
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

export function CreateTeamSheet({
  onClose,
  expectedAccountId,
  onCreated,
}: CreateTeamSheetProps) {
  const entry = useTranslations("entry");
  const t = useTranslations("arenaCreateTeam");
  const tLogo = useTranslations("teamSettings.logo");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const tTeam = useTranslations("teamProfile");
  const common = useTranslations("common");
  const {
    refetch,
    adoptCreatedTeam,
    canCreateTeam,
    isPlanLoading,
    planError,
    refetchPlan,
    checkingPlan,
  } = useTeams();
  const submitting = useRef(false);
  const [limitReached, setLimitReached] = useState(false);
  const { data: categories = [] } = useQuery<TeamCategoryOption[]>({
    queryKey: ["team-categories"],
    queryFn: async () => {
      const res = await listTeamCategories({});
      return res.success ? res.data : [];
    },
    staleTime: 60_000,
  });
  const [form, setForm] = useState<FormState>({
    name: "",
    slug: "",
    location: "",
    description: "",
    categoryIds: [],
    homeGround: "",
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [sessionChanged, setSessionChanged] = useState(false);
  const [createdTeamId, setCreatedTeamId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const set = (k: Exclude<keyof FormState, "categoryIds">, v: string) =>
    setForm(f => ({ ...f, [k]: v }));

  const handleCategoryCreated = (created: TeamCategoryOption) => {
    queryClient.setQueryData<TeamCategoryOption[]>(
      ["team-categories"],
      prev => {
        const list = prev ?? [];
        if (list.some(item => item.id === created.id)) return list;
        return [...list, created].sort(
          (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
        );
      },
    );
  };

  const handleLogoFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const validation = validateTeamLogoFile(file);
    if (!validation.ok) {
      setError(tLogo(`errors.${validation.reason}`));
      return;
    }

    setError(null);
    setLogoFile(file);
  };

  const handleClearLogo = () => {
    setLogoFile(null);
  };

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newName = e.target.value;
    setForm(f => ({
      ...f,
      name: newName,
      // Only auto-generate slug if it's untouched or matches the old auto-generated one
      slug: generateSlug(newName),
    }));
  };

  const canSave =
    canCreateTeam &&
    !planError &&
    !isPlanLoading &&
    form.name.trim().length >= 2 &&
    form.slug.trim().length >= 3;
  const handleSave = async () => {
    if (sessionChanged) {
      window.location.reload();
      return;
    }
    if (submitting.current || !canSave) return;
    submitting.current = true;
    setSaving(true);
    setError(null);
    try {
      const result = await createTeam({
        expectedAccountId,
        name: form.name.trim(),
        slug: form.slug.trim(),
        location: form.location.trim(),
        description: form.description.trim(),
        categoryIds: form.categoryIds,
        homeGround: form.homeGround.trim(),
      });
      if (!result.success) {
        const { code } = result.error;
        if (code === "UNAUTHORIZED") {
          setSessionChanged(true);
          setError(entry("sessionChanged"));
        } else if (
          code === "PLAN_LIMIT_REACHED" ||
          code === "TEAM_LIMIT_REACHED"
        ) {
          setLimitReached(true);
          void refetchPlan();
        } else if (code === "INVALID_CATEGORY" || code === "VALIDATION_ERROR") {
          setError(tTeam(`errors.${code}`));
        } else {
          setError(
            t.has(`errors.${code}`) ? t(`errors.${code}`) : t("errors.generic"),
          );
        }
        return;
      }

      if (logoFile) {
        try {
          const uploadResult = await uploadTeamLogoFile(
            result.data.id,
            logoFile,
          );
          if (!uploadResult.success) {
            toast.error(tLogo(`errors.${uploadResult.reason}`));
          }
        } catch {
          toast.error(tLogo("errors.uploadFailed"));
        }
      }

      setCreatedTeamId(result.data.id);
      await Promise.allSettled([
        refetch(),
        authClient.getSession(),
        queryClient.invalidateQueries({ queryKey: ["dashboard", "planTier"] }),
      ]);
      adoptCreatedTeam(result.data.id);
    } catch {
      setError(t("errors.generic"));
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  /* ── Success state: ask whether the owner also plays ───────── */
  if (createdTeamId !== null) {
    return (
      <AthletePromptStep
        expectedAccountId={expectedAccountId}
        onClose={
          onCreated
            ? () => onCreated({ id: createdTeamId, name: form.name.trim() })
            : onClose
        }
        teamId={createdTeamId}
        teamName={form.name}
      />
    );
  }

  if (limitReached || (!isPlanLoading && !planError && !canCreateTeam)) {
    return (
      <BottomSheet onClose={onClose} noPad title={t("limitReachedTitle")}>
        <div className="flex flex-col items-center gap-4 px-5 pb-12 pt-10 text-center">
          <div className="flex size-16 items-center justify-center rounded-arena-card bg-arena-warning/10 text-arena-warning">
            <Shield size={32} />
          </div>
          <p className="text-arena-section font-bold text-arena-text">
            {tTeam("errors.TEAM_LIMIT_REACHED")}
          </p>
          <Button
            className="press mt-2 h-[50px] w-full rounded-arena-card bg-arena-primary text-arena-section font-bold text-arena-on-primary"
            asChild
          >
            <Link href="/pricing">{t("upgradeCta")}</Link>
          </Button>
        </div>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet
      onClose={() => {
        if (!submitting.current) onClose();
      }}
      hideClose={saving}
      noPad
      title={t("title")}
    >
      <fieldset
        disabled={saving || sessionChanged}
        className="min-h-0 min-w-0 flex-1 overflow-auto px-5 pb-8 pt-4"
      >
        <TeamLogoPickerField
          teamName={form.name}
          logoFile={logoFile}
          disabled={saving || sessionChanged}
          title={tLogo("title")}
          formatsHint={tLogo("formatsHint")}
          uploadAria={tLogo("uploadAria")}
          uploadCta={tLogo("uploadCta")}
          changeCta={tLogo("changeCta")}
          removeAria={tLogo("removeAria")}
          onSelectFile={handleLogoFileSelect}
          onClear={handleClearLogo}
        />

        {/* Team Name */}
        <div className="mb-4">
          <Label className={labelClass} htmlFor="team-name">
            {t("labels.name")}
          </Label>
          <Input
            className={inputClass}
            id="team-name"
            onChange={handleNameChange}
            placeholder={t("placeholders.name")}
            value={form.name}
          />
        </div>

        {/* Slug */}
        <div className="mb-4">
          <Label className={labelClass} htmlFor="team-slug">
            {t("labels.slug")}
          </Label>
          <Input
            className={inputClass}
            id="team-slug"
            onChange={e => set("slug", e.target.value)}
            placeholder={t("placeholders.slug")}
            value={form.slug}
          />
        </div>

        {/* Location */}
        <div className="mb-4">
          <Label className={labelClass} htmlFor="team-location">
            {t("labels.location")}
          </Label>
          <Input
            className={inputClass}
            id="team-location"
            onChange={e => set("location", e.target.value)}
            placeholder={t("placeholders.location")}
            value={form.location}
          />
        </div>

        {/* Categories (multi-select from DB) */}
        <div className="mb-4">
          <Label className={labelClass} htmlFor="team-category">
            {t("labels.category")}
          </Label>
          <TeamCategoryMultiSelect
            id="team-category"
            categories={categories}
            selectedIds={form.categoryIds}
            onChange={categoryIds => setForm(f => ({ ...f, categoryIds }))}
            onCategoryCreated={handleCategoryCreated}
          />
        </div>

        {/* Home Ground */}
        <div className="mb-4">
          <Label className={labelClass} htmlFor="team-homeGround">
            {t("labels.homeGround")}
          </Label>
          <Input
            className={inputClass}
            id="team-homeGround"
            onChange={e => set("homeGround", e.target.value)}
            placeholder={t("placeholders.homeGround")}
            value={form.homeGround}
          />
        </div>

        {/* Description */}
        <div className="mb-4">
          <Label className={labelClass} htmlFor="team-description">
            {t("labels.description")}
          </Label>
          <textarea
            className={cn(inputClass, "min-h-[80px] w-full resize-none py-2")}
            id="team-description"
            onChange={e => set("description", e.target.value)}
            placeholder={t("placeholders.description")}
            value={form.description}
          />
        </div>
      </fieldset>

      <div className="px-5 pt-3 pb-5">
        {planError && !sessionChanged ? (
          <div
            role="alert"
            className="mb-3 text-center text-arena-body text-arena-text"
          >
            <p>{t("planError")}</p>
            <Button
              className="press mt-2"
              variant="outline"
              type="button"
              disabled={checkingPlan}
              onClick={() => void refetchPlan()}
            >
              {common("retry")}
            </Button>
          </div>
        ) : (
          error && (
            <div
              role="alert"
              className="mb-3 rounded-arena-control border border-arena-danger/20 bg-arena-danger/10 px-3 py-2.5 text-arena-body text-arena-danger"
            >
              {error}
            </div>
          )
        )}
        <Button
          aria-busy={saving || isPlanLoading}
          className={cn(
            "press h-[50px] w-full rounded-arena-card text-arena-section font-bold",
            canSave || sessionChanged
              ? "bg-arena-primary text-arena-on-primary hover:bg-arena-primary/90"
              : "cursor-not-allowed bg-arena-border text-arena-text-muted opacity-100",
          )}
          disabled={(!canSave && !sessionChanged) || saving}
          onClick={handleSave}
          type="button"
        >
          {saving || isPlanLoading ? (
            <Loader />
          ) : (
            !sessionChanged && <Check size={16} strokeWidth={2.5} />
          )}
          {sessionChanged ? entry("refresh") : t("actions.create")}
        </Button>
      </div>
    </BottomSheet>
  );
}
