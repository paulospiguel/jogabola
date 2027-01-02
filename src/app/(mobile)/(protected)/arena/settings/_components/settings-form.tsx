"use client";

import { Bell, Check, Languages } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { updateUserSettings } from "@/actions/settings.actions";
import { Loader } from "@/components/ui/loader";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { type Locale, locales } from "@/i18n/configs";
import { cn } from "@/lib/utils";

const LANGUAGES = {
  en: {
    icon: "🇬🇧",
    name: "locales.en",
    code: "EN",
  },
  pt: {
    icon: "🇵🇹",
    name: "locales.pt",
    code: "PT",
  },
  es: {
    icon: "🇪🇸",
    name: "locales.es",
    code: "ES",
  },
  fr: {
    icon: "🇫🇷",
    name: "locales.fr",
    code: "FR",
  },
} as const;

interface SettingsFormProps {
  initialSettings: {
    locale: string;
    notificationsEnabled: boolean;
  };
}

export function SettingsForm({ initialSettings }: SettingsFormProps) {
  const t = useTranslations("settingsPage");
  const tLoc = useTranslations("locales");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [settings, setSettings] = useState(initialSettings);
  const [pendingKey, setPendingKey] = useState<keyof typeof settings | null>(
    null,
  );
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleUpdate = async (newSettings: Partial<typeof settings>) => {
    const previous = settings;
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    setPendingKey(
      newSettings.locale === undefined ? "notificationsEnabled" : "locale",
    );

    startTransition(async () => {
      const result = await updateUserSettings(newSettings);
      if (result.success) {
        router.refresh();
        setMessage({ type: "success", text: t("messages.success") });
        setTimeout(() => setMessage(null), 3000);
      } else {
        setMessage({ type: "error", text: t("messages.error") });
        setSettings(previous); // Rollback
      }
    });
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Language Section */}
      <section className="jb-tier-card jb-tier-primary overflow-hidden">
        <div className="flex items-center gap-3 border-b border-arena-border/70 bg-arena-surface-el/30 p-4">
          <div className="flex size-10 items-center justify-center rounded-arena-control border border-arena-primary/35 bg-arena-primary/12 text-arena-primary">
            <Languages size={18} />
          </div>
          <div>
            <h2 className="jb-font-esports text-arena-section font-extrabold italic text-arena-text">
              {t("sections.language.title")}
            </h2>
            <p className="text-arena-meta text-arena-text-muted">
              {t("sections.language.description")}
            </p>
          </div>
        </div>

        <div className="p-4">
          <Select
            value={settings.locale}
            onValueChange={val => handleUpdate({ locale: val })}
            disabled={isPending}
          >
            <SelectTrigger
              aria-busy={isPending && pendingKey === "locale"}
              className="h-12 w-full rounded-arena-control border-arena-border bg-arena-bg/75 px-4 text-arena-text hover:border-arena-primary/40 hover:bg-arena-surface-el"
            >
              <SelectValue>
                <div className="flex items-center gap-3">
                  <span className="text-arena-section">
                    {LANGUAGES[settings.locale as keyof typeof LANGUAGES]?.icon}
                  </span>
                  <span className="font-semibold">
                    {tLoc(settings.locale as Locale)}
                  </span>
                  {isPending && pendingKey === "locale" && (
                    <Loader className="text-arena-primary" />
                  )}
                </div>
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="border-arena-border bg-arena-surface">
              {locales.map(loc => (
                <SelectItem
                  key={loc}
                  value={loc}
                  className="cursor-pointer text-arena-text-sec focus:bg-arena-surface-el focus:text-arena-text"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-arena-section">
                      {LANGUAGES[loc as keyof typeof LANGUAGES].icon}
                    </span>
                    <span>{tLoc(loc as Locale)}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </section>

      {/* Notifications Section */}
      <section className="jb-tier-card jb-tier-info overflow-hidden">
        <div className="flex items-center gap-3 border-b border-arena-border/70 bg-arena-surface-el/30 p-4">
          <div className="flex size-10 items-center justify-center rounded-arena-control border border-arena-info/35 bg-arena-info/12 text-arena-info">
            <Bell size={18} />
          </div>
          <div>
            <h2 className="jb-font-esports text-arena-section font-extrabold italic text-arena-text">
              {t("sections.notifications.title")}
            </h2>
            <p className="text-arena-meta text-arena-text-muted">
              {t("sections.notifications.description")}
            </p>
          </div>
        </div>

        <div className="p-4">
          <div className="group flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <span className="text-arena-body font-semibold text-arena-text transition-colors group-hover:text-arena-primary">
                {t("fields.pushNotifications")}
              </span>
              <p className="text-arena-meta text-arena-text-muted">
                {t("fields.pushNotificationsHelp")}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {isPending && pendingKey === "notificationsEnabled" && (
                <Loader className="text-arena-primary" />
              )}
              <Switch
                checked={settings.notificationsEnabled}
                onCheckedChange={checked =>
                  handleUpdate({ notificationsEnabled: checked })
                }
                disabled={isPending}
                aria-busy={isPending && pendingKey === "notificationsEnabled"}
                aria-label={t("fields.pushNotifications")}
                className="data-[state=checked]:bg-arena-primary data-[state=unchecked]:bg-arena-border border-transparent"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Status Message */}
      {message && (
        <div
          className={cn(
            "fixed bottom-24 left-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300 rounded-arena-card border p-4 shadow-2xl md:left-auto md:w-80",
            message.type === "success"
              ? "border-arena-success/50 bg-arena-surface text-arena-success"
              : "border-arena-danger/50 bg-arena-surface text-arena-danger",
          )}
        >
          <div className="flex items-center gap-3">
            <Check size={18} />
            <p className="text-arena-body font-medium">{message.text}</p>
          </div>
        </div>
      )}
    </div>
  );
}
