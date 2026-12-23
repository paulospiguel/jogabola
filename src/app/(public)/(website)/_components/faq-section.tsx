import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
export function FaqSection() {
  const t = useTranslations("insideGame");
  const faq = useTranslations("homeFaq");
  const items = [
    [t("access"), t("permissions")],
    [t("required"), t("optional")],
    [t("guest"), faq("q5.answer")],
    [faq("q3.question"), faq("q3.answer")],
    [faq("q4.question"), faq("q4.answer")],
  ];
  return (
    <section className="game-faq">
      <h2>{t("faq")}</h2>
      {items.map(([question, answer], i) => (
        <details key={question} open={i === 0}>
          <summary className="press">
            {question}
            <Plus aria-hidden size={19} />
          </summary>
          <p>{answer}</p>
        </details>
      ))}
    </section>
  );
}
