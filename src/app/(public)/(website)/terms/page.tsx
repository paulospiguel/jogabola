"use client";

import { motion } from "framer-motion";
import { ArrowLeft, FileText } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

type TermsSection = {
  title: string;
  body: string;
  items?: string[];
};

export default function TermsPage() {
  const t = useTranslations("legal.terms");
  const sections = t.raw("sections") as TermsSection[];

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
              {t("backHome")}
            </Link>
          </Button>

          <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-arena-info/30 bg-arena-info/10 text-arena-info">
            <FileText className="h-6 w-6" />
          </div>
          <h1 className="mb-6 text-4xl font-extrabold text-arena-text md:text-5xl lg:text-6xl">
            {t("title")}
          </h1>
          <p className="text-lg text-arena-text-sec">{t("lastUpdated")}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="prose max-w-none space-y-8 text-arena-text-sec"
        >
          {sections.map((section, index) => (
            <section
              key={section.title}
              className={
                index === 0
                  ? "rounded-3xl border border-arena-border bg-arena-surface p-8"
                  : "p-4"
              }
            >
              <h2 className="mb-4 text-2xl font-bold text-arena-text">
                {section.title}
              </h2>
              <p>{section.body}</p>
              {section.items && (
                <ul className="list-disc pl-6 space-y-2 mt-4">
                  {section.items.map(item => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </motion.div>
      </div>
    </main>
  );
}
