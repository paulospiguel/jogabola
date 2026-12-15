import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";

const FAQ_ITEMS = ["q1", "q2", "q3", "q4", "q5"] as const;

export function FaqSection() {
  const t = useTranslations("homeFaq");

  return (
    <section
      aria-labelledby="home-faq-title"
      className="bg-white px-5 pt-4 pb-10 text-[#102e22] sm:px-8 lg:px-16 lg:pt-10 lg:pb-20"
    >
      <div className="mx-auto max-w-[1200px]">
        <div className="max-w-2xl">
          <p className="text-sm font-bold tracking-[0.12em] text-[#087a48] uppercase">
            {t("eyebrow")}
          </p>
          <h2
            id="home-faq-title"
            className="mt-3 font-sora text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl"
          >
            {t("title")}
          </h2>
          <p className="hidden sm:block mt-4 text-base leading-7 text-[#456155]">
            {t("subtitle")}
          </p>
        </div>
        <div className="mt-5 divide-y divide-[#dce7df] border-y border-[#dce7df]">
          {FAQ_ITEMS.map((item, index) => (
            <details
              key={item}
              open={index === 0}
              className="group py-2 sm:py-4"
            >
              <summary className="press flex min-h-11 cursor-pointer list-none items-center justify-between gap-5 font-sora text-base font-bold text-[#102e22] marker:hidden sm:text-lg">
                {t(`${item}.question`)}
                <ChevronDown
                  aria-hidden="true"
                  className="size-5 shrink-0 text-[#087a48] transition-transform group-open:rotate-180"
                />
              </summary>
              <p className="max-w-3xl pt-3 pr-8 text-base leading-7 text-[#456155]">
                {t(`${item}.answer`)}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
