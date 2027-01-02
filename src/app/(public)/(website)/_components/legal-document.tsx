import { ArrowDown, ArrowUp } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { getLegalIdentity } from "@/lib/legal-identity";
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
export async function LegalDocument({ kind }: LegalProps) {
  const t = await getTranslations("touchline");
  const doc = await getTranslations(
    kind === "disclaimer" ? "disclaimerPage" : (`legal.${kind}` as const),
  );
  const cookies = await getTranslations("legal.privacy.cookieSettings");
  const identity = getLegalIdentity();
  const controller = await getTranslations("legal.controller");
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
          {kind !== "disclaimer" && (
            <a className="press" href="#controller">
              {controller(kind === "privacy" ? "privacyTitle" : "termsTitle")}
              <ArrowDown aria-hidden size={18} />
            </a>
          )}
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
        {kind !== "disclaimer" && (
          <section id="controller">
            <h2>
              {controller(kind === "privacy" ? "privacyTitle" : "termsTitle")}
            </h2>
            <dl className="space-y-3">
              <div>
                <dt className="font-semibold">{controller("name")}</dt>
                <dd>{identity.name ?? controller("pendingName")}</dd>
              </div>
              <div>
                <dt className="font-semibold">{controller("email")}</dt>
                <dd>
                  {identity.email ? (
                    <a
                      className="press break-words underline"
                      href={`mailto:${identity.email}`}
                    >
                      {identity.email}
                    </a>
                  ) : (
                    controller("pendingEmail")
                  )}
                </dd>
              </div>
              {identity.taxNumber && (
                <div>
                  <dt className="font-semibold">{controller("taxNumber")}</dt>
                  <dd>{identity.taxNumber}</dd>
                </div>
              )}
              {identity.address && (
                <div>
                  <dt className="font-semibold">{controller("address")}</dt>
                  <dd className="whitespace-pre-line">{identity.address}</dd>
                </div>
              )}
            </dl>
          </section>
        )}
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
