"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { updateTeamLogo } from "@/actions/team-settings.actions";
import { ImageField } from "@/components/arena/image-field";
import { TeamBadge } from "@/components/arena/team-badge";
import { useToast } from "@/hooks/use-toast-custom";
import {
  uploadTeamLogoFile,
  validateTeamLogoFile,
} from "@/lib/team-logo-upload";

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
  const [busy, setBusy] = useState(false);

  const handleFile = async (file: File) => {
    if (!canEdit || busy) return;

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
    } catch {
      toast.error(t("errors.removeFailed"));
    } finally {
      setBusy(false);
    }
  };

  const badge = (
    <TeamBadge teamId={teamId} name={teamName} logoUrl={logoUrl} size="lg" />
  );

  return (
    <section className="jb-card p-4">
      {canEdit ? (
        <ImageField
          preview={badge}
          title={t("title")}
          hint={t("formatsHint")}
          uploadLabel={logoUrl ? t("changeCta") : t("uploadCta")}
          removeLabel={t("removeAria")}
          busy={busy}
          onFile={file => void handleFile(file)}
          onRemove={logoUrl ? () => void handleRemove() : undefined}
        />
      ) : (
        <div className="flex items-center gap-4">
          {badge}
          <div className="min-w-0">
            <p className="text-arena-body font-bold text-arena-text">
              {t("title")}
            </p>
            <p className="mt-0.5 text-arena-meta text-arena-text-muted">
              {t("description")}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
