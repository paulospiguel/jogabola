import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { type GLTF, GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import {
  type AvatarConfig,
  DEFAULT_MUSCLE,
  HAIR_COLORS,
  HEIGHT_RANGE,
  KITS,
  SKIN_TONES,
} from "./avatar-config";

export interface KitAppearance {
  shirt: string;
  shorts: string;
  socks: string;
  accent?: string;
  goalkeeper?: boolean;
  name?: string;
  number?: number | null;
}

export interface BuiltHumanoid {
  group: THREE.Group;
  /** Applies dynamic sliders (height, muscle, belly, bulk, kitOn) without rebuilding meshes. */
  applyDynamic: (config: AvatarConfig) => void;
  /** Called every animation frame with elapsed seconds for stance + subtle breathing. */
  idle: (t: number) => void;
  dispose: () => void;
}

const MODEL_URL = (name: string) => `/avatars/${name}.glb`;
const loader = new GLTFLoader();
const modelCache = new Map<string, Promise<GLTF>>();

function loadModel(name: string): Promise<GLTF> {
  let promise = modelCache.get(name);
  if (!promise) {
    promise = loader.loadAsync(MODEL_URL(name));
    promise.catch(() => modelCache.delete(name));
    modelCache.set(name, promise);
  }
  return promise;
}

function relativeLuminance(hex: string): number {
  const c = new THREE.Color(hex);
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
}

/** Picks dark or light ink with strong contrast against the given hex background. */
function contrastInk(bgHex: string, preferredAccent?: string): string {
  const bgLum = relativeLuminance(bgHex);
  if (preferredAccent) {
    const accLum = relativeLuminance(preferredAccent);
    const ratio =
      (Math.max(bgLum, accLum) + 0.05) / (Math.min(bgLum, accLum) + 0.05);
    if (ratio >= 3.2) return preferredAccent;
  }
  return bgLum > 0.42 ? "#0B0F14" : "#F5F7FA";
}

function createJerseyTexture(kit: KitAppearance): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const baseColor = kit.shirt;
  const ink = contrastInk(baseColor, kit.accent);
  const darkBase = relativeLuminance(baseColor) < 0.35;

  // Base jersey colour
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, w, h);

  // Subtle athletic mesh / jacquard diagonal stripe weave
  ctx.save();
  ctx.strokeStyle = darkBase
    ? "rgba(255,255,255,0.045)"
    : "rgba(11,15,20,0.055)";
  ctx.lineWidth = 6;
  for (let x = -h; x < w + h; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + h * 0.55, h);
    ctx.stroke();
  }
  ctx.restore();

  // Micro horizontal knit grain
  ctx.fillStyle = darkBase ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.025)";
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 1);
  }

  // Soft vertical athletic shading
  const shade = ctx.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, "rgba(255,255,255,0.07)");
  shade.addColorStop(0.55, "rgba(0,0,0,0.0)");
  shade.addColorStop(1, "rgba(0,0,0,0.12)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);

  // Collar trim along top edge & hem trim along bottom edge
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.88;
  ctx.fillRect(0, 0, w, 18);
  ctx.fillRect(0, h - 18, w, 12);
  ctx.globalAlpha = 1;

  // Front half (u ∈ [0, 0.5]): center is u = 0.25.
  // Left chest crest sits at u ≈ 0.315, v ≈ 0.23 so it sits on the upper chest.
  const crestX = w * 0.315;
  const crestY = h * 0.23;
  ctx.save();
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(crestX, crestY - 20);
  ctx.lineTo(crestX + 16, crestY - 14);
  ctx.lineTo(crestX + 14, crestY + 6);
  ctx.lineTo(crestX, crestY + 20);
  ctx.lineTo(crestX - 14, crestY + 6);
  ctx.lineTo(crestX - 16, crestY - 14);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = baseColor;
  ctx.font = "900 14px Sora, Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("JB", crestX, crestY + 1);
  ctx.restore();

  // Subtle small chest number on wearer's right chest (u ≈ 0.185) if numbered
  if (kit.number != null) {
    ctx.save();
    ctx.fillStyle = ink;
    ctx.font = "800 24px Sora, Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(kit.number), w * 0.185, h * 0.235);
    ctx.restore();
  }

  // Back half (u ∈ [0.5, 1.0]): centered at u = 0.75
  const backX = w * 0.75;
  const surname = (kit.name?.trim().split(/\s+/).pop() ?? "").toUpperCase();
  if (surname) {
    ctx.save();
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let size = 36;
    ctx.font = `800 ${size}px Sora, Inter, system-ui, sans-serif`;
    while (ctx.measureText(surname).width > 190 && size > 18) {
      size -= 2;
      ctx.font = `800 ${size}px Sora, Inter, system-ui, sans-serif`;
    }
    ctx.fillText(surname, backX, h * 0.22);
    ctx.restore();
  }

  if (kit.number != null) {
    ctx.save();
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 124px Sora, Inter, system-ui, sans-serif";
    ctx.fillText(String(kit.number), backX, h * 0.48);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 4;
  return tex;
}

function createSockTexture(
  socksHex: string,
  accentHex?: string,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = socksHex;
    ctx.fillRect(0, 0, 16, 128);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    for (let x = 0; x < 16; x += 4) {
      ctx.fillRect(x, 0, 1, 128);
    }
    ctx.fillStyle = accentHex ?? contrastInk(socksHex);
    ctx.fillRect(0, 10, 16, 8);
    ctx.fillRect(0, 24, 16, 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  return tex;
}

/** Creates a soft studio PBR environment + balanced three-point lighting rig. */
export function setupStudioLighting(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
): () => void {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.38;

  const hemi = new THREE.HemisphereLight(0xdbeeff, 0x0e141f, 0.78);
  scene.add(hemi);

  // Warm front-right key light (sculpts facial planes & natural skin shading)
  const key = new THREE.DirectionalLight(0xfff5e8, 1.9);
  key.position.set(2.4, 3.8, 3.2);
  scene.add(key);

  // Cool left fill light (prevents harsh shadows on darker skin tones)
  const fill = new THREE.DirectionalLight(0x9bcaff, 0.85);
  fill.position.set(-2.8, 1.8, 2.6);
  scene.add(fill);

  // Arena neon-green back rim for clean silhouette separation
  const rim = new THREE.DirectionalLight(0x7cff4f, 1.25);
  rim.position.set(-2.6, 2.4, -3.2);
  scene.add(rim);

  return () => {
    scene.environment = null;
    envTex.dispose();
    pmrem.dispose();
  };
}

/** Creates a soft circular contact shadow disc to ground the player on the turntable. */
export function createContactShadow(): {
  mesh: THREE.Mesh;
  dispose: () => void;
} {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, "rgba(0,0,0,0.58)");
    grad.addColorStop(0.55, "rgba(0,0,0,0.22)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  const geo = new THREE.PlaneGeometry(0.95, 0.95);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.008;
  return {
    mesh,
    dispose: () => {
      geo.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}

export async function buildHumanoid(
  config: AvatarConfig,
  kitOverride?: KitAppearance,
): Promise<BuiltHumanoid> {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const gltf = await loadModel(config.gender);
  const root = SkeletonUtils.clone(gltf.scene);

  const morphMeshes: THREE.SkinnedMesh[] = [];
  const kitMeshes: THREE.Object3D[] = [];
  let skeleton: THREE.Skeleton | null = null;
  let glovesObj: THREE.Object3D | null = null;

  const skin = SKIN_TONES.find(s => s.id === config.skin) ?? SKIN_TONES[2];
  const hairColor =
    HAIR_COLORS.find(c => c.id === config.hairColor) ?? HAIR_COLORS[0];
  const presetKit = KITS.find(k => k.id === config.kit) ?? KITS[0];
  const resolvedKit: KitAppearance = kitOverride ?? {
    shirt: presetKit.shirt,
    shorts: presetKit.shorts,
    socks: presetKit.socks,
  };

  const jerseyTex = track(createJerseyTexture(resolvedKit));
  const sockTex = track(
    createSockTexture(resolvedKit.socks, resolvedKit.accent),
  );

  root.traverse(o => {
    const mesh = o as THREE.SkinnedMesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = false;

    if (mesh.isSkinnedMesh) {
      if (!skeleton) skeleton = mesh.skeleton;
      if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
        morphMeshes.push(mesh);
      }
    }

    const mod = (o.userData?.avatarModule as string | undefined) ?? "";
    if (
      mod === "jersey" ||
      mod === "shorts" ||
      mod === "socks" ||
      mod === "boots"
    ) {
      kitMeshes.push(o);
    }
    if (mod === "gloves") {
      glovesObj = o;
      o.visible = Boolean(resolvedKit.goalkeeper) && config.kitOn;
    }

    const origMat = mesh.material as THREE.MeshStandardMaterial;
    if (!origMat) return;
    const mat = track(origMat.clone());
    mesh.material = mat;

    switch (mat.name) {
      case "Skin": {
        mat.color.setRGB(skin.rgb[0], skin.rgb[1], skin.rgb[2]);
        mat.transparent = false;
        mat.depthWrite = true;
        mat.alphaTest = 0;
        mat.roughness = 0.72;
        mat.metalness = 0;
        mat.envMapIntensity = 0.35;
        break;
      }
      case "Eyes": {
        mat.transparent = false;
        mat.depthWrite = true;
        mat.alphaTest = 0;
        mat.roughness = 0.14;
        mat.metalness = 0;
        mat.envMapIntensity = 0.9;
        break;
      }
      case "Eyebrows": {
        mat.color.setRGB(hairColor.rgb[0], hairColor.rgb[1], hairColor.rgb[2]);
        mat.alphaTest = 0.18;
        mat.transparent = false;
        mat.side = THREE.DoubleSide;
        mat.roughness = 0.85;
        break;
      }
      case "Jersey": {
        mat.map = jerseyTex;
        mat.color.set("#ffffff");
        mat.roughness = 0.84;
        mat.metalness = 0;
        mat.envMapIntensity = 0.35;
        mat.needsUpdate = true;
        break;
      }
      case "Shorts": {
        mat.color.set(resolvedKit.shorts);
        mat.roughness = 0.84;
        mat.metalness = 0;
        mat.envMapIntensity = 0.35;
        break;
      }
      case "Socks": {
        mat.map = sockTex;
        mat.color.set("#ffffff");
        mat.roughness = 0.86;
        mat.metalness = 0;
        mat.needsUpdate = true;
        break;
      }
      case "Boots": {
        mat.transparent = false;
        mat.depthWrite = true;
        mat.alphaTest = 0;
        mat.roughness = 0.48;
        mat.metalness = 0.08;
        mat.envMapIntensity = 0.6;
        break;
      }
      case "Gloves": {
        mat.color.set(resolvedKit.accent ?? "#F5F7FA");
        mat.roughness = 0.52;
        mat.metalness = 0.04;
        break;
      }
      default:
        break;
    }
  });

  const headBone = (skeleton as THREE.Skeleton | null)?.bones.find(
    b => b.name.toLowerCase() === "head",
  );

  // Attach modular MPFB2 hair / beard GLBs rigidly to the head bone
  const addHair = async (name: string) => {
    const hg = await loadModel(`hair_${name}`);
    let src: THREE.SkinnedMesh | undefined;
    hg.scene.traverse(o => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) src = o as THREE.SkinnedMesh;
    });
    const headIdx =
      src?.skeleton.bones.findIndex(b => b.name.toLowerCase() === "head") ?? -1;
    if (!src || headIdx < 0 || !headBone) return;

    const g = track(src.geometry.clone());
    g.deleteAttribute("skinIndex");
    g.deleteAttribute("skinWeight");
    const mat = track((src.material as THREE.MeshStandardMaterial).clone());
    mat.color.setRGB(hairColor.rgb[0], hairColor.rgb[1], hairColor.rgb[2]);
    mat.alphaTest = 0.12;
    mat.transparent = false;
    mat.side = THREE.DoubleSide;
    mat.roughness = 0.72;
    const mesh = new THREE.Mesh(g, mat);
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(src.skeleton.boneInverses[headIdx]);
    mesh.frustumCulled = false;
    headBone.add(mesh);
  };

  if (config.hair !== "none") await addHair(config.hair);
  if (config.beard && config.gender === "male") await addHair("Beard");

  const group = new THREE.Group();
  group.add(root);

  // Play KitIdle animation clip (sets natural football stance at t=0 + breathing loop)
  const mixer = new THREE.AnimationMixer(root);
  const clip = gltf.animations[0];
  let clipDuration = 2.0;
  if (clip) {
    clipDuration = clip.duration || 2.0;
    const action = mixer.clipAction(clip);
    action.play();
    mixer.setTime(0);
  }

  const applyDynamic = (next: AvatarConfig) => {
    const muscleVal =
      typeof next.muscle === "number" ? next.muscle : DEFAULT_MUSCLE;
    // Map [0..1] around neutral athletic 0.40 -> MuscleLow / MuscleHigh morph targets
    const muscleLowWeight =
      muscleVal < 0.4 ? Math.min(1.15, ((0.4 - muscleVal) / 0.4) * 1.15) : 0;
    const muscleHighWeight =
      muscleVal > 0.4 ? Math.min(1.2, ((muscleVal - 0.4) / 0.6) * 1.2) : 0;

    for (const m of morphMeshes) {
      const dict = m.morphTargetDictionary;
      const inf = m.morphTargetInfluences;
      if (!dict || !inf) continue;
      if (dict.MuscleLow !== undefined) inf[dict.MuscleLow] = muscleLowWeight;
      if (dict.MuscleHigh !== undefined)
        inf[dict.MuscleHigh] = muscleHighWeight;
      if (dict.Bulk !== undefined) inf[dict.Bulk] = next.bulk;
      if (dict.Belly !== undefined) inf[dict.Belly] = next.belly;
    }

    for (const m of kitMeshes) m.visible = next.kitOn;
    if (glovesObj) {
      glovesObj.visible = Boolean(resolvedKit.goalkeeper) && next.kitOn;
    }

    const widthScale = 1 + (muscleVal - 0.4) * 0.07 + next.bulk * 0.04;
    const heightScale = Math.min(
      HEIGHT_RANGE.max,
      Math.max(HEIGHT_RANGE.min, next.height),
    );
    group.scale.set(
      heightScale * widthScale,
      heightScale,
      heightScale * widthScale,
    );
  };

  applyDynamic(config);

  const idle = (t: number) => {
    if (clip) {
      mixer.setTime(t % clipDuration);
    }
  };

  return {
    group,
    applyDynamic,
    idle,
    dispose: () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
      for (const d of disposables) d.dispose();
    },
  };
}
