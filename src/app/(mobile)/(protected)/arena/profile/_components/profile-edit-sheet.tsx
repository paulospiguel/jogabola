"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Camera, CheckCircle2, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { type ChangeEvent, useRef, useState, useTransition } from "react";
import { updateUserProfile } from "@/actions/profile.actions";
import { JbAvatar } from "@/components/arena/avatar";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { NationalityFlag } from "@/components/arena/nationality-flag";
import { VerifiedBadge } from "@/components/arena/verified-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader } from "@/components/ui/loader";
import { LoadingAnnouncement } from "@/components/ui/page-loader";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAvatarUpload } from "@/hooks/use-avatar-upload";
import { useSession } from "@/lib/auth-client";
import {
  calculateAgeFromBirthDate,
  getRegionDisplayName,
  PROFILE_COUNTRY_CODES,
} from "@/lib/profile-details";
import { cn } from "@/lib/utils";
import { PREFERRED_FEET, type PreferredFoot } from "@/schemas/profile.schema";

interface ProfileEditSheetProps {
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    emailVerified?: boolean;
    phone?: string;
    bio?: string | null;
    nationality?: string | null;
    birthDate?: string | null;
    preferredFoot?: PreferredFoot | null;
    shirtNumber?: number | null;
  };
  onClose: () => void;
}

const FOOT_LABEL_KEY: Record<PreferredFoot, string> = {
  right: "editProfileSheet.footRight",
  left: "editProfileSheet.footLeft",
  both: "editProfileSheet.footBoth",
};

export function ProfileEditSheet({ user, onClose }: ProfileEditSheetProps) {
  const t = useTranslations("profilePage");
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { refetch: refetchSession } = useSession();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    uploadAvatar,
    isUploading,
    error: uploadError,
    clearError: clearUploadError,
  } = useAvatarUpload();

  const [form, setForm] = useState({
    name: user.name,
    email: user.email,
    image: user.image,
    phone: user.phone ?? "",
    bio: user.bio ?? "",
    nationality: user.nationality ? user.nationality.toLowerCase() : "",
    birthDate: user.birthDate ?? "",
    preferredFoot: (user.preferredFoot ?? "") as PreferredFoot | "",
    shirtNumber:
      typeof user.shirtNumber === "number" ? String(user.shirtNumber) : "",
  });

  const [isPending, startTransition] = useTransition();
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">(
    "idle",
  );

  const computedAge = calculateAgeFromBirthDate(form.birthDate);
  const maxBirthDate = new Date(
    new Date().setFullYear(new Date().getFullYear() - 5),
  )
    .toISOString()
    .slice(0, 10);

  const handlePhotoSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    clearUploadError();
    const uploadedUrl = await uploadAvatar(file);
    if (uploadedUrl) {
      setForm(prev => ({ ...prev, image: uploadedUrl }));
      setSaveStatus("idle");
    }
  };

  const handleSave = () => {
    const parsedShirt = form.shirtNumber.trim()
      ? Number.parseInt(form.shirtNumber.trim(), 10)
      : null;

    startTransition(async () => {
      const result = await updateUserProfile({
        name: form.name.trim(),
        image: form.image,
        phone: form.phone.trim(),
        bio: form.bio.trim(),
        nationality: form.nationality,
        birthDate: form.birthDate,
        preferredFoot: form.preferredFoot,
        shirtNumber:
          parsedShirt !== null &&
          Number.isInteger(parsedShirt) &&
          parsedShirt >= 1 &&
          parsedShirt <= 99
            ? parsedShirt
            : null,
      });

      if (result.success) {
        setSaveStatus("saved");
        router.refresh();
        void refetchSession();
        void queryClient.invalidateQueries({ queryKey: ["squad"] });
        void queryClient.invalidateQueries({
          queryKey: ["dashboard", "squad"],
        });
        void queryClient.invalidateQueries({ queryKey: ["athlete-profile"] });
        setTimeout(() => setSaveStatus("idle"), 2500);
      } else {
        setSaveStatus("error");
      }
    });
  };

  return (
    <BottomSheet title={t("editProfileSheet.title")} onClose={onClose} noPad>
      <div className="flex max-h-[78vh] flex-col gap-5 overflow-y-auto px-5 py-4">
        {/* Avatar & photo controls */}
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-arena-border/80 bg-arena-surface/70 px-4 py-4">
          <div className="relative inline-flex leading-none">
            <JbAvatar
              id={user.id}
              name={form.name || user.name}
              image={form.image}
              size={84}
              verified={user.emailVerified}
              className="ring-2 ring-arena-border/80 ring-offset-2 ring-offset-arena-bg"
            />
            {isUploading && (
              <div className="absolute inset-0 flex items-center justify-center rounded-full bg-arena-bg/75 backdrop-blur-xs">
                <Loader className="size-5 text-arena-primary" />
                <LoadingAnnouncement />
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            aria-label={t("editProfileSheet.changePhoto")}
            onChange={handlePhotoSelected}
          />

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              aria-busy={isUploading}
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading || isPending}
              className="press inline-flex h-9 items-center gap-1.5 rounded-xl border border-arena-border bg-arena-surface-el px-3 text-xs font-bold text-arena-text transition-colors hover:border-arena-primary/45 hover:text-arena-primary disabled:opacity-50"
            >
              {isUploading ? (
                <Loader className="size-3.5" />
              ) : (
                <Camera className="h-3.5 w-3.5" />
              )}
              {isUploading
                ? t("editProfileSheet.uploadingPhoto")
                : t("editProfileSheet.changePhoto")}
            </button>

            {form.image && (
              <button
                type="button"
                onClick={() => {
                  clearUploadError();
                  setForm(prev => ({ ...prev, image: null }));
                }}
                disabled={isUploading || isPending}
                className="press inline-flex h-9 items-center gap-1.5 rounded-xl border border-arena-border bg-transparent px-3 text-xs font-semibold text-arena-text-sec transition-colors hover:border-arena-danger/45 hover:text-arena-danger disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t("editProfileSheet.removePhoto")}
              </button>
            )}
          </div>

          {uploadError && (
            <p className="text-center text-xs font-medium text-arena-danger">
              {t("editProfileSheet.photoError")}
            </p>
          )}
        </div>

        {/* Identity & contact */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label
              htmlFor="profile-name"
              className="text-[10px] font-bold uppercase tracking-wider text-arena-text-muted"
            >
              {t("editProfileSheet.fullName")}
            </Label>
            <Input
              id="profile-name"
              className="h-11 rounded-xl border-arena-border bg-arena-surface-el/50 px-3.5 text-arena-text"
              value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <Label
                htmlFor="profile-bio"
                className="text-[10px] font-bold uppercase tracking-wider text-arena-text-muted"
              >
                {t("editProfileSheet.bio")}
              </Label>
              <span className="jb-mono text-[10px] font-semibold text-arena-text-muted">
                {form.bio.length}/200
              </span>
            </div>
            <Textarea
              id="profile-bio"
              rows={3}
              maxLength={200}
              placeholder={t("editProfileSheet.bioPlaceholder")}
              className="min-h-[84px] rounded-xl border-arena-border bg-arena-surface-el/50 px-3.5 py-2.5 text-sm text-arena-text placeholder:text-arena-text-muted"
              value={form.bio}
              onChange={e =>
                setForm(p => ({ ...p, bio: e.target.value.slice(0, 200) }))
              }
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label
                htmlFor="profile-nationality"
                className="text-[10px] font-bold uppercase tracking-wider text-arena-text-muted"
              >
                {t("editProfileSheet.nationality")}
              </Label>
              <Select
                value={form.nationality || "__none__"}
                onValueChange={value =>
                  setForm(p => ({
                    ...p,
                    nationality: value === "__none__" ? "" : value,
                  }))
                }
              >
                <SelectTrigger
                  id="profile-nationality"
                  className="h-11 rounded-xl border-arena-border bg-arena-surface-el/50 px-3.5 text-arena-text hover:border-arena-primary/40 hover:bg-arena-surface-el/70"
                  style={{ borderRadius: "12px" }}
                >
                  <SelectValue>
                    <span className="flex items-center gap-2">
                      <NationalityFlag
                        nationality={form.nationality || null}
                        undefinedLabel={t(
                          "editProfileSheet.nationalityUndefined",
                        )}
                        size={16}
                      />
                      <span className="truncate">
                        {form.nationality
                          ? getRegionDisplayName(form.nationality, locale)
                          : t("editProfileSheet.nationalityUndefined")}
                      </span>
                    </span>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="border-arena-border bg-arena-surface text-arena-text">
                  <SelectItem value="__none__">
                    <span className="flex items-center gap-2">
                      <NationalityFlag
                        nationality={null}
                        undefinedLabel={t(
                          "editProfileSheet.nationalityUndefined",
                        )}
                        size={16}
                      />
                      <span className="text-arena-text-sec">
                        {t("editProfileSheet.nationalityUndefined")}
                      </span>
                    </span>
                  </SelectItem>
                  {PROFILE_COUNTRY_CODES.map(code => (
                    <SelectItem key={code} value={code}>
                      <span className="flex items-center gap-2">
                        <NationalityFlag nationality={code} size={16} />
                        <span>{getRegionDisplayName(code, locale)}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="profile-birth-date"
                  className="text-[10px] font-bold uppercase tracking-wider text-arena-text-muted"
                >
                  {t("editProfileSheet.birthDate")}
                </Label>
                {computedAge !== null && (
                  <span className="rounded-md border border-arena-primary/25 bg-arena-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-arena-primary">
                    {t("editProfileSheet.yearsOld", { age: computedAge })}
                  </span>
                )}
              </div>
              <Input
                id="profile-birth-date"
                type="date"
                max={maxBirthDate}
                className="h-11 rounded-xl border-arena-border bg-arena-surface-el/50 px-3.5 text-arena-text [color-scheme:dark]"
                value={form.birthDate}
                onChange={e =>
                  setForm(p => ({ ...p, birthDate: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label
              htmlFor="profile-phone"
              className="text-[10px] font-bold uppercase tracking-wider text-arena-text-muted"
            >
              {t("editProfileSheet.phone")}
            </Label>
            <Input
              id="profile-phone"
              type="tel"
              placeholder={t("editProfileSheet.phonePlaceholder")}
              className="h-11 rounded-xl border-arena-border bg-arena-surface-el/50 px-3.5 text-arena-text"
              value={form.phone}
              onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
            />
          </div>

          <div className="relative flex flex-col gap-2">
            <Label
              htmlFor="profile-email"
              className="text-[10px] font-bold uppercase tracking-wider text-arena-text-muted"
            >
              {t("editProfileSheet.email")}
            </Label>
            <div className="relative">
              <Input
                id="profile-email"
                disabled
                className="h-11 rounded-xl border-arena-border bg-arena-surface-el/20 px-3.5 pr-24 text-arena-text-sec/60"
                value={form.email}
              />
              <VerifiedBadge
                size="sm"
                showLabel
                verified={user.emailVerified}
                className="absolute right-2.5 top-1/2 -translate-y-1/2"
              />
            </div>
          </div>
        </div>

        {/* Athlete details section */}
        <div className="flex flex-col gap-3.5 rounded-2xl border border-arena-border/80 bg-arena-surface/60 p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-arena-text-muted">
            {t("editProfileSheet.sportSection")}
          </p>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-[1fr_116px]">
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-arena-text-muted">
                {t("editProfileSheet.preferredFoot")}
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {PREFERRED_FEET.map(foot => {
                  const selected = form.preferredFoot === foot;
                  return (
                    <button
                      key={foot}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setForm(p => ({
                          ...p,
                          preferredFoot: p.preferredFoot === foot ? "" : foot,
                        }))
                      }
                      className={cn(
                        "press h-10 rounded-xl border px-2 text-xs font-bold transition-colors",
                        selected
                          ? "border-arena-primary/60 bg-arena-primary/15 text-arena-primary"
                          : "border-arena-border bg-arena-surface-el/50 text-arena-text-sec hover:border-arena-border-strong hover:text-arena-text",
                      )}
                    >
                      {t(FOOT_LABEL_KEY[foot])}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label
                htmlFor="profile-shirt"
                className="text-[10px] font-bold uppercase tracking-wider text-arena-text-muted"
              >
                {t("editProfileSheet.shirtNumber")}
              </Label>
              <Input
                id="profile-shirt"
                type="number"
                inputMode="numeric"
                min={1}
                max={99}
                placeholder={t("editProfileSheet.shirtPlaceholder")}
                className="jb-mono h-10 rounded-xl border-arena-border bg-arena-surface-el/50 px-3 text-center text-sm font-bold text-arena-text"
                value={form.shirtNumber}
                onChange={e =>
                  setForm(p => ({ ...p, shirtNumber: e.target.value }))
                }
              />
            </div>
          </div>
        </div>

        {/* Verified seal info */}
        {user.emailVerified && (
          <div className="flex items-center gap-3 rounded-xl border border-arena-border bg-arena-surface p-3">
            <VerifiedBadge size="md" verified />
            <div>
              <span className="block text-sm font-extrabold text-arena-text">
                {t("editProfileSheet.verifiedAthlete")}
              </span>
              <span className="mt-0.5 block text-xs text-arena-text-muted">
                {t("editProfileSheet.verifiedAthleteDesc")}
              </span>
            </div>
          </div>
        )}

        {saveStatus === "saved" && (
          <div className="flex items-center gap-2 rounded-lg border border-green-500/20 bg-green-500/10 px-3 py-2 text-sm text-green-300">
            <CheckCircle2 size={16} />
            {t("feedback.updatedDescription")}
          </div>
        )}
        {saveStatus === "error" && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {t("feedback.saveError")}
          </div>
        )}

        <Button
          loading={isPending}
          onClick={handleSave}
          disabled={isPending || isUploading || form.name.trim().length < 2}
          className="press h-11 w-full gap-1.5 rounded-xl bg-arena-primary text-sm font-bold text-arena-on-primary transition-all hover:bg-arena-primary/90"
        >
          {!isPending && <Save className="h-4 w-4" />}
          {isPending ? t("actions.saving") : t("actions.save")}
        </Button>
      </div>
    </BottomSheet>
  );
}
