"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// URL fragments never reach the server, including after a permanent redirect.
const sections = new Map([
  ["#produto", "product"],
  ["#secretario", "secretary"],
  ["#impacto", "impact"],
  ["#planos", "plans"],
  ["#evolucao", "evolution"],
  ["#controlo", "control"],
]);

export function LegacySectionLinks() {
  const pathname = usePathname();
  useEffect(() => {
    function restoreSection() {
      if (location.pathname !== pathname) return;
      const id = sections.get(location.hash);
      const section = id && document.getElementById(id);
      if (!section) return;
      history.replaceState(history.state, "", `#${id}`);
      section.scrollIntoView();
    }
    restoreSection();
    window.addEventListener("hashchange", restoreSection);
    return () => window.removeEventListener("hashchange", restoreSection);
  }, [pathname]);
  return null;
}
