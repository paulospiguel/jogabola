import { ArrowLeft, MessageCircle } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";

export default async function AthleteChatComingSoonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [t, tCommon] = await Promise.all([
    getTranslations("arenaAthleteProfile"),
    getTranslations("common"),
  ]);

  return (
    <div className="jb-page">
      <div className="jb-page-inner flex min-h-[60vh] items-center justify-center">
        <section className="w-full max-w-md rounded-arena-card border border-arena-border bg-arena-surface p-8 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-arena-card border border-arena-primary/25 bg-arena-primary/10 text-arena-primary">
            <MessageCircle size={26} />
          </div>
          <p className="text-arena-meta font-bold uppercase tracking-widest text-arena-text-muted">
            {t("chat.badge")}
          </p>
          <h1 className="mt-2 font-display text-arena-heading font-bold text-arena-text">
            {t("chat.title")}
          </h1>
          <p className="mt-3 text-arena-body leading-relaxed text-arena-text-sec">
            {t("chat.description")}
          </p>
          <Button
            asChild
            variant="outline"
            className="mt-6 rounded-arena-card border-arena-border bg-arena-bg text-arena-text-sec hover:text-arena-primary"
          >
            <Link href={`/arena/squads/player/${id}`}>
              <ArrowLeft size={16} />
              {tCommon("back")}
            </Link>
          </Button>
        </section>
      </div>
    </div>
  );
}
