"use client";

import { SlidersHorizontal } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  type AvatarConfig,
  defaultAvatarConfigFromSeed,
  KITS,
} from "@/components/avatar3d/avatar-config";
import { AvatarZoomLoupe } from "@/components/avatar3d/avatar-zoom-loupe";
import {
  type BuiltHumanoid,
  buildHumanoid,
  createContactShadow,
  type KitAppearance,
  setupStudioLighting,
} from "@/components/avatar3d/build-humanoid";
import {
  type AvatarFocusTarget,
  type AvatarLoupeState,
  pickAvatarFocus,
  resolveLoupeAtPointer,
} from "@/components/avatar3d/focus-zoom";
import { JbIcon } from "@/components/icons/jb/jb-icon";
import { Loader } from "@/components/ui/loader";
import { LoadingAnnouncement } from "@/components/ui/page-loader";
import { cn } from "@/lib/utils";

export interface PlayerAvatar360Labels {
  front: string;
  side: string;
  back: string;
  hint: string;
  /** Accessible name of the interactive viewer. */
  viewer: string;
  unavailable: string;
  customize?: string;
}

interface PlayerAvatar360Props {
  seed: string;
  name: string;
  goalkeeper?: boolean;
  shirtNumber?: number | null;
  avatarConfig?: AvatarConfig | null;
  kit?: Partial<Pick<KitAppearance, "shirt" | "shorts" | "socks" | "accent">>;
  labels: PlayerAvatar360Labels;
  onCustomize?: () => void;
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

interface StageController {
  rebuild: (config: AvatarConfig, kit: KitAppearance) => Promise<void>;
  applyDynamic: (config: AvatarConfig) => void;
  resetZoom: () => void;
  dispose: () => void;
}

export function PlayerAvatar360({
  seed,
  name,
  goalkeeper = false,
  shirtNumber = null,
  avatarConfig = null,
  kit,
  labels,
  onCustomize,
  className,
}: PlayerAvatar360Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<StageController | null>(null);
  const targetRef = useRef<number | null>(null);
  const angleRef = useRef(0);
  const velocityRef = useRef(0);
  const draggingRef = useRef(false);
  const lastInteractRef = useRef(0);
  const [degrees, setDegrees] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [loupe, setLoupe] = useState<AvatarLoupeState | null>(null);
  const [zoomed, setZoomed] = useState(false);

  const resolvedConfig = useMemo<AvatarConfig>(
    () => avatarConfig ?? defaultAvatarConfigFromSeed(seed),
    [avatarConfig, seed],
  );

  const resolvedKit = useMemo<KitAppearance>(() => {
    const basePalette = avatarConfig
      ? (KITS.find(k => k.id === avatarConfig.kit) ?? OUTFIELD_KIT)
      : goalkeeper
        ? GK_KIT
        : OUTFIELD_KIT;

    return {
      shirt: kit?.shirt ?? basePalette.shirt,
      shorts: kit?.shorts ?? basePalette.shorts,
      socks: kit?.socks ?? basePalette.socks,
      accent:
        kit?.accent ??
        ("accent" in basePalette ? basePalette.accent : undefined) ??
        (goalkeeper ? GK_KIT.accent : undefined),
      goalkeeper,
      name,
      number: shirtNumber,
    };
  }, [avatarConfig, goalkeeper, kit, name, shirtNumber]);

  const configRef = useRef(resolvedConfig);
  configRef.current = resolvedConfig;
  const kitRef = useRef(resolvedKit);
  kitRef.current = resolvedKit;

  const rotateTo = useCallback((deg: number) => {
    targetRef.current = (deg * Math.PI) / 180;
    velocityRef.current = 0;
    lastInteractRef.current = performance.now();
  }, []);

  // Initialize WebGL turntable stage once.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      setLoading(false);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    const canvas = renderer.domElement;
    canvas.className = "block h-full w-full touch-pan-y outline-none";
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
    camera.position.set(0, 1.08, 4.95);
    camera.lookAt(0, 0.94, 0);

    const disposeLighting = setupStudioLighting(renderer, scene);

    // Turntable stage
    const stage = new THREE.Group();
    scene.add(stage);

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.82, 0.05, 64),
      new THREE.MeshStandardMaterial({
        color: 0x111827,
        roughness: 0.52,
        metalness: 0.25,
      }),
    );
    disc.position.y = -0.028;
    stage.add(disc);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.78, 0.012, 10, 96),
      new THREE.MeshBasicMaterial({ color: 0x7cff4f }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.0;
    stage.add(ring);

    const tickGeo = new THREE.BoxGeometry(0.012, 0.004, 0.05);
    const tickMat = new THREE.MeshBasicMaterial({ color: 0x4b6a3f });
    const tickGroup = new THREE.Group();
    stage.add(tickGroup);
    for (let i = 0; i < 36; i += 1) {
      const a = (i / 36) * TAU;
      const tick = new THREE.Mesh(tickGeo, tickMat);
      tick.position.set(Math.sin(a) * 0.66, 0.0, Math.cos(a) * 0.66);
      tick.rotation.y = a;
      tick.scale.z = i % 9 === 0 ? 1.8 : 1;
      tickGroup.add(tick);
    }

    const markerGeo = new THREE.ConeGeometry(0.035, 0.07, 3);
    const markerMat = new THREE.MeshBasicMaterial({ color: 0x7cff4f });
    const marker = new THREE.Mesh(markerGeo, markerMat);
    marker.rotation.x = Math.PI / 2;
    marker.position.set(0, 0.01, 0.94);
    stage.add(marker);

    const shadow = createContactShadow();
    stage.add(shadow.mesh);

    const avatarHolder = new THREE.Group();
    stage.add(avatarHolder);

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const currentLookAt = new THREE.Vector3(0, 0.94, 0);
    const goalCamPos = new THREE.Vector3(0, 1.08, 4.95);
    const goalLookAt = new THREE.Vector3(0, 0.94, 0);
    let baseFullZ = 4.95;
    let zoomTarget: AvatarFocusTarget | null = null;
    let current: BuiltHumanoid | null = null;
    let seq = 0;

    const controller: StageController = {
      rebuild: async (cfg, kitData) => {
        const mine = ++seq;
        const built = await buildHumanoid(cfg, kitData);
        if (mine !== seq) {
          built.dispose();
          return;
        }
        if (current) {
          avatarHolder.remove(current.group);
          current.dispose();
        }
        avatarHolder.add(built.group);
        current = built;
      },
      applyDynamic: cfg => {
        current?.applyDynamic(cfg);
      },
      resetZoom: () => {
        zoomTarget = null;
        setZoomed(false);
      },
      dispose: () => {
        seq += 1;
        current?.dispose();
        current = null;
      },
    };
    stageRef.current = controller;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = host;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      baseFullZ = camera.aspect < 0.8 ? 4.95 / camera.aspect ** 0.52 : 4.95;
      if (!zoomTarget) {
        camera.position.z = baseFullZ;
      }
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    // Pointer + keyboard interaction (hover loupe + click-to-zoom on focused part)
    let pointerX = 0;
    let downX = 0;
    let downY = 0;
    let moved = false;

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      draggingRef.current = true;
      targetRef.current = null;
      pointerX = e.clientX;
      downX = e.clientX;
      downY = e.clientY;
      moved = false;
      velocityRef.current = 0;
      setLoupe(null);
      canvas.setPointerCapture(e.pointerId);
      lastInteractRef.current = performance.now();
    };
    const onMove = (e: PointerEvent) => {
      if (draggingRef.current) {
        const dx = e.clientX - pointerX;
        pointerX = e.clientX;
        if (Math.hypot(e.clientX - downX, e.clientY - downY) >= 5) {
          moved = true;
        }
        angleRef.current += dx * 0.012;
        velocityRef.current = dx * 0.012 * 60;
        lastInteractRef.current = performance.now();
        return;
      }
      if (e.pointerType !== "mouse") return;
      setLoupe(
        resolveLoupeAtPointer(
          e.clientX,
          e.clientY,
          host,
          canvas,
          camera,
          avatarHolder,
          raycaster,
          ndc,
          zoomTarget !== null,
        ),
      );
    };
    const onLeave = () => {
      setLoupe(null);
    };
    const onUp = (e: PointerEvent) => {
      const isClick = draggingRef.current && !moved;
      draggingRef.current = false;
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
      if (!isClick) return;

      if (zoomTarget !== null) {
        zoomTarget = null;
        setZoomed(false);
        if (e.pointerType === "mouse") {
          setLoupe(
            resolveLoupeAtPointer(
              e.clientX,
              e.clientY,
              host,
              canvas,
              camera,
              avatarHolder,
              raycaster,
              ndc,
              false,
            ),
          );
        }
        return;
      }

      const focus = pickAvatarFocus(
        e.clientX,
        e.clientY,
        canvas,
        camera,
        avatarHolder,
        raycaster,
        ndc,
      );
      if (!focus) return;
      zoomTarget = focus;
      setZoomed(true);
      velocityRef.current = 0;
      lastInteractRef.current = performance.now();
      if (e.pointerType === "mouse") {
        const rect = host.getBoundingClientRect();
        setLoupe({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          zone: focus.zone,
          zoomed: true,
        });
      }
    };
    const onKey = (e: KeyboardEvent) => {
      const step = (15 * Math.PI) / 180;
      if (e.key === "ArrowLeft") angleRef.current -= step;
      else if (e.key === "ArrowRight") angleRef.current += step;
      else if (e.key === "Home") targetRef.current = 0;
      else if (e.key === "End") targetRef.current = Math.PI;
      else if (e.key === "Escape" && zoomTarget !== null) {
        zoomTarget = null;
        setZoomed(false);
      } else return;
      e.preventDefault();
      lastInteractRef.current = performance.now();
    };

    canvas.tabIndex = 0;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", labels.viewer);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("keydown", onKey);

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
          !zoomTarget &&
          idleFor > 2500 &&
          Math.abs(velocityRef.current) < 0.05
        ) {
          angleRef.current += dt * 0.48;
        }
      }

      if (zoomTarget) {
        goalLookAt.set(
          zoomTarget.target[0],
          zoomTarget.target[1],
          zoomTarget.target[2],
        );
        goalCamPos.set(
          zoomTarget.target[0] * 0.6,
          zoomTarget.target[1] + 0.05,
          zoomTarget.distance,
        );
      } else {
        goalLookAt.set(0, 0.94, 0);
        goalCamPos.set(0, 1.08, baseFullZ);
      }

      if (reduceMotion) {
        camera.position.copy(goalCamPos);
        currentLookAt.copy(goalLookAt);
      } else {
        const blend = 1 - Math.exp(-dt * 9);
        camera.position.lerp(goalCamPos, blend);
        currentLookAt.lerp(goalLookAt, blend);
      }
      camera.lookAt(currentLookAt);

      avatarHolder.rotation.y = angleRef.current;
      tickGroup.rotation.y = angleRef.current;
      if (!reduceMotion && current) current.idle(t);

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
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("keydown", onKey);
      controller.dispose();
      stageRef.current = null;
      shadow.dispose();
      disposeLighting();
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
  }, [labels.viewer]);

  const buildKey = [
    resolvedConfig.gender,
    resolvedConfig.skin,
    resolvedConfig.hair,
    resolvedConfig.hairColor,
    resolvedConfig.beard,
    resolvedKit.shirt,
    resolvedKit.shorts,
    resolvedKit.socks,
    resolvedKit.accent ?? "",
    resolvedKit.goalkeeper ? "gk" : "",
    resolvedKit.name ?? "",
    resolvedKit.number ?? "",
  ].join("|");

  // Rebuild meshes only when structural fields (gender, skin, hair, kit) change.
  // biome-ignore lint/correctness/useExhaustiveDependencies: buildKey summarises structural rebuild fields
  useEffect(() => {
    let active = true;
    const controller = stageRef.current;
    if (!controller) return;
    setLoading(true);
    controller
      .rebuild(configRef.current, kitRef.current)
      .then(() => {
        if (active) setLoading(false);
      })
      .catch(() => {
        if (active) {
          setLoading(false);
          setFailed(true);
        }
      });
    return () => {
      active = false;
    };
  }, [buildKey]);

  // Apply dynamic morphs (muscle, height, belly, bulk, kitOn) instantly.
  useEffect(() => {
    stageRef.current?.applyDynamic(resolvedConfig);
  }, [resolvedConfig]);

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
        className={cn(
          "h-full min-h-[320px] w-full",
          loupe ? "cursor-none" : "cursor-grab active:cursor-grabbing",
        )}
      />

      <AvatarZoomLoupe
        loupe={loupe}
        zoomed={zoomed}
        onResetZoom={() => stageRef.current?.resetZoom()}
        resetClassName="left-3 top-12"
      />

      {loading && !failed && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <Loader size="md" className="text-arena-primary" />
          <LoadingAnnouncement />
        </div>
      )}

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

      {onCustomize && labels.customize ? (
        <button
          type="button"
          onClick={onCustomize}
          aria-label={labels.customize}
          className="press absolute right-3 top-3 flex min-h-9 items-center gap-1.5 rounded-full border border-arena-primary/40 bg-arena-bg/80 px-3 text-[11px] font-bold uppercase tracking-[0.05em] text-arena-primary backdrop-blur transition-colors hover:bg-arena-primary/15"
        >
          <SlidersHorizontal size={13} strokeWidth={2.2} />
          {labels.customize}
        </button>
      ) : (
        <p className="pointer-events-none absolute right-3 top-3 max-w-[55%] text-right text-[10px] font-semibold uppercase tracking-[0.08em] text-arena-text-muted">
          {labels.hint}
        </p>
      )}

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
