export const C = {
  bg: "#08120E",
  bgSec: "#0B1712",
  surface: "#111F19",
  surfaceEl: "#1A2C24",
  border: "#2B4238",
  text: "#F3F7F4",
  textSec: "#B9C9C0",
  textMuted: "#8FA499",
  primary: "#C6FF00",
  success: "#22C55E",
  warning: "#F59E0B",
  danger: "#EF4444",
  info: "#38BDF8",
  highlight: "#FACC15",
} as const;

export const AVATAR_COLORS = [
  "#7CFF4F",
  "#38BDF8",
  "#F59E0B",
  "#B97FFF",
  "#FF7FAA",
  "#22C55E",
];

export function avatarColor(id: number | string): string {
  const n =
    typeof id === "string"
      ? id.charCodeAt(0) + id.charCodeAt(id.length - 1)
      : id;
  return AVATAR_COLORS[n % AVATAR_COLORS.length];
}

export function initials(name: string): string {
  return name
    .split(" ")
    .map(n => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
