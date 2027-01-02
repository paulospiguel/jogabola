"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { saveTeamPage } from "./actions";
import { complete, type PageData, pageSchema } from "./model";

const outcomes = {
  save: "saved",
  publish: "published",
  withdraw: "withdrawn",
} as const;

/** The page being edited, with saving, publishing and withdrawing. */
export function usePageEditor({
  teamId,
  initial,
  revision,
  published,
}: {
  teamId: number;
  initial: PageData;
  revision: number;
  published: boolean;
}) {
  const t = useTranslations("teamPage");
  const [p, set] = useState(initial);
  const [rev, setRev] = useState(revision);
  const [live, setLive] = useState(published);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, notify] = useState("");
  const [pendingMode, setPendingMode] = useState<string>();
  const update = (changes: Partial<PageData>) => {
    set(prev => ({ ...prev, ...changes }));
    setDirty(true);
    notify("");
  };
  async function persist(mode: "publish" | "save" | "withdraw") {
    if (mode !== "withdraw" && !pageSchema.safeParse(p).success)
      return notify(t(JSON.stringify(p).length >= 780000 ? "size" : "invalid"));
    if (mode === "publish" && !complete(p)) return notify(t("incomplete"));
    setBusy(true);
    setPendingMode(mode);
    try {
      const result = await saveTeamPage({
        teamId,
        mode,
        revision: rev,
        ...(mode === "withdraw" ? {} : { page: p }),
      });
      if (result.error) return notify(t(result.error));
      setRev(result.revision);
      if (mode !== "save") setLive(mode === "publish");
      if (mode !== "withdraw") setDirty(false);
      notify(t(outcomes[mode]));
    } catch {
      notify(t("error"));
    } finally {
      setBusy(false);
    }
  }

  return {
    p,
    update,
    live,
    dirty,
    busy,
    message,
    notify,
    pendingMode,
    persist,
  };
}
export type PageEditor = ReturnType<typeof usePageEditor>;
