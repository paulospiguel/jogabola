"use client";

import { motion } from "framer-motion";
import { ArrowLeft, Cookie, Shield } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

type PrivacySection = {
  title: string;
  body: string;
};

export default function PrivacyPage() {
  const t = useTranslations("legal.privacy");
  const sections = t.raw("sections") as PrivacySection[];

  return (
    <main className="min-h-screen bg-arena-bg pt-40 pb-20 text-arena-text md:pt-48">
      <div className="container mx-auto max-w-4xl px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12"
        >
          <Button
            variant="ghost"
            asChild
            className="press mb-8 rounded-xl font-medium text-arena-text-sec transition-all hover:bg-arena-surface-el hover:text-arena-primary"
          >
            <Link href="/" className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4 stroke-[1.7]" />
              {t("backHome")}
            </Link>
          </Button>

          <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-arena-primary/40 bg-arena-primary/10 text-arena-primary">
            <Shield className="h-6 w-6 stroke-[1.7]" />
          </div>
          <h1 className="mb-6 font-sora text-4xl font-extrabold tracking-tight text-arena-text md:text-5xl lg:text-6xl">
            {t("title")}
          </h1>
          <p className="text-lg text-arena-text-sec">{t("subtitle")}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="prose max-w-none space-y-6 text-arena-text-sec"
        >
          {sections.map((section, index) => (
            <section
              key={section.title}
              className="rounded-2xl border border-arena-border bg-arena-surface p-8 transition-all duration-200 hover:border-arena-primary/40 hover:bg-arena-surface-el"
            >
              <h2 className="mb-4 flex items-center gap-3 font-sora text-xl font-bold text-arena-text md:text-2xl">
                <span className="font-mono text-lg text-arena-primary">
                  0{index + 1}.
                </span>
                {section.title}
              </h2>
              <p className="font-normal leading-relaxed text-arena-text-sec">
                {section.body}
              </p>
            </section>
          ))}

          {/* Cookie settings — RGPD: withdraw/change consent anytime */}
          <section className="not-prose rounded-2xl border border-arena-border bg-arena-surface p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-arena-primary/30 bg-arena-primary/10 text-arena-primary">
                  <Cookie className="h-5 w-5 stroke-[1.8]" />
                </span>
                <div>
                  <h2 className="font-sora text-lg font-bold text-arena-text">
                    {t("cookieSettings.title")}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-arena-text-sec">
                    {t("cookieSettings.description")}
                  </p>
                </div>
              </div>
              <Button
                onClick={() =>
                  window.dispatchEvent(new Event("jb:open-cookie-settings"))
                }
                className="press shrink-0 rounded-xl bg-arena-primary px-5 font-bold text-arena-on-primary hover:bg-arena-primary/90"
              >
                {t("cookieSettings.button")}
              </Button>
            </div>
          </section>
        </motion.div>
      </div>
    </main>
  );
}
