"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";
import CookieConsent from "@/components/cookie-consent";
import { Toaster } from "@/components/ui/toaster";
import type { ArenaThemeMode } from "@/lib/arena-theme";
import QueryClientProvider from "@/providers/query-client.provider";
import AnalyticsProvider from "./analytics";
import { ArenaThemeProvider } from "./arena-theme";

type ProviderProps = {
  children: ReactNode;
  themeMode: ArenaThemeMode;
  nonce?: string;
};

export function Providers({ children, themeMode, nonce }: ProviderProps) {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider>
        <ArenaThemeProvider mode={themeMode} nonce={nonce}>
          <AnalyticsProvider themeMode={themeMode}>
            {children}
            <CookieConsent />
          </AnalyticsProvider>
          <Toaster />
        </ArenaThemeProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}
