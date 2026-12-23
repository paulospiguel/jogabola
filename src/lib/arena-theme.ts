export const ARENA_THEME_KEY = "jogabola.arena.appearance";
export const APPEARANCES = ["system", "light", "dark"] as const;
export type Appearance = (typeof APPEARANCES)[number];
export type ArenaThemeMode = "off" | "prepare" | "pilot" | "standard";

export function arenaThemeMode(value?: string): ArenaThemeMode {
  if (value === undefined || value === "standard") return "standard";
  return value === "prepare" || value === "pilot" ? value : "off";
}

export function appearancePolicy(path: string, mode: ArenaThemeMode) {
  const app =
    /^\/(?:arena|event|onboarding|transfer|club-transfer)(?:\/|$)/.test(path);
  const customizable = app && (mode === "pilot" || mode === "standard");
  return {
    customizable,
    enabled: mode === "pilot" && isPilotRoute(path),
    forcedTheme: !app ? "light" : customizable ? undefined : "dark",
    defaultTheme: mode === "pilot" ? "system" : "light",
  } as const;
}

export function isPilotRoute(path: string) {
  return /^\/(?:arena(?:\/(?:profile|(?:events|payments)(?:\/[^/]+)?))?|event\/[^/]+|onboarding)\/?$/.test(
    path,
  );
}

// Static values only. Runs before the app can paint, even if storage is blocked.
export function themeBootstrap(mode: ArenaThemeMode, enabled: boolean) {
  if (!enabled) return "";
  const locked = mode === "off" || mode === "prepare";
  const prepare =
    mode === "prepare"
      ? `try{if(localStorage.getItem('${ARENA_THEME_KEY}')===null)localStorage.setItem('${ARENA_THEME_KEY}','dark')}catch{}`
      : "";
  return `(()=>{
    ${prepare}
    let choice = ${locked ? "'dark'" : "undefined"};
    try{choice??=localStorage.getItem('${ARENA_THEME_KEY}')}catch{}
    choice ??= '${mode === "standard" ? "light" : "system"}';
    const theme=choice==='dark'||choice==='light'?choice:
      matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
    const root=document.documentElement;
    root.dataset.arenaTheme=theme;
    root.classList.toggle('dark',theme==='dark');
    root.classList.toggle('light',theme==='light');
    root.style.colorScheme=theme;
  })()`;
}
