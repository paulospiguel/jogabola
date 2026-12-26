"use client";
import { ArrowLeft, Bell, ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { updateUserSettings } from "@/actions/settings.actions";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { NationalityFlag } from "@/components/arena/nationality-flag";
import { LANGUAGE_FLAGS, LanguageDialog } from "@/components/language-selector";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast-custom";
import type { Locale } from "@/i18n/configs";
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
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerError, setPickerError] = useState<string | null>(null);
  const [pendingLocale, setPendingLocale] = useState<Locale | null>(null);
  function save(
    change: Parameters<typeof updateUserSettings>[0],
    onDone?: (ok: boolean) => void,
  ) {
    if (pending) return;
    const previous = overrides;
    setOverrides({ ...previous, ...change });
    start(async () => {
      const result = await updateUserSettings(change).catch(() => null);
      if (!result?.success) {
        setOverrides(previous);
        toast.error(t("messages.error"));
        onDone?.(false);
        return;
      }
      onDone?.(true);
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
        <div className="pf-field">
          <span id="pf-locale" className="block text-[0.88rem] font-extrabold">
            {v("locale")}
          </span>
          <LanguageDialog
            open={pickerOpen}
            onOpenChange={setPickerOpen}
            value={(overrides.locale ?? current) as Locale}
            pendingValue={pendingLocale}
            pending={pending}
            error={pickerError}
            onSelect={lang => {
              if (lang === (overrides.locale ?? current)) {
                setPickerOpen(false);
                return;
              }
              setPickerError(null);
              setPendingLocale(lang);
              save({ locale: lang }, ok => {
                setPendingLocale(null);
                if (ok) setPickerOpen(false);
                else setPickerError(t("messages.error"));
              });
            }}
            trigger={
              <button
                type="button"
                aria-labelledby="pf-locale"
                disabled={pending}
                className="press mt-[7px] flex min-h-[46px] w-full items-center gap-3 rounded-[11px] border border-arena-text-sec/55 bg-arena-bg px-[11px] py-2.5 text-left text-base font-semibold text-arena-text disabled:opacity-60"
              >
                <NationalityFlag
                  nationality={
                    LANGUAGE_FLAGS[(overrides.locale ?? current) as Locale]
                      ?.countryCode ?? "pt"
                  }
                  size={24}
                  className="shrink-0"
                />
                <span className="min-w-0 flex-1 truncate">
                  {loc(overrides.locale ?? current)}
                </span>
                <ChevronDown
                  size={16}
                  className="shrink-0 text-arena-text-muted"
                  aria-hidden="true"
                />
              </button>
            }
          />
        </div>
        <p className="pf-muted">{v("autoSave")}</p>
        <button type="button" className="press pf-soft mt-6" onClick={onBack}>
          <ArrowLeft size={17} />
          {v("backPrefs")}
        </button>
      </div>
    </BottomSheet>
  );
}
