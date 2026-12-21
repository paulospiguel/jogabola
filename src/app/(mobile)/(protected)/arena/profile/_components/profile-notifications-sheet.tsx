"use client";

import { Bell, Languages } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { updateUserSettings } from "@/actions/settings.actions";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { Loader } from "@/components/ui/loader";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast-custom";
import { type Locale, locales } from "@/i18n/configs";
import { useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

interface ProfileNotificationsSheetProps {
  onClose: () => void;
}

const LANGUAGES = {
  en: { icon: "🇬🇧" },
  pt: { icon: "🇵🇹" },
  es: { icon: "🇪🇸" },
  fr: { icon: "🇫🇷" },
} as const;

export function ProfileNotificationsSheet({
  onClose,
}: ProfileNotificationsSheetProps) {
  const tSettings = useTranslations("settingsPage");
  const tLoc = useTranslations("locales");
  const currentLocale = useLocale();
  const router = useRouter();
  const { toast } = useToast();
  const { data: session, refetch } = useSession();
  const [isPending, startTransition] = useTransition();
  const [pendingKey, setPendingKey] = useState<
    "locale" | "notifications" | null
  >(null);

  const sessionNotificationsEnabled = (
    session?.user as { notificationsEnabled?: boolean } | undefined
  )?.notificationsEnabled;

  const [notifOverride, setNotifOverride] = useState<boolean | null>(null);
  const [localeOverride, setLocaleOverride] = useState<string | null>(null);

  const notificationsEnabled =
    notifOverride ?? sessionNotificationsEnabled ?? true;
  const activeLocale = localeOverride ?? currentLocale;

  const handleToggleNotifications = (checked: boolean) => {
    const previous = notifOverride;
    setNotifOverride(checked);
    setPendingKey("notifications");

    startTransition(async () => {
      const result = await updateUserSettings({
        notificationsEnabled: checked,
      });
      if (result.success) {
        await refetch();
        router.refresh();
        toast.success(tSettings("messages.success"));
      } else {
        setNotifOverride(previous);
        toast.error(tSettings("messages.error"));
      }
    });
  };

  const handleLocaleChange = (nextLocale: string) => {
    const previous = localeOverride;
    setLocaleOverride(nextLocale);
    setPendingKey("locale");

    startTransition(async () => {
      const result = await updateUserSettings({ locale: nextLocale });
      if (result.success) {
        await refetch();
        router.refresh();
        toast.success(tSettings("messages.success"));
      } else {
        setLocaleOverride(previous);
        toast.error(tSettings("messages.error"));
      }
    });
  };

  return (
    <BottomSheet title={tSettings("header.title")} onClose={onClose} noPad>
      <div className="px-5 py-4 flex flex-col gap-4 max-h-[75vh] overflow-y-auto">
        <section className="rounded-[16px] border border-arena-border bg-arena-surface overflow-hidden">
          <div className="flex items-center gap-3 border-b border-arena-border/60 bg-arena-surface-el/30 p-3.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-arena-info/35 bg-arena-info/12 text-arena-info">
              <Bell size={17} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-arena-text">
                {tSettings("sections.notifications.title")}
              </h3>
              <p className="text-xs text-arena-text-muted">
                {tSettings("sections.notifications.description")}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 p-3.5">
            <div className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-arena-text">
                {tSettings("fields.pushNotifications")}
              </span>
              <span className="mt-0.5 block text-xs leading-normal text-arena-text-muted">
                {tSettings("fields.pushNotificationsHelp")}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {isPending && pendingKey === "notifications" && (
                <Loader className="text-arena-primary" />
              )}
              <Switch
                checked={notificationsEnabled}
                onCheckedChange={handleToggleNotifications}
                disabled={isPending}
                aria-busy={isPending && pendingKey === "notifications"}
                aria-label={tSettings("fields.pushNotifications")}
                className={cn(
                  "data-[state=checked]:bg-arena-primary data-[state=checked]:border-arena-primary",
                  "h-6 w-11 shrink-0 rounded-full border-2 border-white/20 bg-white/10",
                )}
              />
            </div>
          </div>
        </section>

        <section className="rounded-[16px] border border-arena-border bg-arena-surface overflow-hidden">
          <div className="flex items-center gap-3 border-b border-arena-border/60 bg-arena-surface-el/30 p-3.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-arena-primary/35 bg-arena-primary/12 text-arena-primary">
              <Languages size={17} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-arena-text">
                {tSettings("sections.language.title")}
              </h3>
              <p className="text-xs text-arena-text-muted">
                {tSettings("sections.language.description")}
              </p>
            </div>
          </div>

          <div className="p-3.5">
            <Select
              value={activeLocale}
              onValueChange={handleLocaleChange}
              disabled={isPending}
            >
              <SelectTrigger
                aria-busy={isPending && pendingKey === "locale"}
                className="h-11 w-full rounded-xl border-arena-border bg-arena-bg/75 px-3.5 text-arena-text hover:border-arena-primary/40 hover:bg-arena-surface-el"
              >
                <SelectValue>
                  <div className="flex items-center gap-2.5">
                    <span className="text-base">
                      {LANGUAGES[activeLocale as keyof typeof LANGUAGES]?.icon}
                    </span>
                    <span className="text-sm font-semibold">
                      {tLoc(activeLocale as Locale)}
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
                      <span className="text-base">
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
      </div>
    </BottomSheet>
  );
}
