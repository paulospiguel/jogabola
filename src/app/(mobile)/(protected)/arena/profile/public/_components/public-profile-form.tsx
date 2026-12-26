"use client";
import {
  ArrowLeft,
  CalendarDays,
  Camera,
  Check,
  ChevronRight,
  Globe2,
  History,
  LockKeyhole,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { type ReactNode, useRef, useState, useTransition } from "react";
import {
  hidePublicProfile,
  savePublicProfile,
} from "@/actions/player-profile.actions";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast-custom";
import type { PublishBlocker } from "@/lib/player-profile";
import { publicProfileSettingsSchema } from "@/schemas/player-profile.schema";
import { DiscardChanges } from "../../_components/discard-changes";
import { Portrait } from "../../_components/profile-header";
import { PublicProfileShareCard } from "./public-profile-share-card";
import {
  PublicProfileSocialsSection,
  type SocialFieldsState,
} from "./public-profile-socials-section";

interface Settings extends SocialFieldsState {
  handle: string;
  city: string;
  openToTeams: boolean;
  showVerifiedHistory: boolean;
  isPublic: boolean;
}
interface Props {
  initialHistory: boolean;
  user: { id: string; name: string; image: string | null };
  savedHandle: string | null;
  initial: Settings;
  blocker: PublishBlocker | null;
  history: { teamId: number; teamName: string; matches: number }[];
  children: ReactNode;
}
type Panel = "home" | "data" | "history" | "visibility";
const editProfile = "/arena/profile?sheet=edit-profile";
const messages = [
  "INVALID_HANDLE",
  "HANDLE_TAKEN",
  "INVALID_INSTAGRAM",
  "INVALID_SOCIAL",
  "BIRTH_DATE_REQUIRED",
  "UNDERAGE",
];
export function PublicProfileForm({
  initialHistory,
  user,
  savedHandle,
  initial,
  blocker,
  history,
  children,
}: Props) {
  const t = useTranslations("playerProfile"),
    v = useTranslations("profileV5"),
    common = useTranslations("common");
  const router = useRouter(),
    { toast } = useToast();
  const [panel, setPanel] = useState<Panel>(
    initialHistory ? "history" : "home",
  );
  const [saved, setSaved] = useState(initial);
  const [handle, setHandle] = useState(savedHandle);
  const [draft, setDraft] = useState(initial);
  const [discard, setDiscard] = useState(false);
  const changed = Object.keys(saved).some(
    k => draft[k as keyof Settings] !== saved[k as keyof Settings],
  );
  const [review, setReview] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const header = useRef<HTMLHeadingElement>(null);
  const published = saved.isPublic && !blocker && Boolean(handle);
  const hiding = panel === "home" && published;
  const Status = published ? Globe2 : LockKeyhole;
  const panels = [
    ["data", Camera, v("pageData"), v("pageHint")],
    ["history", History, t("history.title"), v("careerHint")],
    ["visibility", SlidersHorizontal, v("visibility"), v("visibilityHint")],
  ] as const;
  function clearHistoryPanel() {
    if (!new URLSearchParams(window.location.search).has("panel")) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("panel");
    window.history.replaceState(window.history.state, "", url);
  }

  function navigate(next: Panel) {
    if (next === "home") clearHistoryPanel();
    setPanel(next);
    setError("");
    setReview(false);
    setDraft(current =>
      handle ? saved : { ...saved, handle: current.handle },
    );
    requestAnimationFrame(() => {
      header.current?.focus({ preventScroll: true });
      header.current?.scrollIntoView({ block: "start" });
    });
  }
  function change(update: Partial<Settings>) {
    setDraft(prev => ({ ...prev, ...update }));
    setError("");
  }
  function errorText(key: string) {
    if (key === "BIRTH_DATE_REQUIRED") return v("noDate");
    return t(`errors.${messages.includes(key) ? key : "generic"}`);
  }
  function save(makePublic: boolean) {
    if (pending || (makePublic && (!handle || blocker))) return;
    const parsed = hiding
      ? null
      : publicProfileSettingsSchema.safeParse({
          ...draft,
          isPublic: makePublic,
        });
    if (parsed && !parsed.success) {
      setError(errorText(parsed.error.issues[0]?.message));
      return;
    }
    if ((makePublic || hiding) && !review) {
      setReview(true);
      setError("");
      return;
    }
    setError("");
    start(async () => {
      const result = await (parsed
        ? savePublicProfile(parsed.data)
        : hidePublicProfile({})
      ).catch(() => null);
      if (!result?.success) {
        setError(errorText(result?.error.code ?? "generic"));
        return;
      }
      const updated = {
        ...(hiding ? saved : draft),
        handle: result.data.handle,
        isPublic: makePublic,
      };
      setHandle(updated.handle);
      setSaved(updated);
      setDraft(updated);
      setReview(false);
      clearHistoryPanel();
      setPanel("home");
      toast.success(t("settings.saved"));
      router.refresh();
      requestAnimationFrame(() => header.current?.focus());
    });
  }
  const linkField = (
    <label>
      {t("settings.handle")}
      <span className="pf-address">
        <span>/players/</span>
        <input
          aria-describedby="pf-handle-tip"
          autoCapitalize="none"
          spellCheck={false}
          minLength={3}
          maxLength={30}
          value={draft.handle}
          onChange={e => change({ handle: e.target.value.toLowerCase() })}
        />
      </span>
      <small id="pf-handle-tip" className="pf-muted">
        {t("settings.handleHint")}{" "}
        {handle && draft.handle !== handle && v("updatedLink")}
      </small>
    </label>
  );
  const visibility = (
    <div className="pf-stack">
      {(["showVerifiedHistory", "openToTeams"] as const).map(key =>
        key === "openToTeams" && panel === "history" ? null : (
          <div key={key}>
            <div className="pf-inline pf-toggle">
              <b id={key}>
                {key === "showVerifiedHistory"
                  ? v("history")
                  : t("settings.openToTeams")}
              </b>
              <Switch
                className="press shrink-0"
                aria-labelledby={key}
                aria-describedby={`${key}-hint`}
                checked={draft[key]}
                onCheckedChange={value => change({ [key]: value })}
                disabled={pending}
              />
            </div>
            <p className="pf-muted" id={`${key}-hint`}>
              {key === "showVerifiedHistory"
                ? v("historyHint")
                : v("inviteHint")}
            </p>
          </div>
        ),
      )}
    </div>
  );
  const commit = (
    <div className="pf-stack">
      {error && !review && <p role="alert">{error}</p>}
      <button
        type="button"
        className="press pf-button w-full"
        disabled={pending}
        onClick={() => save(published)}
      >
        {pending
          ? t("settings.saving")
          : published
            ? v("reviewChange")
            : !handle
              ? v("savePrivate")
              : panel === "data"
                ? v("saveSettings")
                : v("saveVisibility")}
      </button>
    </div>
  );
  const personal = (
    <Link
      href={editProfile}
      className="press pf-row"
      onClick={e => {
        if (pending || changed) {
          e.preventDefault();
          setError(v("saveFirst"));
        }
      }}
    >
      <Camera className="pf-icon" />
      <span>
        <b>{v("personalData")}</b>
        <small>{v("personalHint")}</small>
      </span>
      <ChevronRight size={17} />
    </Link>
  );
  return (
    <div className="pf-page pf-public">
      <header className="pf-inline">
        {panel === "home" ? (
          <Link
            className="pf-back press"
            href="/arena/profile"
            onClick={event => {
              if (pending || changed) {
                event.preventDefault();
                if (!pending) setDiscard(true);
              }
            }}
            aria-label={t("settings.back")}
          >
            <ArrowLeft />
          </Link>
        ) : (
          <button
            type="button"
            className="pf-back press"
            aria-label={t("settings.back")}
            disabled={pending}
            onClick={() => (changed ? setDiscard(true) : navigate("home"))}
          >
            <ArrowLeft />
          </button>
        )}
        <h1 ref={header} tabIndex={-1}>
          {panels.find(([id]) => id === panel)?.[2] ?? v("athletePage")}
        </h1>
      </header>
      <section className="pf-stack pf-enter" key={panel}>
        {panel === "home" ? (
          <>
            <div className="pf-cover">
              <div>
                <p className="pf-inline">
                  <Status size={18} />
                  {published ? v("published") : t("settings.statusPrivate")}
                </p>
                <h2>{user.name}</h2>
                <p>
                  {published
                    ? v("everyone")
                    : handle
                      ? v("onlyYou")
                      : v("draft")}
                </p>
              </div>
              {user.image && (
                <div className="pf-cover-photo">
                  <Portrait {...user} />
                </div>
              )}
            </div>
            {blocker && (
              <div className="pf-stack">
                <div>
                  <div className="pf-inline">
                    <LockKeyhole className="text-arena-primary" size={20} />
                    <b>
                      {v(blocker === "UNDERAGE" ? "ageTitle" : "missingBirth")}
                    </b>
                  </div>
                  <p className="pf-muted">{v("ageRule")}</p>
                </div>
                {blocker === "BIRTH_DATE_REQUIRED" && (
                  <Link className="pf-button press" href={editProfile}>
                    <CalendarDays size={18} />
                    {v("addBirth")}
                  </Link>
                )}
              </div>
            )}
            {handle ? (
              <PublicProfileShareCard
                key={handle + published}
                savedHandle={handle}
                isPublic={published}
                playerName={user.name}
              />
            ) : (
              linkField
            )}
            <div className="pf-sections">
              {panels.map(([id, Icon, label, hint]) => (
                <button
                  type="button"
                  key={id}
                  className="pf-row press"
                  onClick={() => navigate(id)}
                  disabled={pending}
                >
                  <Icon className="pf-icon" />
                  <span>
                    <b>{label}</b>
                    <small>{hint}</small>
                  </span>
                  <ChevronRight size={17} />
                </button>
              ))}
            </div>
            {!handle
              ? commit
              : !blocker && (
                  <>
                    {error && !review && <p role="alert">{error}</p>}
                    <button
                      type="button"
                      className="press pf-soft pf-outline"
                      disabled={pending}
                      onClick={() => save(!published)}
                    >
                      {published ? (
                        <LockKeyhole size={17} />
                      ) : (
                        <Globe2 size={17} />
                      )}
                      {pending
                        ? t("settings.saving")
                        : v(published ? "makePrivate" : "reviewPublish")}
                    </button>
                  </>
                )}
          </>
        ) : (
          <>
            {published && <p className="pf-muted">{v("publicUpdate")}</p>}
            {!handle && linkField}
            {panel === "data" && (
              <>
                {handle && linkField}
                <label>
                  {t("settings.city")}
                  <input
                    type="text"
                    maxLength={60}
                    value={draft.city}
                    autoComplete="address-level2"
                    onChange={e => change({ city: e.target.value })}
                  />
                </label>
                {personal}
                <PublicProfileSocialsSection
                  idPrefix="pf"
                  values={draft}
                  onChange={(k, value) => change({ [k]: value })}
                />
              </>
            )}
            {panel === "history" && (
              <>
                <h2 className="pf-kicker">{v("registered")}</h2>
                <p className="pf-muted">{v("recordHint")}</p>
                {history.length ? (
                  <ul>
                    {history.map(row => (
                      <li className="pf-row" key={row.teamId}>
                        <ShieldCheck className="pf-icon" />
                        <span>
                          <b>{row.teamName}</b>
                          <small>
                            {v("recordCount", { count: row.matches })}
                          </small>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="pf-muted">{v("noHistory")}</p>
                )}
              </>
            )}
            {visibility}
            {commit}
            {panel === "history" && children}
            {panel === "visibility" && (
              <button
                type="button"
                disabled={pending}
                className="press pf-row"
                onClick={() => {
                  if (
                    draft.showVerifiedHistory !== saved.showVerifiedHistory ||
                    draft.openToTeams !== saved.openToTeams
                  ) {
                    setError(v("saveFirst"));
                    return;
                  }
                  navigate("history");
                }}
              >
                <History className="pf-icon" />
                <span>
                  <b>{t("history.title")}</b>
                  <small>{v("careerHint")}</small>
                </span>
                <ChevronRight size={17} />
              </button>
            )}
          </>
        )}
      </section>
      {discard && (
        <DiscardChanges
          onResume={() => setDiscard(false)}
          onDiscard={() => {
            setDiscard(false);
            if (panel === "home") router.push("/arena/profile");
            else {
              navigate("home");
              setDraft(saved);
            }
          }}
        />
      )}
      {review && !blocker && (
        <BottomSheet
          title={v(
            hiding
              ? "confirmPrivate"
              : published
                ? "reviewChange"
                : "confirmTitle",
          )}
          onClose={() => {
            if (!pending) {
              setReview(false);
              setError("");
            }
          }}
          closeOnOutsideClick={!pending}
        >
          <div className="pf-stack pf-confirm pf-scroll">
            {hiding ? (
              <>
                <b>{v("privateResult")}</b>
                <p className="pf-muted">{v("publishLater")}</p>
              </>
            ) : (
              <>
                <b>{v("publicPreview")}</b>
                <p className="pf-muted break-all">/players/{draft.handle}</p>
                {draft.handle !== handle && <p>{v("updatedLink")}</p>}
                <h2 className="pf-kicker">{v("visible")}</h2>
                <p>{v("publicList")}</p>
                {draft.showVerifiedHistory && (
                  <p className="pf-inline">
                    <Check size={18} />
                    {v("confirmations")}
                  </p>
                )}
                {draft.openToTeams && (
                  <p className="pf-inline">
                    <Check size={18} />
                    {t("settings.openToTeams")}
                  </p>
                )}
                <p className="pf-muted pf-inline">
                  <LockKeyhole className="shrink-0" size={20} />
                  {v("privateFields")}
                </p>
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <button
              type="button"
              className="press pf-button"
              disabled={pending}
              onClick={() => save(!hiding)}
            >
              {hiding ? <LockKeyhole size={18} /> : <Globe2 size={18} />}
              {pending
                ? t("settings.saving")
                : v(
                    hiding
                      ? "makePrivate"
                      : published
                        ? "saveSettings"
                        : "publish",
                  )}
            </button>
            <button
              type="button"
              className="press pf-soft"
              disabled={pending}
              onClick={() => {
                setReview(false);
                setError("");
              }}
            >
              {common("cancel")}
            </button>
          </div>
        </BottomSheet>
      )}
    </div>
  );
}
