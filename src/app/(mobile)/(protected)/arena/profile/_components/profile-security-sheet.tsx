"use client";

import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Smartphone,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { registerPasskey } from "@/lib/auth-client";

interface ProfileSecuritySheetProps {
  onBack: () => void;
  passkeysCount: number;
  onClose: () => void;
}

export function ProfileSecuritySheet({
  onBack,
  passkeysCount,
  onClose,
}: ProfileSecuritySheetProps) {
  const v = useTranslations("profileV5");
  const router = useRouter();
  const t = useTranslations("profilePage");
  const tErr = useTranslations("passkeyErrors");
  const [passkeyStatus, setPasskeyStatus] = useState<
    "idle" | "adding" | "added" | "error"
  >("idle");
  const [passkeyErrorMsg, setPasskeyErrorMsg] = useState<string>("");
  const [hasPasskey, setHasPasskey] = useState<boolean>(passkeysCount > 0);

  const handleRegisterPasskey = async () => {
    setPasskeyStatus("adding");
    setPasskeyErrorMsg("");
    const result = await registerPasskey();
    if (!result.ok) {
      setPasskeyErrorMsg(tErr(result.code));
      setPasskeyStatus("error");
      return;
    }
    setPasskeyStatus("added");
    setHasPasskey(true);
    router.refresh();
    setTimeout(() => setPasskeyStatus("idle"), 2500);
  };

  return (
    <BottomSheet title={t("securitySheet.title")} onClose={onClose} noPad>
      <div className="pf-account px-5 py-4 flex flex-col gap-4 max-h-[75vh] overflow-y-auto">
        <Tabs defaultValue="passkeys" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-arena-surface-el border border-arena-border/80 p-1 rounded-arena-control min-h-[54px]">
            <TabsTrigger
              value="passkeys"
              className="press min-h-11 rounded-arena-control font-bold text-arena-body text-arena-text data-[state=active]:bg-arena-bg data-[state=active]:text-arena-primary"
            >
              {v("keys")}
            </TabsTrigger>
            <TabsTrigger
              value="sessions"
              className="press min-h-11 rounded-arena-control font-bold text-arena-body text-arena-text data-[state=active]:bg-arena-bg data-[state=active]:text-arena-primary"
            >
              {v("session")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="passkeys" className="mt-4 flex flex-col gap-4">
            {hasPasskey ? (
              <div className="bg-arena-surface border border-arena-border rounded-arena-card p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-arena-control bg-arena-primary/10 flex items-center justify-center text-arena-primary border border-arena-primary/20">
                    <Smartphone
                      className="w-5 h-5 text-arena-primary"
                      strokeWidth={1.8}
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-arena-body text-arena-text">
                        {t("securitySheet.passkeyRegistered")}
                      </span>
                      <div className="w-3.5 h-3.5 rounded-full bg-arena-primary/20 flex items-center justify-center">
                        <CheckCircle2
                          className="w-2.5 h-2.5 text-arena-primary"
                          strokeWidth={2.5}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 border-2 border-dashed border-arena-border rounded-arena-control flex flex-col items-center justify-center p-4">
                <Smartphone
                  className="w-8 h-8 text-arena-text-muted mb-2"
                  strokeWidth={1.5}
                />
                <span className="text-arena-body font-bold text-arena-text">
                  {t("security.noPasskeys")}
                </span>
                <span className="text-arena-meta text-arena-text-muted mt-1 max-w-[280px]">
                  {t("security.passkeysDesc")}
                </span>
              </div>
            )}

            <Button
              loading={passkeyStatus === "adding"}
              onClick={handleRegisterPasskey}
              disabled={passkeyStatus === "adding"}
              className="press w-full bg-arena-primary text-arena-on-primary hover:bg-arena-primary/90 font-bold h-11 rounded-arena-control text-arena-body transition-all gap-1.5"
            >
              {!(passkeyStatus === "adding") && (
                <Smartphone className="w-4 h-4" />
              )}
              {passkeyStatus === "adding" ? t("actions.saving") : v("addKey")}
            </Button>

            <span aria-live="polite" className="sr-only">
              {passkeyStatus === "added" && t("actions.passkeyAdded")}
            </span>
            {passkeyStatus === "error" && passkeyErrorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-arena-control border border-arena-danger/30 bg-arena-danger/10 px-3.5 py-2.5 text-arena-body text-arena-danger"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{passkeyErrorMsg}</span>
              </div>
            )}
          </TabsContent>

          <TabsContent value="sessions" className="mt-4">
            <div className="bg-arena-surface border border-arena-border rounded-arena-card p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-arena-control bg-arena-primary/10 flex items-center justify-center text-arena-primary border border-arena-primary/20">
                  <Smartphone
                    className="w-5 h-5 text-arena-primary"
                    strokeWidth={1.8}
                  />
                </div>
                <div>
                  <span className="font-extrabold text-arena-body text-arena-text block">
                    {t("securitySheet.thisBrowser")}
                  </span>
                </div>
              </div>
              <span className="text-arena-meta font-bold tracking-wider px-2 py-0.5 rounded-arena-badge bg-arena-primary/15 text-arena-primary border border-arena-primary/20">
                {t("securitySheet.currentSession")}
              </span>
            </div>
          </TabsContent>
        </Tabs>
        <p className="pf-muted">{v("twoFactor")}</p>
        <button type="button" onClick={onBack} className="press pf-soft">
          <ArrowLeft size={17} />
          {v("backPrefs")}
        </button>
      </div>
    </BottomSheet>
  );
}
