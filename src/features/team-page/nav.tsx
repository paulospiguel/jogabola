"use client";
import { Check, Share2 } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useState,
} from "react";
import { type PageData, type View, viewPath } from "./model";
import { initials } from "./presentation";

interface SiteNav {
  preview: boolean;
  slug: string;
  view: View;
  root: RefObject<HTMLDivElement | null>;
  go: (view: View) => void;
}
const Ctx = createContext<SiteNav | null>(null);
export const SiteNavProvider = Ctx.Provider;
export function useSiteNav() {
  const value = useContext(Ctx);
  if (!value) throw new Error("SiteNavProvider is missing");
  return value;
}

type Common = {
  className?: string;
  children: ReactNode;
  "aria-current"?: "page";
};
/** Link to one of the team's pages: a real link on the public site, a button in the editor preview. */
export function PageLink({ to, ...rest }: Common & { to: View }) {
  const { preview, slug, go } = useSiteNav();
  if (!preview) return <a href={viewPath(slug, to)} {...rest} />;
  return <button type="button" {...rest} onClick={() => go(to)} />;
}
/** Link to a block of the landing page. */
export function BlockLink({ to, ...rest }: Common & { to: string }) {
  const { preview, view, root, go } = useSiteNav();
  const jump = () => {
    const target = root.current?.querySelector<HTMLElement>(`#block-${to}`);
    const scroller = root.current?.closest<HTMLElement>("[data-scroller]");
    if (!target) return;
    if (!scroller) return target.scrollIntoView({ behavior: "smooth" });
    scroller.scrollTo({
      top:
        target.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top +
        scroller.scrollTop -
        8,
      behavior: "smooth",
    });
  };
  if (!preview && view === "home") return <a href={`#block-${to}`} {...rest} />;
  return (
    <button
      type="button"
      {...rest}
      onClick={() => {
        if (view !== "home") {
          go("home");
          setTimeout(jump, 60);
        } else jump();
      }}
    />
  );
}
export function ShareButton({ className }: { className?: string }) {
  const t = useTranslations("teamPage");
  const { preview } = useSiteNav();
  const [done, setDone] = useState(false);
  const [fallback, setFallback] = useState("");
  if (preview) return null;
  return (
    <button
      type="button"
      className={`press ${className ?? ""}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(location.href);
          setDone(true);
          setTimeout(() => setDone(false), 2400);
        } catch {
          setFallback(location.href);
        }
      }}
    >
      {done ? (
        <Check size={17} aria-hidden />
      ) : (
        <Share2 size={17} aria-hidden />
      )}
      <span aria-live="polite">
        {fallback || (done ? t("copied") : t("share"))}
      </span>
    </button>
  );
}
export function Crest({
  p,
  name,
  className,
}: {
  p: PageData;
  name: string;
  className?: string;
}) {
  return p.logo ? (
    <img src={p.logo} alt="" className={className} />
  ) : (
    <span aria-hidden className={className} data-initials>
      {initials(name)}
    </span>
  );
}
