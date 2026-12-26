"use client";

import { useTranslations } from "next-intl";
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "./toast";
import { useToast } from "./use-toast";

export function Toaster() {
  const { toasts } = useToast();
  const t = useTranslations();
  const label = t("arenaNav.notifications");

  return (
    <ToastProvider label={label}>
      {toasts.map(({ id, title, description, action, ...props }) => (
        <Toast key={id} {...props}>
          <div className="grid gap-1">
            {title && <ToastTitle>{title}</ToastTitle>}
            {description && <ToastDescription>{description}</ToastDescription>}
          </div>
          {action}
          <ToastClose aria-label={t("common.close")} />
        </Toast>
      ))}
      <ToastViewport label={`${label} ({hotkey})`} />
    </ToastProvider>
  );
}
