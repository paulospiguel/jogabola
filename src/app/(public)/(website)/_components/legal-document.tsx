import { ArrowDown, ArrowUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { CookieButton } from "./cookie-button";
import { SiteShot } from "./site-shot";

interface LegalSection {
  title: string;
  body: string;
  items?: string[];
}
interface LegalProps {
  kind: "privacy" | "terms" | "disclaimer";
}
export function LegalDocument({ kind }: LegalProps) {
  const t = useTranslations("touchline");
  const doc = useTranslations(
    kind === "disclaimer" ? "disclaimerPage" : (`legal.${kind}` as const),
  );
  const cookies = useTranslations("legal.privacy.cookieSettings");
  const title = doc("title");
  const cut = kind === "disclaimer" ? -1 : title.lastIndexOf(" ");
  const sections = Object.values<LegalSection>(doc.raw("sections")).map(
    (s, i) => ({
      ...s,
      id: `section-${i + 1}`,
      number: String(i + 1).padStart(2, "0"),
      title: s.title.replace(/^\d+\.\s*/, ""),
    }),
  );
  return (
    <main className="site-pages site-legal" id="top">
      <header>
        <p className="site-label">{t("legal")}</p>
        <h1>
          {cut < 0 ? (
            title
          ) : (
            <>
              {title.slice(0, cut)} <em>{title.slice(cut + 1)}</em>
            </>
          )}
        </h1>
        <p>{kind === "terms" ? doc("lastUpdated") : doc("subtitle")}</p>
      </header>
      <SiteShot kind={kind} />
      <aside>
        {kind === "privacy" && (
          <section className="site-cookies">
            <h2>{cookies("title")}</h2>
            <p>{cookies("description")}</p>
            <CookieButton />
          </section>
        )}
        <nav aria-label={t("contents")}>
          <h2 className="site-label">{t("contents")}</h2>
          {sections.map(s => (
            <a className="press" key={s.id} href={`#${s.id}`}>
              <span>{s.number}</span>
              {s.title}
              <ArrowDown aria-hidden size={18} />
            </a>
          ))}
        </nav>
      </aside>
      <article>
        {sections.map(s => (
          <section key={s.id} tabIndex={-1} id={s.id}>
            <span className="site-label">{s.number}</span>
            <h2>{s.title}</h2>
            <p>{s.body}</p>
            {s.items && (
              <ul>
                {s.items.map(text => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
        <a className="site-link press" href="#top">
          {t("top")}
          <ArrowUp size={18} aria-hidden />
        </a>
      </article>
    </main>
  );
}
