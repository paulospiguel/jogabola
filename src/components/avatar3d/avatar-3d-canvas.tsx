"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { cn } from "@/lib/utils";
import type { AvatarConfig } from "./avatar-config";
import { AvatarZoomLoupe } from "./avatar-zoom-loupe";
import {
  type BuiltHumanoid,
  buildHumanoid,
  createContactShadow,
  type KitAppearance,
  setupStudioLighting,
} from "./build-humanoid";
import {
  type AvatarFocusTarget,
  type AvatarLoupeState,
  pickAvatarFocus,
  resolveLoupeAtPointer,
} from "./focus-zoom";

export type AvatarView = "full" | "face";

interface Avatar3DCanvasProps {
  config: AvatarConfig;
  kitOverride?: KitAppearance;
  view?: AvatarView;
  autoRotate?: boolean;
  interactive?: boolean;
  className?: string;
  onUnsupported?: () => void;
}

interface Engine {
  build: (config: AvatarConfig, kitOverride?: KitAppearance) => Promise<void>;
  applyDynamic: (config: AvatarConfig) => void;
  setView: (view: AvatarView, autoRotate: boolean) => void;
  resetZoom: () => void;
  dispose: () => void;
}

function createEngine(
  mount: HTMLDivElement,
  opts: {
    interactive: boolean;
    onLoupeChange: (loupe: AvatarLoupeState | null) => void;
    onZoomChange: (zoomed: boolean) => void;
  },
): Engine {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.domElement.style.cssText = "width:100%;height:100%;display:block";
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.enabled = opts.interactive;
  controls.minPolarAngle = Math.PI * 0.35;
  controls.maxPolarAngle = Math.PI * 0.52;

  const disposeLighting = setupStudioLighting(renderer, scene);

  const ringGeo = new THREE.TorusGeometry(0.85, 0.014, 12, 96);
  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({ color: 0x7cff4f }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.012;
  scene.add(ring);

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(0.85, 64),
    new THREE.MeshStandardMaterial({
      color: 0x0f1a26,
      roughness: 0.6,
      metalness: 0.3,
    }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.004;
  scene.add(disc);

  const shadow = createContactShadow();
  scene.add(shadow.mesh);

  const holder = new THREE.Group();
  scene.add(holder);
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const goalCamPos = new THREE.Vector3(0, 1.05, 4.6);
  const goalTarget = new THREE.Vector3(0, 0.92, 0);
  const offsetDir = new THREE.Vector3();
  let current: BuiltHumanoid | null = null;
  let seq = 0;
  let visible = true;
  let activeView: AvatarView = "full";
  let desiredAutoRotate = true;
  let zoomTarget: AvatarFocusTarget | null = null;
  let transitioning = false;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const timer = new THREE.Timer();

  const resize = () => {
    const w = mount.clientWidth || 1;
    const h = mount.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!zoomTarget && camera.position.length() > 3) {
      const dir = camera.position.clone().sub(controls.target);
      camera.position.copy(
        controls.target
          .clone()
          .add(dir.setLength(4.6 * Math.max(1, 0.85 / camera.aspect))),
      );
    }
  };
  const ro = new ResizeObserver(resize);
  ro.observe(mount);
  resize();

  const io = new IntersectionObserver(([e]) => {
    visible = e?.isIntersecting ?? true;
  });
  io.observe(mount);

  const fullDistance = () => 4.6 * Math.max(1, 0.85 / camera.aspect);

  const applyPresetGoals = (view: AvatarView) => {
    if (view === "face") {
      goalTarget.set(0, 1.58, 0);
      goalCamPos.set(0, 1.62, 1.35);
    } else {
      goalTarget.set(0, 0.92, 0);
      goalCamPos.set(0, 1.05, fullDistance());
    }
  };

  const setView = (view: AvatarView, autoRotate: boolean) => {
    activeView = view;
    desiredAutoRotate = autoRotate;
    zoomTarget = null;
    transitioning = false;
    opts.onZoomChange(false);
    applyPresetGoals(view);
    controls.target.copy(goalTarget);
    camera.position.copy(goalCamPos);
    controls.autoRotate = autoRotate && !reduceMotion;
    controls.autoRotateSpeed = 1.1;
    controls.update();
  };

  const resetZoom = () => {
    if (!zoomTarget) return;
    zoomTarget = null;
    opts.onZoomChange(false);
    controls.autoRotate = desiredAutoRotate && !reduceMotion;
    offsetDir.copy(camera.position).sub(controls.target);
    if (offsetDir.lengthSq() < 1e-4) offsetDir.set(0, 0.13, 4.6);
    offsetDir.normalize();
    if (activeView === "face") {
      goalTarget.set(0, 1.58, 0);
      goalCamPos.copy(goalTarget).addScaledVector(offsetDir, 1.35);
    } else {
      goalTarget.set(0, 0.92, 0);
      goalCamPos.copy(goalTarget).addScaledVector(offsetDir, fullDistance());
      goalCamPos.y = Math.max(0.45, goalCamPos.y);
    }
    transitioning = !reduceMotion;
    if (reduceMotion) {
      controls.target.copy(goalTarget);
      camera.position.copy(goalCamPos);
      controls.update();
    }
  };

  const onControlsStart = () => {
    transitioning = false;
  };
  controls.addEventListener("start", onControlsStart);

  let downX = 0;
  let downY = 0;
  let pointerDown = false;
  let moved = false;

  const onDown = (e: PointerEvent) => {
    if (!opts.interactive || (e.button !== 0 && e.pointerType === "mouse")) {
      return;
    }
    pointerDown = true;
    downX = e.clientX;
    downY = e.clientY;
    moved = false;
    opts.onLoupeChange(null);
  };
  const onMove = (e: PointerEvent) => {
    if (!opts.interactive) return;
    if (pointerDown) {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) >= 5) {
        moved = true;
      }
      return;
    }
    if (e.pointerType !== "mouse") return;
    opts.onLoupeChange(
      resolveLoupeAtPointer(
        e.clientX,
        e.clientY,
        mount,
        renderer.domElement,
        camera,
        holder,
        raycaster,
        ndc,
        zoomTarget !== null,
      ),
    );
  };
  const onLeave = () => {
    opts.onLoupeChange(null);
  };
  const onUp = (e: PointerEvent) => {
    const isClick = opts.interactive && pointerDown && !moved;
    pointerDown = false;
    if (!isClick) return;

    if (zoomTarget !== null) {
      resetZoom();
      if (e.pointerType === "mouse") {
        opts.onLoupeChange(
          resolveLoupeAtPointer(
            e.clientX,
            e.clientY,
            mount,
            renderer.domElement,
            camera,
            holder,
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
      renderer.domElement,
      camera,
      holder,
      raycaster,
      ndc,
    );
    if (!focus) return;
    zoomTarget = focus;
    opts.onZoomChange(true);
    controls.autoRotate = false;
    offsetDir.copy(camera.position).sub(controls.target);
    if (offsetDir.lengthSq() < 1e-4) offsetDir.set(0, 0.08, 1);
    offsetDir.normalize();
    goalTarget.set(focus.target[0], focus.target[1], focus.target[2]);
    goalCamPos.copy(goalTarget).addScaledVector(offsetDir, focus.distance);
    transitioning = !reduceMotion;
    if (reduceMotion) {
      controls.target.copy(goalTarget);
      camera.position.copy(goalCamPos);
      controls.update();
    }
    if (e.pointerType === "mouse") {
      const rect = mount.getBoundingClientRect();
      opts.onLoupeChange({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        zone: focus.zone,
        zoomed: true,
      });
    }
  };

  renderer.domElement.addEventListener("pointerdown", onDown);
  renderer.domElement.addEventListener("pointermove", onMove);
  renderer.domElement.addEventListener("pointerleave", onLeave);
  renderer.domElement.addEventListener("pointerup", onUp);

  const applyDynamic = (config: AvatarConfig) => {
    current?.applyDynamic(config);
  };

  const build = async (config: AvatarConfig, kitOverride?: KitAppearance) => {
    const mine = ++seq;
    const built = await buildHumanoid(config, kitOverride);
    if (mine !== seq) {
      built.dispose();
      return;
    }
    if (current) {
      holder.remove(current.group);
      current.dispose();
    }
    holder.add(built.group);
    current = built;
  };

  renderer.setAnimationLoop(() => {
    if (!visible || document.hidden) return;
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    if (!reduceMotion && current) {
      current.idle(timer.getElapsed());
    }
    if (transitioning) {
      const blend = 1 - Math.exp(-dt * 9);
      camera.position.lerp(goalCamPos, blend);
      controls.target.lerp(goalTarget, blend);
      if (
        camera.position.distanceToSquared(goalCamPos) < 0.0001 &&
        controls.target.distanceToSquared(goalTarget) < 0.0001
      ) {
        camera.position.copy(goalCamPos);
        controls.target.copy(goalTarget);
        transitioning = false;
      }
    }
    controls.update();
    renderer.render(scene, camera);
  });

  return {
    build,
    applyDynamic,
    setView,
    resetZoom,
    dispose: () => {
      seq += 1;
      renderer.setAnimationLoop(null);
      ro.disconnect();
      io.disconnect();
      controls.removeEventListener("start", onControlsStart);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("pointerleave", onLeave);
      renderer.domElement.removeEventListener("pointerup", onUp);
      controls.dispose();
      current?.dispose();
      shadow.dispose();
      disposeLighting();
      ringGeo.dispose();
      (ring.material as THREE.Material).dispose();
      disc.geometry.dispose();
      (disc.material as THREE.Material).dispose();
      timer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

export default function Avatar3DCanvas({
  config,
  kitOverride,
  view = "full",
  autoRotate = true,
  interactive = true,
  className,
  onUnsupported,
}: Avatar3DCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const [loupe, setLoupe] = useState<AvatarLoupeState | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const configRef = useRef(config);
  configRef.current = config;
  const kitRef = useRef(kitOverride);
  kitRef.current = kitOverride;
  const viewRef = useRef({ view, autoRotate });
  viewRef.current = { view, autoRotate };
  const unsupportedRef = useRef(onUnsupported);
  unsupportedRef.current = onUnsupported;

  const buildKey = [
    config.gender,
    config.skin,
    config.hair,
    config.hairColor,
    config.beard,
    config.kit,
    kitOverride?.shirt ?? "",
    kitOverride?.shorts ?? "",
    kitOverride?.socks ?? "",
    kitOverride?.accent ?? "",
    kitOverride?.goalkeeper ? "gk" : "",
    kitOverride?.name ?? "",
    kitOverride?.number ?? "",
  ].join("|");

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let engine: Engine;
    try {
      engine = createEngine(mount, {
        interactive,
        onLoupeChange: setLoupe,
        onZoomChange: setZoomed,
      });
    } catch {
      unsupportedRef.current?.();
      return;
    }
    engineRef.current = engine;
    engine.setView(viewRef.current.view, viewRef.current.autoRotate);
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [interactive]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: buildKey summarises rebuild-only fields; interactive recreates the engine
  useEffect(() => {
    engineRef.current
      ?.build(configRef.current, kitRef.current)
      .catch(() => unsupportedRef.current?.());
  }, [buildKey, interactive]);

  useEffect(() => {
    engineRef.current?.applyDynamic(config);
  }, [config]);

  useEffect(() => {
    engineRef.current?.setView(view, autoRotate);
  }, [view, autoRotate]);

  return (
    <div className={cn("relative overflow-hidden", className)}>
      <div
        ref={mountRef}
        aria-hidden="true"
        className={cn(
          "h-full w-full",
          interactive
            ? loupe
              ? "cursor-none"
              : "cursor-grab active:cursor-grabbing"
            : undefined,
        )}
      />
      {interactive && (
        <AvatarZoomLoupe
          loupe={loupe}
          zoomed={zoomed}
          onResetZoom={() => engineRef.current?.resetZoom()}
          resetClassName="left-3 top-3"
        />
      )}
    </div>
  );
}
