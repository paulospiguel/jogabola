"use client";

import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  type ChangeEvent,
  useId,
  useRef,
  useState,
  useTransition,
} from "react";
import { savePublicProfile } from "@/actions/player-profile.actions";
import { JbAvatar } from "@/components/arena/avatar";
import { NationalityFlag } from "@/components/arena/nationality-flag";
import { Loader } from "@/components/ui/loader";
import { LoadingAnnouncement } from "@/components/ui/page-loader";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAvatarUpload } from "@/hooks/use-avatar-upload";
import { useSession } from "@/lib/auth-client";
import {
  getRegionDisplayName,
  PROFILE_COUNTRY_CODES,
} from "@/lib/profile-details";
import type { PublicProfileSettingsInput } from "@/schemas/player-profile.schema";
import { PublicProfileShareCard } from "./public-profile-share-card";
import { PublicProfileSocialsSection } from "./public-profile-socials-section";

const inputClass =
  "h-11 w-full rounded-xl border border-arena-border bg-arena-bg px-3 text-[14px] text-arena-text placeholder:text-arena-text-muted focus-visible:border-arena-primary focus-visible:outline-none";

const KNOWN_ERRORS = [
  "BIRTH_DATE_REQUIRED",
  "UNDERAGE",
  "HANDLE_TAKEN",
  "INVALID_SOCIAL",
];

interface FormValues extends PublicProfileSettingsInput {
  tiktok: string;
  youtube: string;
  x: string;
  website: string;
  bio: string;
  nationality: string;
  birthYear: string;
  image: string | null;
}

interface Props {
  user: {
    id: string;
    name: string;
    image: string | null;
    emailVerified: boolean;
  };
  initial: FormValues;
  savedHandle: string | null;
}

export function PublicProfileForm({ user, initial, savedHandle }: Props) {
  const t = useTranslations("playerProfile");
  const tProfile = useTranslations("profilePage");
  const locale = useLocale();
  const router = useRouter();
  const { refetch: refetchSession } = useSession();
  const id = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    uploadAvatar,
    isUploading,
    error: uploadError,
    clearError: clearUploadError,
  } = useAvatarUpload();

  const [values, setValues] = useState<FormValues>(initial);
  const [savedHandleValue, setSavedHandleValue] = useState(savedHandle);
  const [savedEnabled, setSavedEnabled] = useState(initial.isPublic);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  const currentYear = new Date().getFullYear();
  const minBirthYear = currentYear - 100;
  const maxBirthYear = currentYear - 5;

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setSaved(false);
    setValues(current => ({ ...current, [key]: value }));
  };

  const handlePhotoSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    clearUploadError();
    const uploadedUrl = await uploadAvatar(file);
    if (uploadedUrl) {
      set("image", uploadedUrl);
    }
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const result = await savePublicProfile(values);
      if (result.success) {
        setSavedHandleValue(result.data.handle);
        setSavedEnabled(values.isPublic);
        setSaved(true);
        router.refresh();
        void refetchSession();
        return;
      }
      const { code, fieldErrors } = result.error;
      if (fieldErrors?.handle) setError("INVALID_HANDLE");
      else if (fieldErrors?.instagram) setError("INVALID_INSTAGRAM");
      else if (
        fieldErrors?.tiktok ||
        fieldErrors?.youtube ||
        fieldErrors?.x ||
        fieldErrors?.website
      ) {
        setError("INVALID_SOCIAL");
      } else if (fieldErrors?.birthYear) setError("BIRTH_DATE_REQUIRED");
      else setError(KNOWN_ERRORS.includes(code) ? code : "generic");
    });
  };

  const toggles = [
    ["isPublic", "publish"],
    ["openToTeams", "openToTeams"],
    ["showVerifiedHistory", "showHistory"],
  ] as const;

  return (
    <>
      <header className="flex flex-col gap-2">
        <Link
          href="/arena/profile"
          className="press flex min-h-11 w-fit items-center gap-1.5 font-bold text-[13px] text-arena-text-sec"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t("settings.back")}
        </Link>
        <h1 className="jb-title">{t("settings.title")}</h1>
        <p className="text-[14px] text-arena-text-sec">{t("settings.sub")}</p>
      </header>

      <PublicProfileShareCard
        savedHandle={savedHandleValue}
        draftHandle={values.handle}
        isPublic={savedEnabled}
        playerName={user.name}
      />

      <form onSubmit={submit} className="jb-card flex flex-col gap-5 p-5">
        {/* Photo & Quick Identity */}
        <div className="flex flex-col gap-4 border-b border-arena-border/60 pb-5">
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-arena-border/70 bg-arena-bg/50 px-4 py-4 sm:flex-row sm:items-center sm:gap-4">
            <div className="relative inline-flex shrink-0 leading-none">
              <JbAvatar
                id={user.id}
                name={user.name}
                image={values.image}
                size={76}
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
              aria-label={tProfile("editProfileSheet.changePhoto")}
              onChange={handlePhotoSelected}
            />

            <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center sm:items-start sm:text-left">
              <div>
                <p className="text-sm font-bold text-arena-text">
                  {t("settings.photoTitle")}
                </p>
                <p className="text-xs text-arena-text-muted">
                  {t("settings.photoHint")}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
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
                    <Camera className="size-3.5" />
                  )}
                  {isUploading
                    ? tProfile("editProfileSheet.uploadingPhoto")
                    : tProfile("editProfileSheet.changePhoto")}
                </button>
                {values.image && (
                  <button
                    type="button"
                    onClick={() => {
                      clearUploadError();
                      set("image", null);
                    }}
                    disabled={isUploading || isPending}
                    className="press inline-flex h-9 items-center gap-1.5 rounded-xl border border-arena-border bg-transparent px-3 text-xs font-semibold text-arena-text-sec transition-colors hover:border-arena-danger/45 hover:text-arena-danger disabled:opacity-50"
                  >
                    <Trash2 className="size-3.5" />
                    {tProfile("editProfileSheet.removePhoto")}
                  </button>
                )}
              </div>
              {uploadError && (
                <p className="text-xs font-medium text-arena-danger">
                  {tProfile("editProfileSheet.photoError")}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={`${id}-bio`} className="jb-kicker mb-0!">
                {tProfile("editProfileSheet.bio")}
              </label>
              <span className="jb-mono text-2xs font-semibold text-arena-text-muted">
                {values.bio.length}/200
              </span>
            </div>
            <Textarea
              id={`${id}-bio`}
              rows={3}
              maxLength={200}
              placeholder={tProfile("editProfileSheet.bioPlaceholder")}
              className="min-h-[80px] rounded-xl border-arena-border bg-arena-bg px-3 py-2.5 text-sm text-arena-text placeholder:text-arena-text-muted"
              value={values.bio}
              onChange={e => set("bio", e.target.value.slice(0, 200))}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-nationality`} className="jb-kicker mb-0!">
                {tProfile("editProfileSheet.nationality")}
              </label>
              <Select
                value={values.nationality || "__none__"}
                onValueChange={value =>
                  set("nationality", value === "__none__" ? "" : value)
                }
              >
                <SelectTrigger
                  id={`${id}-nationality`}
                  className="h-11 rounded-xl border-arena-border bg-arena-bg px-3 text-arena-text"
                  style={{ borderRadius: "12px" }}
                >
                  <SelectValue>
                    <span className="flex items-center gap-2">
                      <NationalityFlag
                        nationality={values.nationality || null}
                        undefinedLabel={tProfile(
                          "editProfileSheet.nationalityUndefined",
                        )}
                        size={16}
                      />
                      <span className="truncate">
                        {values.nationality
                          ? getRegionDisplayName(values.nationality, locale)
                          : tProfile("editProfileSheet.nationalityUndefined")}
                      </span>
                    </span>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="border-arena-border bg-arena-surface text-arena-text">
                  <SelectItem value="__none__">
                    <span className="flex items-center gap-2">
                      <NationalityFlag
                        nationality={null}
                        undefinedLabel={tProfile(
                          "editProfileSheet.nationalityUndefined",
                        )}
                        size={16}
                      />
                      <span className="text-arena-text-sec">
                        {tProfile("editProfileSheet.nationalityUndefined")}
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

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-birthYear`} className="jb-kicker mb-0!">
                {t("settings.birthYear")}
              </label>
              <input
                id={`${id}-birthYear`}
                type="number"
                inputMode="numeric"
                min={minBirthYear}
                max={maxBirthYear}
                placeholder={t("settings.birthYearPlaceholder")}
                className={inputClass}
                value={values.birthYear}
                onChange={e =>
                  set(
                    "birthYear",
                    e.target.value.replace(/\D/g, "").slice(0, 4),
                  )
                }
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-city`} className="jb-kicker mb-0!">
                {t("settings.city")}
              </label>
              <input
                id={`${id}-city`}
                className={inputClass}
                value={values.city}
                onChange={e => set("city", e.target.value)}
                maxLength={60}
              />
            </div>
          </div>
          <p className="text-xs text-arena-text-muted">
            {t("settings.birthYearHint")}
          </p>
        </div>

        {/* Visibility & Link */}
        <div className="flex flex-col gap-4">
          {toggles.map(([key, label]) => (
            <div key={key} className="flex items-center justify-between gap-4">
              <label htmlFor={`${id}-${key}`} className="min-w-0">
                <span className="block font-bold text-[14px] text-arena-text">
                  {t(`settings.${label}`)}
                </span>
                {key === "isPublic" ? (
                  <span className="text-[12px] text-arena-text-sec">
                    {t("settings.publishSub")}
                  </span>
                ) : null}
              </label>
              <Switch
                id={`${id}-${key}`}
                checked={values[key]}
                onCheckedChange={checked => set(key, checked)}
              />
            </div>
          ))}

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-handle`} className="jb-kicker mb-0!">
              {t("settings.handle")}
            </label>
            <span className="flex items-center gap-2">
              <span className="text-[14px] font-semibold text-arena-text-muted">
                /players/
              </span>
              <input
                id={`${id}-handle`}
                className={inputClass}
                value={values.handle}
                onChange={e => set("handle", e.target.value.toLowerCase())}
                autoCapitalize="none"
                spellCheck={false}
                maxLength={30}
                required
              />
            </span>
            <span className="text-[12px] text-arena-text-muted">
              {t("settings.handleHint")}
            </span>
          </div>
        </div>

        {/* Social Links */}
        <PublicProfileSocialsSection
          idPrefix={id}
          values={{
            instagram: values.instagram,
            tiktok: values.tiktok,
            youtube: values.youtube,
            x: values.x,
            website: values.website,
          }}
          onChange={(key, value) => set(key, value)}
        />

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-arena-danger/30 bg-arena-danger/10 px-3.5 py-2.5 text-[13px] font-medium text-arena-danger"
          >
            {t(`errors.${error}`)}
          </p>
        ) : null}

        <div className="sticky bottom-[calc(76px+env(safe-area-inset-bottom))] z-10 -mx-5 -mb-5 mt-1 flex flex-wrap items-center gap-3 rounded-b-[inherit] border-t border-arena-border bg-arena-surface/95 px-5 py-3 backdrop-blur md:bottom-0">
          <button
            aria-busy={isPending}
            type="submit"
            disabled={isPending || isUploading}
            className="press inline-flex h-11 items-center gap-2 rounded-xl bg-arena-primary px-6 font-black text-[13px] text-arena-on-primary transition-colors hover:bg-arena-primary/90 disabled:opacity-60"
          >
            {isPending ? (
              <Loader />
            ) : (
              <Save className="size-4" aria-hidden="true" />
            )}
            {isPending ? t("settings.saving") : t("settings.save")}
          </button>
          <span
            aria-live="polite"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-arena-primary"
          >
            {saved ? (
              <>
                <CheckCircle2 className="size-4" aria-hidden="true" />
                {t("settings.saved")}
              </>
            ) : null}
          </span>
        </div>
      </form>

      <nav className="jb-card flex flex-col gap-2 p-5">
        <span className="jb-kicker">{t("settings.completeTitle")}</span>
        <Link
          href="/arena/profile/self-assessment"
          className="press flex min-h-11 items-center gap-2 font-bold text-[14px] text-arena-primary"
        >
          <Sparkles className="size-4" aria-hidden="true" />
          {t("settings.completeRating")}
        </Link>
      </nav>
    </>
  );
}
