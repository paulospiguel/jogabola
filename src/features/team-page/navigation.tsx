"use client";
import {
  CalendarDays,
  Check,
  History,
  House,
  Instagram,
  Menu,
  Share2,
  Users,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { PageData } from "./model";
import {
  initials,
  isMainSection,
  type Section,
  sectionFromHash,
} from "./presentation";
import s from "./site.module.css";

const subscribe = (fn: () => void) => {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
};
export function useSection(sections: Section[], preview: boolean) {
  const hash = useSyncExternalStore(
    subscribe,
    () => location.hash,
    () => "",
  );
  const [local, set] = useState("");
  const current = sectionFromHash(preview ? local : hash, sections);
  const root = useRef<HTMLDivElement>(null);
  const previous = useRef(current);
  const requested = useRef(false);
  useEffect(() => {
    if (previous.current === current) return;
    previous.current = current;
    if (preview && !requested.current) return;
    requested.current = false;
    const target = root.current?.querySelector("h1");
    target?.focus({ preventScroll: true });
    root.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [current, preview]);
  function open(key: Section | "overview") {
    const next = key === "overview" ? "" : `#team-${key}`;
    if (preview) {
      requested.current = current !== key;
      set(next);
    } else location.hash = next;
  }
  return { root, current, open } as const;
}
export function Crest({ p, name }: { p: PageData; name: string }) {
  return p.logo ? (
    <img src={p.logo} alt="" />
  ) : (
    <span aria-hidden className={s.crest}>
      {initials(name)}
    </span>
  );
}
const icons = {
  overview: House,
  agenda: CalendarDays,
  roster: Users,
  history: History,
};
export function Navigation({
  p,
  name,
  preview,
  current,
  open,
}: {
  p: PageData;
  name: string;
  preview: boolean;
  current: Section | "overview";
  open: (key: Section | "overview") => void;
}) {
  const t = useTranslations("teamPage");
  const [message, setMessage] = useState("");
  const items = ["overview", ...p.sections.filter(isMainSection)] as const;
  const active =
    current !== "overview" && isMainSection(current) ? current : "overview";
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const button = trigger.current;
    if (!expanded || !button) return;
    const observer = new ResizeObserver(() => {
      if (!button.getClientRects().length) dialog.current?.close();
    });
    observer.observe(button);
    return () => observer.disconnect();
  }, [expanded]);
  const links = items.map(k => {
    const Icon = icons[k];
    return (
      <button
        type="button"
        className="press"
        key={k}
        aria-current={active === k ? "page" : undefined}
        onClick={() => {
          dialog.current?.close();
          open(k);
        }}
      >
        <Icon aria-hidden size={20} />
        {t(k)}
        {active === k && <Check aria-hidden size={17} />}
      </button>
    );
  });
  const tools = (
    <>
      {p.instagram && (
        <a
          className="press"
          aria-label={t("instagram")}
          href={p.instagram}
          rel="noreferrer"
          target="_blank"
        >
          <Instagram size={19} />
          <span>{t("instagram")}</span>
        </a>
      )}
      {!preview && (
        <button
          type="button"
          className="press"
          aria-label={t("share")}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(location.href);
              setMessage(t("copied"));
            } catch {
              setMessage(location.href);
            }
          }}
        >
          <Share2 size={18} />
          <span>{t("share")}</span>
        </button>
      )}
    </>
  );
  const hasTools = !!p.instagram || !preview;
  return (
    <>
      <header>
        <button
          className={`press ${s.identity}`}
          onClick={() => open("overview")}
        >
          <Crest p={p} name={name} />
          <b>{name}</b>
        </button>
        {items.length > 1 && <nav aria-label={t("sections")}>{links}</nav>}
        {hasTools && <div className={s.tools}>{tools}</div>}
        {(items.length > 1 || hasTools) && (
          <button
            ref={trigger}
            type="button"
            className={`press ${s.hamburger}`}
            aria-haspopup="dialog"
            aria-controls={menuId}
            aria-expanded={expanded}
            aria-label={t("openMenu")}
            onClick={() => {
              dialog.current?.showModal();
              setExpanded(true);
            }}
          >
            <Menu size={23} aria-hidden />
          </button>
        )}
        {message && !expanded && <output>{message}</output>}
      </header>
      <dialog
        ref={dialog}
        id={menuId}
        className={s.drawer}
        aria-label={t("sections")}
        onClose={() => {
          setExpanded(false);
          setMessage("");
        }}
        onPointerDown={e => {
          if (e.clientX < e.currentTarget.getBoundingClientRect().left)
            e.currentTarget.close();
        }}
      >
        <div className={s.drawerHead}>
          <Crest p={p} name={name} />
          <b>{name}</b>
          <button
            type="button"
            aria-label={t("close")}
            className="press"
            onClick={() => dialog.current?.close()}
          >
            <X size={21} />
          </button>
        </div>
        <nav aria-label={t("sections")}>{links}</nav>
        {hasTools && <div className={s.drawerTools}>{tools}</div>}
        {message && <output>{message}</output>}
      </dialog>
    </>
  );
}
