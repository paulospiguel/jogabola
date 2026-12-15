"use client";

import { motion } from "framer-motion";
import { ArrowLeft, Info } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export default function DisclaimerPage() {
  const t = useTranslations("disclaimerPage");

  return (
    <main className="min-h-screen bg-arena-bg pt-32 pb-20 text-arena-text">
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
            className="press mb-8 text-arena-text-sec hover:text-arena-primary"
          >
            <Link href="/" className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              {t("backToHome")}
            </Link>
          </Button>

          <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-arena-warning/30 bg-arena-warning/10 text-arena-warning">
            <Info className="h-6 w-6" />
          </div>
          <h1 className="mb-6 text-4xl font-extrabold text-arena-text md:text-5xl lg:text-6xl">
            {t("title")}
          </h1>
          <p className="text-lg text-arena-text-sec">{t("subtitle")}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="prose max-w-none space-y-8 text-arena-text-sec"
        >
          <section className="rounded-3xl border border-arena-border bg-arena-surface p-8">
            <h2 className="mb-4 text-2xl font-bold text-arena-text">
              {t("sections.general.title")}
            </h2>
            <p>{t("sections.general.body")}</p>
          </section>

          <section className="rounded-2xl border border-arena-border bg-arena-surface p-6 sm:p-8">
            <h2 className="mb-4 text-2xl font-bold text-arena-text">
              {t("sections.physicalActivity.title")}
            </h2>
            <p>{t("sections.physicalActivity.body")}</p>
          </section>

          <section className="rounded-2xl border border-arena-border bg-arena-surface p-6 sm:p-8">
            <h2 className="mb-4 text-2xl font-bold text-arena-text">
              {t("sections.externalLinks.title")}
            </h2>
            <p>{t("sections.externalLinks.body")}</p>
          </section>
        </motion.div>
      </div>
    </main>
  );
}
