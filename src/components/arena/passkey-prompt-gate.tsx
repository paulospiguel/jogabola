"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Fingerprint,
  Lock,
  Zap,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader } from "@/components/ui/loader";
import { registerPasskey } from "@/lib/auth-client";

interface PasskeyPromptGateProps {
  hasPasskey: boolean;
  userId: string;
  translations: {
    title: string;
    description: string;
    feature1Title: string;
    feature1Sub: string;
    feature2Title: string;
    feature2Sub: string;
    yes: string;
    no: string;
    skip: string;
    success: string;
    error: string;
  };
}

const MAX_PROMPT_ATTEMPTS = 3;

function refusedKey(userId: string) {
  return `jogabola-passkey-prompt-refused-${userId}`;
}
function skippedKey(userId: string) {
  return `jogabola-passkey-prompt-skipped-${userId}`;
}
function countKey(userId: string) {
  return `jogabola-passkey-prompt-count-${userId}`;
}

export function PasskeyPromptGate({
  hasPasskey,
  userId,
  translations,
}: PasskeyPromptGateProps) {
  const tErr = useTranslations("passkeyErrors");
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "adding" | "success" | "error">(
    "idle",
  );
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || hasPasskey) return;

    const refused = localStorage.getItem(refusedKey(userId));
    const skipped = sessionStorage.getItem(skippedKey(userId));
    const attempts = Number(localStorage.getItem(countKey(userId)) || "0");

    if (refused || skipped) return;

    if (attempts >= MAX_PROMPT_ATTEMPTS) {
      // Já perguntámos as vezes suficientes — parar de incomodar e
      // deixar o registo disponível em Perfil > Segurança a partir daqui.
      localStorage.setItem(refusedKey(userId), "true");
      return;
    }

    // Pequeno delay para uma experiência de transição suave ao carregar a página
    const timer = setTimeout(() => {
      localStorage.setItem(countKey(userId), String(attempts + 1));
      setIsOpen(true);
    }, 800);
    return () => clearTimeout(timer);
  }, [mounted, hasPasskey, userId]);

  if (!mounted || !isOpen) return null;

  async function handleRegister() {
    setStatus("adding");
    setErrorMsg("");
    const result = await registerPasskey();
    if (!result.ok) {
      setErrorMsg(tErr(result.code));
      setStatus("error");
      return;
    }
    setStatus("success");
    setTimeout(() => {
      setIsOpen(false);
    }, 1500);
  }

  function handleSkip() {
    sessionStorage.setItem(skippedKey(userId), "true");
    setIsOpen(false);
  }

  function handleRefuseForever() {
    localStorage.setItem(refusedKey(userId), "true");
    setIsOpen(false);
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={open => {
        if (!open) handleSkip();
      }}
    >
      <DialogContent className="border-arena-border bg-arena-bg/98 max-w-[360px] p-6 sm:rounded-arena-card shadow-[0_0_50px_rgba(0,0,0,0.8),0_0_20px_color-mix(in_srgb,var(--color-arena-primary)_8%,transparent)] arena-light:shadow-none outline-none overflow-hidden [&>button]:absolute [&>button]:right-3 [&>button]:top-3 [&>button]:flex [&>button]:min-h-11 [&>button]:min-w-11 [&>button]:items-center [&>button]:justify-center [&>button]:bg-arena-surface/80 [&>button]:border [&>button]:border-arena-border [&>button]:rounded-arena-control [&>button]:p-1.5 [&>button]:text-arena-text-sec [&>button]:hover:text-arena-text [&>button]:hover:bg-arena-surface-el [&>button]:transition-all [&>button]:opacity-100">
        <DialogHeader className="flex flex-col items-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-arena-card border border-arena-primary/20 bg-arena-primary/5 text-arena-primary mb-5 relative shadow-[inset_0_0_12px_color-mix(in_srgb,var(--color-arena-primary)_15%,transparent)]">
            <Fingerprint
              className="h-10 w-10 text-arena-primary"
              strokeWidth={1.5}
            />
          </div>
          <DialogTitle className="text-arena-heading font-extrabold text-arena-text text-center font-display tracking-tight mt-1">
            {translations.title}
          </DialogTitle>
          <DialogDescription className="text-arena-text-sec text-arena-body mt-3 max-w-[280px] text-center leading-relaxed">
            {translations.description}
          </DialogDescription>
        </DialogHeader>

        {/* Painéis de Benefícios */}
        <div className="flex flex-col gap-3 mt-6 mb-6 w-full text-left">
          {/* Benefício 1 */}
          <div className="flex items-center gap-3.5 p-3.5 rounded-arena-card border border-arena-border/50 bg-arena-surface/30">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-arena-control bg-arena-primary/5 border border-arena-primary/10 text-arena-primary">
              <Zap className="h-5 w-5 text-arena-primary" strokeWidth={2} />
            </div>
            <div className="flex flex-col">
              <span className="text-arena-text font-bold text-arena-body leading-tight">
                {translations.feature1Title}
              </span>
              <span className="text-arena-text-muted text-arena-meta mt-0.5 leading-normal">
                {translations.feature1Sub}
              </span>
            </div>
          </div>

          {/* Benefício 2 */}
          <div className="flex items-center gap-3.5 p-3.5 rounded-arena-card border border-arena-border/50 bg-arena-surface/30">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-arena-control bg-arena-primary/5 border border-arena-primary/10 text-arena-primary">
              <Lock className="h-5 w-5 text-arena-primary" strokeWidth={2} />
            </div>
            <div className="flex flex-col">
              <span className="text-arena-text font-bold text-arena-body leading-tight">
                {translations.feature2Title}
              </span>
              <span className="text-arena-text-muted text-arena-meta mt-0.5 leading-normal">
                {translations.feature2Sub}
              </span>
            </div>
          </div>
        </div>

        {status === "success" && (
          <div className="flex items-center gap-2 justify-center rounded-arena-control border border-green-500/20 bg-green-500/10 px-3.5 py-2.5 text-arena-body text-green-300 my-2">
            <CheckCircle2 size={16} />
            {translations.success}
          </div>
        )}

        {status === "error" && (
          <div className="flex items-center gap-2 justify-center rounded-arena-control border border-red-500/20 bg-red-500/10 px-3.5 py-2.5 text-arena-body text-red-300 my-2 text-center">
            <AlertTriangle size={16} className="shrink-0" />
            <span>{errorMsg || translations.error}</span>
          </div>
        )}

        <DialogFooter className="flex flex-col gap-0 sm:flex-col sm:space-x-0 w-full">
          <Button
            aria-busy={status === "adding"}
            className="w-full h-12 bg-arena-primary hover:bg-arena-primary/95 text-arena-on-primary font-bold rounded-arena-card flex items-center justify-center gap-2 transition-all shadow-[0_0_24px_color-mix(in_srgb,var(--color-arena-primary)_25%,transparent)] arena-light:shadow-none hover:shadow-[0_0_32px_color-mix(in_srgb,var(--color-arena-primary)_40%,transparent)] arena-light:hover:shadow-none btn-press press"
            disabled={status === "adding" || status === "success"}
            onClick={handleRegister}
          >
            {status === "adding" ? (
              <>
                <Loader className="size-5 text-arena-bg" />
                <span>{translations.yes}...</span>
              </>
            ) : (
              <>
                <Fingerprint className="size-5 text-arena-bg" strokeWidth={2} />
                <span>{translations.yes}</span>
              </>
            )}
          </Button>

          <button
            type="button"
            className="mt-3 flex min-h-11 w-full cursor-pointer items-center justify-center border-none bg-transparent py-1 text-center text-arena-body font-semibold text-arena-text-sec transition-colors hover:text-arena-text focus-visible:outline-2 focus-visible:outline-arena-primary press btn-press"
            disabled={status === "adding" || status === "success"}
            onClick={handleSkip}
          >
            {translations.skip}
          </button>

          <button
            type="button"
            className="mt-1 flex min-h-11 w-full cursor-pointer items-center justify-center border-none bg-transparent py-1 text-center text-arena-meta font-medium text-arena-text-muted transition-colors hover:text-arena-text-sec focus-visible:outline-2 focus-visible:outline-arena-primary press btn-press"
            disabled={status === "adding" || status === "success"}
            onClick={handleRefuseForever}
          >
            {translations.no}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
