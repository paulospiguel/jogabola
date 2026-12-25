"use client";
import { ArrowLeft, Bell } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { updateUserSettings } from "@/actions/settings.actions";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast-custom";
import { locales } from "@/i18n/configs";
import { useSession } from "@/lib/auth-client";

export function ProfileNotificationsSheet({
  onClose,
  onBack,
}: {
  onClose: () => void;
  onBack: () => void;
}) {
  const v = useTranslations("profileV5"),
    t = useTranslations("settingsPage"),
    loc = useTranslations("locales");
  const current = useLocale(),
    router = useRouter();
  const { data: session, refetch } = useSession();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [overrides, setOverrides] = useState<
    Parameters<typeof updateUserSettings>[0]
  >({});
  const enabled =
    overrides.notificationsEnabled ??
    (session?.user as { notificationsEnabled?: boolean } | undefined)
      ?.notificationsEnabled;
  function save(change: Parameters<typeof updateUserSettings>[0]) {
    if (pending) return;
    const previous = overrides;
    setOverrides({ ...previous, ...change });
    start(async () => {
      const result = await updateUserSettings(change).catch(() => null);
      if (!result?.success) {
        setOverrides(previous);
        toast.error(t("messages.error"));
        return;
      }
      void refetch();
      router.refresh();
      toast.success(t("messages.success"));
    });
  }
  return (
    <BottomSheet title={v("notices")} onClose={onClose}>
      <div
        className="pf-scroll pf-stack pf-fields pf-account"
        aria-busy={pending}
      >
        <div className="pf-row pf-toggle border-b border-arena-border">
          <Bell className="pf-icon" />
          <span>
            <b id="pf-notifications">{v("notifications")}</b>
          </span>
          <Switch
            className="press"
            aria-labelledby="pf-notifications"
            disabled={pending || enabled == null}
            checked={enabled === true}
            onCheckedChange={value => save({ notificationsEnabled: value })}
          />
        </div>
        <label>
          {v("locale")}
          <select
            disabled={pending}
            value={overrides.locale ?? current}
            onChange={e => save({ locale: e.target.value })}
          >
            {locales.map(lang => (
              <option key={lang} value={lang}>
                {loc(lang)}
              </option>
            ))}
          </select>
        </label>
        <p className="pf-muted">{v("autoSave")}</p>
        <button type="button" className="press pf-soft mt-6" onClick={onBack}>
          <ArrowLeft size={17} />
          {v("backPrefs")}
        </button>
      </div>
    </BottomSheet>
  );
}
