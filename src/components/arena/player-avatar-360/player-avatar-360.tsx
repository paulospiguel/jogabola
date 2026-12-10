"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { JbIcon } from "@/components/icons/jb/jb-icon";
import { cn } from "@/lib/utils";
import { appearanceFromSeed, type PlayerAppearance } from "./appearance";
import { buildPlayer, type PlayerKit } from "./build-player";

export interface PlayerAvatar360Labels {
  front: string;
  side: string;
  back: string;
  hint: string;
  /** Accessible name of the interactive viewer. */
  viewer: string;
  unavailable: string;
}

interface PlayerAvatar360Props {
  seed: string;
  name: string;
  goalkeeper?: boolean;
  shirtNumber?: number | null;
  kit?: Partial<Pick<PlayerKit, "shirt" | "shorts" | "socks" | "accent">>;
  appearance?: PlayerAppearance;
  labels: PlayerAvatar360Labels;
  className?: string;
}

const TAU = Math.PI * 2;
const norm = (a: number) => ((a % TAU) + TAU) % TAU;
/** Shortest signed distance between two angles. */
const delta = (from: number, to: number) => {
  const d = norm(to - from);
  return d > Math.PI ? d - TAU : d;
};

const OUTFIELD_KIT = {
  shirt: "#7CFF4F",
  shorts: "#0B0F14",
  socks: "#151C26",
  accent: "#0B0F14",
};
const GK_KIT = {
  shirt: "#38BDF8",
  shorts: "#0B0F14",
  socks: "#151C26",
  accent: "#F5F7FA",
};

export function PlayerAvatar360({
  seed,
  name,
  goalkeeper = false,
  shirtNumber = null,
  kit,
  appearance,
  labels,
  className,
}: PlayerAvatar360Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<number | null>(null);
  const angleRef = useRef(0);
  const velocityRef = useRef(0);
  const draggingRef = useRef(false);
  const lastInteractRef = useRef(0);
  const [degrees, setDegrees] = useState(0);
  const [failed, setFailed] = useState(false);

  const rotateTo = useCallback((deg: number) => {
    targetRef.current = (deg * Math.PI) / 180;
    velocityRef.current = 0;
    lastInteractRef.current = performance.now();
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    const canvas = renderer.domElement;
    canvas.className = "block h-full w-full touch-pan-y outline-none";
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
    camera.position.set(0, 1.12, 5.1);
    camera.lookAt(0, 0.95, 0);

    // Lighting: warm key, cool fill and a brand-green rim for separation.
    scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x0b0f14, 0.95));
    const key = new THREE.DirectionalLight(0xffffff, 2.1);
    key.position.set(2.6, 3.6, 3.4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x7cff4f, 2.4);
    rim.position.set(-3, 2.2, -3);
    scene.add(rim);

    // Turntable.
    const stage = new THREE.Group();
    scene.add(stage);
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.78, 0.05, 64),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55 }),
    );
    disc.position.y = -0.03;
    stage.add(disc);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.74, 0.012, 8, 96),
      new THREE.MeshBasicMaterial({ color: 0x7cff4f }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.0;
    stage.add(ring);
    // 12 tick marks around the ring so rotation is legible even on a plain kit.
    const tickGeo = new THREE.BoxGeometry(0.012, 0.004, 0.05);
    const tickMat = new THREE.MeshBasicMaterial({ color: 0x4b6a3f });
    const tickGroup = new THREE.Group();
    stage.add(tickGroup);
    for (let i = 0; i < 36; i += 1) {
      const a = (i / 36) * TAU;
      const tick = new THREE.Mesh(tickGeo, tickMat);
      tick.position.set(Math.sin(a) * 0.62, 0.0, Math.cos(a) * 0.62);
      tick.rotation.y = a;
      tick.scale.z = i % 9 === 0 ? 1.8 : 1;
      tickGroup.add(tick);
    }
    // Fixed marker at the camera side: ticks sweep past it as the player turns.
    const markerGeo = new THREE.ConeGeometry(0.035, 0.07, 3);
    const markerMat = new THREE.MeshBasicMaterial({ color: 0x7cff4f });
    const marker = new THREE.Mesh(markerGeo, markerMat);
    marker.rotation.x = Math.PI / 2;
    marker.position.set(0, 0.01, 0.9);
    stage.add(marker);

    const palette = goalkeeper ? GK_KIT : OUTFIELD_KIT;
    const rig = buildPlayer(
      {
        ...palette,
        ...kit,
        goalkeeper,
        name,
        number: shirtNumber,
      },
      appearance ?? appearanceFromSeed(seed),
    );
    stage.add(rig.group);

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = host;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Keep the whole figure in frame on very tall or very wide containers.
      camera.position.z =
        camera.aspect < 0.8 ? 5.1 / camera.aspect ** 0.55 : 5.1;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    // ── Interaction ────────────────────────────────────────────────
    let pointerX = 0;
    const onDown = (e: PointerEvent) => {
      draggingRef.current = true;
      targetRef.current = null;
      pointerX = e.clientX;
      velocityRef.current = 0;
      canvas.setPointerCapture(e.pointerId);
      lastInteractRef.current = performance.now();
    };
    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - pointerX;
      pointerX = e.clientX;
      angleRef.current += dx * 0.012;
      velocityRef.current = dx * 0.012 * 60;
      lastInteractRef.current = performance.now();
    };
    const onUp = (e: PointerEvent) => {
      draggingRef.current = false;
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      const step = (15 * Math.PI) / 180;
      if (e.key === "ArrowLeft") angleRef.current -= step;
      else if (e.key === "ArrowRight") angleRef.current += step;
      else if (e.key === "Home") targetRef.current = 0;
      else if (e.key === "End") targetRef.current = Math.PI;
      else return;
      e.preventDefault();
      lastInteractRef.current = performance.now();
    };
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", labels.viewer);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("keydown", onKey);

    // ── Loop (paused offscreen / hidden tab) ───────────────────────
    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(host);

    const timer = new THREE.Timer();
    let frame = 0;
    let shown = -1;
    lastInteractRef.current = performance.now() - 5000;

    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      timer.update();
      const dt = Math.min(timer.getDelta(), 0.05);
      const t = timer.getElapsed();

      if (targetRef.current != null) {
        const d = delta(angleRef.current, targetRef.current);
        angleRef.current += d * Math.min(1, dt * 7);
        if (Math.abs(d) < 0.002) {
          angleRef.current = targetRef.current;
          targetRef.current = null;
        }
      } else if (!draggingRef.current) {
        angleRef.current += velocityRef.current * dt;
        velocityRef.current *= Math.exp(-dt * 4);
        const idleFor = performance.now() - lastInteractRef.current;
        if (
          !reduceMotion &&
          idleFor > 2500 &&
          Math.abs(velocityRef.current) < 0.05
        ) {
          angleRef.current += dt * 0.55;
        }
      }

      rig.group.rotation.y = angleRef.current;
      tickGroup.rotation.y = angleRef.current;
      if (!reduceMotion) rig.idle(t);

      const deg = Math.round((norm(angleRef.current) * 180) / Math.PI) % 360;
      if (deg !== shown) {
        shown = deg;
        setDegrees(deg);
      }
      renderer.render(scene, camera);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("keydown", onKey);
      rig.dispose();
      disc.geometry.dispose();
      (disc.material as THREE.Material).dispose();
      ring.geometry.dispose();
      (ring.material as THREE.Material).dispose();
      tickGeo.dispose();
      tickMat.dispose();
      markerGeo.dispose();
      markerMat.dispose();
      timer.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [seed, name, goalkeeper, shirtNumber, kit, appearance, labels.viewer]);

  const views = [
    { key: "front", deg: 0, label: labels.front },
    { key: "side", deg: 90, label: labels.side },
    { key: "back", deg: 180, label: labels.back },
  ] as const;

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden rounded-[22px] border border-arena-border bg-arena-surface",
        className,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(70% 55% at 50% 38%, rgba(124,255,79,0.16), transparent 70%), radial-gradient(60% 40% at 50% 100%, rgba(56,189,248,0.10), transparent 70%), linear-gradient(180deg,#151C26,#0B0F14)",
        }}
      />
      <div
        ref={hostRef}
        className="h-full min-h-[320px] w-full cursor-grab active:cursor-grabbing"
      />

      {failed && (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-[13px] font-semibold text-arena-text-muted">
          {labels.unavailable}
        </div>
      )}

      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-arena-border bg-arena-bg/70 px-2.5 py-1 backdrop-blur">
        <JbIcon name="rotate360" size={14} className="text-arena-primary" />
        <span className="text-[11px] font-black tabular-nums text-arena-text">
          {String(degrees).padStart(3, "0")}°
        </span>
      </div>

      <p className="pointer-events-none absolute right-3 top-3 max-w-[55%] text-right text-[10px] font-semibold uppercase tracking-[0.08em] text-arena-text-muted">
        {labels.hint}
      </p>

      <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
        {views.map(v => {
          const active =
            Math.abs(
              delta((v.deg * Math.PI) / 180, (degrees * Math.PI) / 180),
            ) < 0.35;
          return (
            <button
              key={v.key}
              type="button"
              onClick={() => rotateTo(v.deg)}
              aria-pressed={active}
              className={cn(
                "press min-h-9 rounded-full border px-3.5 text-[11px] font-bold uppercase tracking-[0.06em] backdrop-blur transition-colors",
                active
                  ? "border-arena-primary/50 bg-arena-primary text-arena-bg"
                  : "border-arena-border bg-arena-bg/70 text-arena-text-sec hover:text-arena-text",
              )}
            >
              {v.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
