/** Imperative pieces of the football motion system. Purely decorative. */

const EASE_FIELD = "cubic-bezier(.16,1,.3,1)";
export const PASS_MS = 260;
const EXIT_MS = 200;
const FLIGHT_MS = 440;

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export interface Point {
  x: number;
  y: number;
}

/** Points of a lobbed pass. The apex stays above both ends. */
export function lob(from: Point, to: Point, steps = 12): Point[] {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const height = Math.min(120, 24 + distance * 0.22);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    return {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t - 4 * height * t * (1 - t),
    };
  });
}

const SVG = "http://www.w3.org/2000/svg";

/** Paths of the ball, drawn in a 24 by 24 box. */
export const BALL_PATCH = "m12 7.4 4.4 3.2-1.7 5.2H9.3l-1.7-5.2z";
export const BALL_SEAMS =
  "M12 7.4V2M16.4 10.6 22 8.8M14.7 15.8l3.3 4.7M9.3 15.8 6 20.5M7.6 10.6 2 8.8";

export function createBall(size: number) {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  const circle = document.createElementNS(SVG, "circle");
  for (const [name, value] of Object.entries({
    cx: "12",
    cy: "12",
    r: "11",
    fill: "#fff",
    stroke: "#08120e",
    "stroke-width": "1.5",
  }))
    circle.setAttribute(name, value);
  const patch = document.createElementNS(SVG, "path");
  patch.setAttribute("d", BALL_PATCH);
  patch.setAttribute("fill", "#08120e");
  const seams = document.createElementNS(SVG, "path");
  seams.setAttribute("d", BALL_SEAMS);
  seams.setAttribute("stroke", "#08120e");
  seams.setAttribute("stroke-width", "1.5");
  svg.append(circle, patch, seams);
  return svg;
}

function center(rect: DOMRect): Point {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function onScreen(element: Element) {
  const rect = element.getBoundingClientRect();
  return (
    rect.width > 0 &&
    rect.top >= 0 &&
    rect.bottom <= window.innerHeight &&
    rect.left >= 0 &&
    rect.right <= window.innerWidth
  );
}

/** Kicks a ball from where the user tapped to the first visible target. */
export function kickBall(
  from: DOMRect,
  targets: (Element | null | undefined)[],
) {
  if (prefersReducedMotion()) return;
  const target = targets.find(item => item && onScreen(item));
  if (!target) return;
  const size = 24;
  const ball = createBall(size);
  ball.style.cssText =
    "position:fixed;left:0;top:0;z-index:10001;pointer-events:none";
  document.body.append(ball);
  const points = lob(center(from), center(target.getBoundingClientRect()));
  ball
    .animate(
      points.map((point, i) => ({
        transform: `translate(${point.x - size / 2}px, ${point.y - size / 2}px) rotate(${i * 45}deg)`,
      })),
      { duration: FLIGHT_MS, easing: "cubic-bezier(.35,.1,.45,1)" },
    )
    .finished.catch(() => {})
    .finally(() => ball.remove());
}

/** Marks the exact point tapped on a primary action. */
export function markTouch(x: number, y: number, color: string) {
  const ring = document.createElement("span");
  ring.setAttribute("aria-hidden", "true");
  ring.style.cssText = `position:fixed;left:${x - 22}px;top:${y - 22}px;width:44px;height:44px;border-radius:50%;border:2px solid ${color};z-index:10001;pointer-events:none`;
  document.body.append(ring);
  ring
    .animate(
      [
        { transform: "scale(.2)", opacity: 0.7 },
        { transform: "scale(1)", opacity: 0 },
      ],
      { duration: 280, easing: EASE_FIELD },
    )
    .finished.catch(() => {})
    .finally(() => ring.remove());
}

/**
 * Parents unmount sheets at once, so the state is final immediately. An inert
 * copy leaves the pitch in its place.
 */
export function playSheetExit(dialog: HTMLElement) {
  if (prefersReducedMotion()) return;
  const copy = dialog.cloneNode(true) as HTMLElement;
  const scrolled = Array.from(dialog.querySelectorAll<HTMLElement>("*"));
  const copies = Array.from(copy.querySelectorAll<HTMLElement>("*"));
  const offsets = scrolled.map(node => node.scrollTop);
  // React removes the dialog right after this cleanup. Strict Mode does not.
  queueMicrotask(() => {
    if (dialog.isConnected) return;
    for (const node of [copy, ...copies]) {
      for (const name of [
        "id",
        "name",
        "role",
        "aria-modal",
        "aria-live",
        "autofocus",
      ])
        node.removeAttribute(name);
      node.style.animation = "none";
    }
    for (const media of copy.querySelectorAll("iframe,video,audio"))
      media.remove();
    copy.setAttribute("aria-hidden", "true");
    copy.inert = true;
    copy.dataset.sheetExit = "";
    copy.style.pointerEvents = "none";
    document.body.append(copy);
    copies.forEach((node, i) => {
      if (offsets[i]) node.scrollTop = offsets[i];
    });
    const options = {
      duration: EXIT_MS,
      easing: "ease-in",
      fill: "forwards",
    } as const;
    const panel = copy.firstElementChild;
    const from = panel instanceof HTMLElement ? panel.style.transform : "";
    panel?.animate(
      [{ transform: from || "none" }, { transform: "translateY(100%)" }],
      options,
    );
    copy
      .animate([{ opacity: 1 }, { opacity: 0 }], options)
      .finished.catch(() => {})
      .finally(() => copy.remove());
  });
}

const GROUPS =
  'fieldset,nav,[role="tablist"],[role="group"],[role="radiogroup"],[data-sidebar="content"],[data-pass-group]';

function sharedGroup(from: Element, to: Element) {
  let node = to.parentElement;
  for (let depth = 0; node; depth++, node = node.parentElement) {
    if (node.contains(from))
      return depth < 4 || node.closest(GROUPS) ? node : null;
  }
  return null;
}

function markOf(option: Element) {
  return (
    option.querySelector<HTMLElement>("[data-pass-mark]") ??
    (option as HTMLElement)
  );
}

/** Sends the selection from one option to another inside the same group. */
export function passSelection(from: Element, to: Element, attribute: string) {
  const group = sharedGroup(from, to);
  if (!group) return;
  const start = markOf(from);
  const end = markOf(to);
  const a = start.getBoundingClientRect();
  const b = end.getBoundingClientRect();
  if (!a.width || !b.width) return;

  const underline =
    end.classList.contains("jb-tab-underline") ||
    Boolean(end.closest('[data-variant="line"]'));
  // Skip the colour transition to read the final look of the option.
  const transition = end.style.transition;
  end.style.transition = "none";
  const look = getComputedStyle(end, underline ? "::after" : undefined);
  const color = look.backgroundColor;
  const height = underline ? 2 : 0;
  const bottom = underline ? Number.parseFloat(look.bottom) || 0 : 0;
  const ghost = document.createElement("span");
  ghost.setAttribute("aria-hidden", "true");
  ghost.dataset.passGhost = "";
  ghost.style.cssText = `position:absolute;left:0;top:0;z-index:-1;pointer-events:none;box-sizing:border-box;background:${color};border-radius:${underline ? "2px" : look.borderRadius}`;
  if (!underline) {
    ghost.style.borderStyle = "solid";
    ghost.style.borderWidth = look.borderTopWidth;
    ghost.style.borderColor = look.borderTopColor;
  }
  end.style.transition = transition;
  if (
    color === "rgba(0, 0, 0, 0)" &&
    (underline || look.borderTopWidth === "0px")
  )
    return;

  // Keeps the ghost above the group background and below its labels.
  const isolation = group.style.isolation;
  group.style.isolation = "isolate";
  group.append(ghost);
  const origin = ghost.getBoundingClientRect();
  const place = (rect: DOMRect) => ({
    x: rect.left - origin.left,
    y: underline
      ? rect.bottom - origin.top - bottom - height
      : rect.top - origin.top,
    w: rect.width,
    h: underline ? height : rect.height,
  });
  const p = place(a);
  const q = place(b);
  const mid = {
    x: Math.min(p.x, q.x) + Math.abs(q.x - p.x) * 0.2,
    y: Math.min(p.y, q.y) + Math.abs(q.y - p.y) * 0.2,
    w: Math.abs(q.x - p.x) * 0.6 + Math.max(p.w, q.w),
    h: Math.abs(q.y - p.y) * 0.6 + Math.max(p.h, q.h),
  };
  const frame = (r: typeof p, offset?: number) => ({
    transform: `translate(${r.x}px, ${r.y}px)`,
    width: `${r.w}px`,
    height: `${r.h}px`,
    ...(offset === undefined ? {} : { offset }),
  });
  const timing = { duration: PASS_MS, easing: EASE_FIELD };
  const travel = ghost.animate([frame(p), frame(mid, 0.38), frame(q)], timing);

  // Options stay readable; only their own fill waits for the pass to land.
  for (const option of group.querySelectorAll(`[${attribute}]`)) {
    if (underline) continue;
    markOf(option).animate(
      { backgroundColor: ["transparent", "transparent"] },
      { duration: PASS_MS },
    );
  }

  let ball: SVGSVGElement | undefined;
  if (group.closest('#arena-bottom-nav,[data-sidebar="content"]')) {
    const vertical = Math.abs(q.y - p.y) > Math.abs(q.x - p.x);
    const spot = (r: typeof p) =>
      vertical
        ? { x: r.x + r.w - 20, y: r.y + r.h / 2 - 5 }
        : { x: r.x + r.w / 2 - 5, y: r.y - 4 };
    ball = createBall(10);
    ball.style.cssText =
      "position:absolute;left:0;top:0;z-index:1;pointer-events:none";
    group.append(ball);
    const s = spot(p);
    const e = spot(q);
    ball.animate(
      [
        { transform: `translate(${s.x}px, ${s.y}px)`, opacity: 1 },
        {
          transform: `translate(${e.x}px, ${e.y}px) rotate(360deg)`,
          opacity: 1,
          offset: 0.8,
        },
        {
          transform: `translate(${e.x}px, ${e.y}px) rotate(400deg)`,
          opacity: 0,
        },
      ],
      { duration: PASS_MS + 80, easing: EASE_FIELD, fill: "forwards" },
    );
  }

  travel.finished
    .catch(() => {})
    .finally(() => {
      ghost.remove();
      group.style.isolation = isolation;
      if (ball) setTimeout(() => ball.remove(), 80);
    });
}
