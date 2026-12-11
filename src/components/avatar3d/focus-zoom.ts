import * as THREE from "three";

export type AvatarFocusZone = "head" | "torso" | "legs" | "boots";

export interface AvatarFocusTarget {
  zone: AvatarFocusZone;
  target: [number, number, number];
  distance: number;
}

export interface AvatarLoupeState {
  x: number;
  y: number;
  zone: AvatarFocusZone;
  zoomed: boolean;
}

const MIN_FOCUS_Y = 0.14;
const MAX_FOCUS_Y = 1.64;
const MAX_FOCUS_OFFSET = 0.22;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function classifyFocusZone(y: number): {
  zone: AvatarFocusZone;
  distance: number;
} {
  if (y >= 1.38) return { zone: "head", distance: 1.25 };
  if (y >= 0.94) return { zone: "torso", distance: 1.52 };
  if (y >= 0.42) return { zone: "legs", distance: 1.55 };
  return { zone: "boots", distance: 1.38 };
}

/**
 * Turns a 3D hit point on the avatar mesh into a clamped framing target and
 * camera distance so the clicked body part stays centered cleanly in view.
 */
export function resolveFocusFromPoint(point: {
  x: number;
  y: number;
  z: number;
}): AvatarFocusTarget {
  const { zone, distance } = classifyFocusZone(point.y);
  return {
    zone,
    target: [
      clamp(point.x * 0.45, -MAX_FOCUS_OFFSET, MAX_FOCUS_OFFSET),
      clamp(point.y, MIN_FOCUS_Y, MAX_FOCUS_Y),
      clamp(point.z * 0.45, -MAX_FOCUS_OFFSET, MAX_FOCUS_OFFSET),
    ],
    distance,
  };
}

export function pickAvatarFocus(
  clientX: number,
  clientY: number,
  canvas: HTMLCanvasElement,
  camera: THREE.Camera,
  avatarRoot: THREE.Object3D,
  raycaster: THREE.Raycaster,
  ndc: THREE.Vector2,
): AvatarFocusTarget | null {
  if (avatarRoot.children.length === 0) return null;
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;

  ndc.set(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1,
  );
  raycaster.setFromCamera(ndc, camera);

  const hits = raycaster.intersectObject(avatarRoot, true);
  const meshHit = hits.find(
    hit => hit.object instanceof THREE.Mesh && hit.object.visible,
  );
  if (!meshHit) return null;

  return resolveFocusFromPoint(meshHit.point);
}

export function resolveLoupeAtPointer(
  clientX: number,
  clientY: number,
  container: HTMLElement,
  canvas: HTMLCanvasElement,
  camera: THREE.Camera,
  avatarRoot: THREE.Object3D,
  raycaster: THREE.Raycaster,
  ndc: THREE.Vector2,
  zoomed: boolean,
): AvatarLoupeState | null {
  const focus = pickAvatarFocus(
    clientX,
    clientY,
    canvas,
    camera,
    avatarRoot,
    raycaster,
    ndc,
  );
  if (!focus) return null;
  const rect = container.getBoundingClientRect();
  return {
    x: clientX - rect.left,
    y: clientY - rect.top,
    zone: focus.zone,
    zoomed,
  };
}
