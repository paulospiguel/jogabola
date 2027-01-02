"use client";

import { Camera, ImagePlus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { updateTeamLogo } from "@/actions/team-settings.actions";
import { TeamBadge } from "@/components/arena/team-badge";
import { Loader } from "@/components/ui/loader";
import { useToast } from "@/hooks/use-toast-custom";
import {
  uploadTeamLogoFile,
  validateTeamLogoFile,
} from "@/lib/team-logo-upload";
import { cn } from "@/lib/utils";

interface TeamLogoSectionProps {
  teamId: number;
  teamName: string;
  logoUrl: string | null;
  canEdit: boolean;
  onLogoChange: (nextUrl: string | null) => void;
}

export function TeamLogoSection({
  teamId,
  teamName,
  logoUrl,
  canEdit,
  onLogoChange,
}: TeamLogoSectionProps) {
  const t = useTranslations("teamSettings.logo");
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !canEdit || busy) return;

    const validation = validateTeamLogoFile(file);
    if (!validation.ok) {
      toast.error(t(`errors.${validation.reason}`));
      return;
    }

    setBusy(true);
    try {
      const result = await uploadTeamLogoFile(teamId, file);
      if (!result.success) {
        toast.error(t(`errors.${result.reason}`));
        return;
      }

      onLogoChange(result.logoUrl);
      toast.success(t("messages.updated"));
    } catch {
      toast.error(t("errors.uploadFailed"));
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    if (!canEdit || !logoUrl || busy) return;
    setBusy(true);
    try {
      const saved = await updateTeamLogo({ teamId, logoUrl: null });
      if (!saved.success) {
        toast.error(t("errors.removeFailed"));
        return;
      }
      onLogoChange(null);
      toast.success(t("messages.removed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="jb-card overflow-hidden">
      <div className="flex items-center gap-3 border-b border-arena-border bg-arena-surface-el/30 p-4">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-arena-control bg-arena-primary/10 text-arena-primary">
          <Camera size={18} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h2 className="text-arena-body font-bold text-arena-text">
            {t("title")}
          </h2>
          <p className="text-arena-meta text-arena-text-muted">
            {t("description")}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <TeamBadge
            teamId={teamId}
            name={teamName}
            logoUrl={logoUrl}
            size="lg"
          />
          <div className="min-w-0">
            <p className="truncate text-arena-body font-bold text-arena-text">
              {teamName}
            </p>
            <p className="mt-0.5 text-arena-meta text-arena-text-muted">
              {t("formatsHint")}
            </p>
          </div>
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="sr-only"
              aria-label={t("uploadAria")}
              disabled={busy}
            />
            <button
              aria-busy={busy}
              type="button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              className={cn(
                "press btn-press inline-flex min-h-11 items-center justify-center gap-2 rounded-arena-control border border-arena-primary/35 bg-arena-primary/10 px-4 text-arena-meta font-bold text-arena-primary transition-colors hover:bg-arena-primary/15",
                busy && "cursor-not-allowed opacity-60",
              )}
            >
              {busy ? (
                <Loader className="size-3.75" />
              ) : (
                <ImagePlus size={15} strokeWidth={2.1} />
              )}
              {logoUrl ? t("changeCta") : t("uploadCta")}
            </button>

            {logoUrl && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleRemove()}
                aria-label={t("removeAria")}
                className={cn(
                  "press inline-flex min-h-11 items-center justify-center gap-1.5 rounded-arena-control border border-arena-border bg-arena-surface-el px-3.5 text-arena-meta font-semibold text-arena-text-sec transition-colors hover:border-arena-danger/40 hover:bg-arena-danger/10 hover:text-arena-danger",
                  busy && "cursor-not-allowed opacity-60",
                )}
              >
                <Trash2 size={14} strokeWidth={2} />
                {t("removeCta")}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
