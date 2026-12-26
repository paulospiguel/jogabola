"use client";
import { useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  ChevronRight,
  LockKeyhole,
  Target,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { type ChangeEvent, useRef, useState, useTransition } from "react";
import { updateUserProfile } from "@/actions/profile.actions";
import { JbAvatar } from "@/components/arena/avatar";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { OptionPicker } from "@/components/arena/option-picker";
import { useAvatarUpload } from "@/hooks/use-avatar-upload";
import { useToast } from "@/hooks/use-toast-custom";
import { useSession } from "@/lib/auth-client";
import {
  getRegionDisplayName,
  PROFILE_COUNTRY_CODES,
} from "@/lib/profile-details";
import { PREFERRED_FEET, type PreferredFoot } from "@/schemas/profile.schema";
import { DiscardChanges } from "./discard-changes";
import type { ProfileUser } from "./profile-container";

interface Props {
  published: boolean;
  user: ProfileUser;
  onClose: () => void;
}
const feet = {
  left: "footLeft",
  right: "footRight",
  both: "footBoth",
} as const;
export function ProfileEditSheet({ user, published, onClose }: Props) {
  const t = useTranslations("profilePage"),
    v = useTranslations("profileV5");
  const locale = useLocale(),
    router = useRouter(),
    cache = useQueryClient();
  const { refetch } = useSession();
  const { toast } = useToast();
  const input = useRef<HTMLInputElement>(null);
  const {
    uploadAvatar,
    isUploading,
    error: uploadError,
    clearError,
  } = useAvatarUpload();
  const [tab, setTab] = useState<"personal" | "football">("personal");
  const [pending, start] = useTransition();
  const [discard, setDiscard] = useState(false);
  const [error, setError] = useState("");
  const initial = {
    name: user.name,
    phone: user.phone ?? "",
    image: user.image,
    nationality: user.nationality ?? "",
    birthDate: user.birthDate ?? "",
    bio: user.bio ?? "",
    shirtNumber: String(user.shirtNumber ?? ""),
    preferredFoot: (user.preferredFoot ?? "") as PreferredFoot | "",
  };
  const [form, setForm] = useState(initial);
  const changed = Object.keys(initial).some(
    k => form[k as keyof typeof form] !== initial[k as keyof typeof initial],
  );
  const countries = Array.from(
    new Set<string>([...PROFILE_COUNTRY_CODES, form.nationality]),
  ).filter(Boolean);
  const busy = isUploading || pending;
  function patch(part: Partial<typeof form>) {
    setForm(prev => ({ ...prev, ...part }));
    setError("");
  }
  async function photo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    clearError();
    const url = await uploadAvatar(file);
    if (url) patch({ image: url });
  }
  function save() {
    if (busy) return;
    const number = form.shirtNumber.trim() ? Number(form.shirtNumber) : null;
    if (form.name.trim().length < 2) {
      setTab("personal");
      setError(v("reviewFields"));
      return;
    }
    if (
      number !== null &&
      (!Number.isInteger(number) || number < 1 || number > 99)
    ) {
      setTab("football");
      setError(v("reviewFields"));
      return;
    }
    start(async () => {
      try {
        const result = await updateUserProfile({
          ...form,
          name: form.name.trim(),
          shirtNumber: number,
          birthDate:
            form.birthDate === initial.birthDate ? undefined : form.birthDate,
        });
        if (!result.success) {
          setError(t("feedback.saveError"));
          return;
        }
        void refetch();
        for (const key of [
          ["squad"],
          ["dashboard", "squad"],
          ["athlete-profile"],
        ])
          void cache.invalidateQueries({ queryKey: key });
        toast.success(t("feedback.updatedDescription"));
        router.refresh();
        onClose();
      } catch {
        setError(t("feedback.saveError"));
      }
    });
  }
  return (
    <BottomSheet
      title={t("editProfileSheet.title")}
      noPad
      onClose={() => {
        if (!busy) {
          if (changed) setDiscard(true);
          else onClose();
        }
      }}
      closeOnOutsideClick={!busy && !changed}
    >
      <form
        className="pf-edit"
        onSubmit={e => {
          e.preventDefault();
          save();
        }}
      >
        <div className="pf-tabs">
          {(["personal", "football"] as const).map(key => (
            <button
              type="button"
              className="press"
              key={key}
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
            >
              {v(key)}
            </button>
          ))}
        </div>
        <fieldset className="pf-scroll pf-stack" key={tab} disabled={busy}>
          {tab === "personal" ? (
            <>
              <div className="pf-inline pf-photo">
                <JbAvatar
                  name={form.name}
                  id={user.id}
                  image={form.image}
                  size={65}
                />
                <input
                  ref={input}
                  hidden
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  aria-label={t("editProfileSheet.changePhoto")}
                  onChange={photo}
                />
                <button
                  className="press pf-soft"
                  type="button"
                  onClick={() => input.current?.click()}
                >
                  <Camera size={17} />
                  {t(
                    isUploading
                      ? "editProfileSheet.uploadingPhoto"
                      : "editProfileSheet.changePhoto",
                  )}
                </button>
                {form.image && (
                  <button
                    type="button"
                    className="press pf-soft"
                    onClick={() => {
                      clearError();
                      patch({ image: null });
                    }}
                  >
                    <Trash2 size={16} />
                    {t("editProfileSheet.removePhoto")}
                  </button>
                )}
              </div>
              {uploadError && (
                <p role="alert">{t("editProfileSheet.photoError")}</p>
              )}
              <label>
                {v("personalName")}
                <input
                  autoComplete="name"
                  required
                  minLength={2}
                  value={form.name}
                  onChange={e => patch({ name: e.target.value })}
                />
              </label>
              <div className="pf-pair">
                <label htmlFor="pf-nationality">
                  {v("nationality")}
                  <OptionPicker
                    id="pf-nationality"
                    value={form.nationality}
                    title={v("nationality")}
                    onValueChange={next => patch({ nationality: next })}
                    emptyOptionLabel={t(
                      "editProfileSheet.nationalityUndefined",
                    )}
                    options={countries.map(code => ({
                      value: code,
                      label: getRegionDisplayName(code, locale),
                      flag: code,
                    }))}
                    className="pf-picker"
                  />
                </label>
                <label>
                  {v("birth")}
                  <input
                    type="date"
                    autoComplete="bday"
                    min="1900-01-01"
                    max={new Date().toISOString().slice(0, 10)}
                    value={form.birthDate.length === 4 ? "" : form.birthDate}
                    onChange={e => patch({ birthDate: e.target.value })}
                  />
                  {form.birthDate.length === 4 && (
                    <small>{form.birthDate}</small>
                  )}
                </label>
              </div>
              <label>
                {v("phone")}
                <input
                  type="tel"
                  autoComplete="tel"
                  maxLength={32}
                  placeholder={t("editProfileSheet.phonePlaceholder")}
                  value={form.phone}
                  onChange={e => patch({ phone: e.target.value })}
                />
              </label>
              <label>
                {v(user.emailVerified ? "verified" : "unverified")}
                <input readOnly value={user.email} />
              </label>
              <p className="pf-inline pf-muted">
                <LockKeyhole size={20} className="shrink-0" />
                {v("privateFields")} {published && v("dateChange")}
              </p>
            </>
          ) : (
            <>
              <fieldset>
                <legend className="mb-2">{v("foot")}</legend>
                <div className="pf-tabs">
                  {PREFERRED_FEET.map(key => (
                    <button
                      type="button"
                      key={key}
                      className="press"
                      aria-pressed={form.preferredFoot === key}
                      onClick={() =>
                        patch({
                          preferredFoot: form.preferredFoot === key ? "" : key,
                        })
                      }
                    >
                      {t(`editProfileSheet.${feet[key]}`)}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label>
                {v("number")}
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="99"
                  placeholder={t("editProfileSheet.shirtPlaceholder")}
                  value={form.shirtNumber}
                  onChange={e => patch({ shirtNumber: e.target.value })}
                />
              </label>
              <label>
                {v("about")}
                <textarea
                  rows={4}
                  maxLength={200}
                  value={form.bio}
                  onChange={e => patch({ bio: e.target.value })}
                />
                <small>{form.bio.length}/200</small>
              </label>
              <Link
                href="/arena/profile/self-assessment"
                className="press pf-row"
                onClick={e => {
                  if (changed || busy) {
                    e.preventDefault();
                    setError(v("saveFirst"));
                  }
                }}
              >
                <Target size={23} />
                <span>
                  <b>{v("positionLink")}</b>
                  <small>{v("positionHint")}</small>
                </span>
                <ChevronRight size={18} />
              </Link>
            </>
          )}
        </fieldset>
        <footer>
          {error && <p role="alert">{error}</p>}
          <button
            type="submit"
            className="press pf-button w-full"
            disabled={busy}
          >
            {pending ? t("actions.saving") : v("save")}
          </button>
        </footer>
      </form>
      {discard && (
        <DiscardChanges
          onDiscard={onClose}
          onResume={() => setDiscard(false)}
        />
      )}
    </BottomSheet>
  );
}
