"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { type GLTF, GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import {
  type AvatarConfig,
  HAIR_COLORS,
  HEIGHT_RANGE,
  KITS,
  SKIN_TONES,
} from "./avatar-config";

export type AvatarView = "full" | "face";

interface Avatar3DCanvasProps {
  config: AvatarConfig;
  view?: AvatarView;
  autoRotate?: boolean;
  interactive?: boolean;
  className?: string;
  onUnsupported?: () => void;
}

interface BuiltAvatar {
  group: THREE.Group;
  morphMeshes: THREE.SkinnedMesh[];
  kitMeshes: THREE.SkinnedMesh[];
}

interface Engine {
  build: (config: AvatarConfig) => Promise<void>;
  applyDynamic: (config: AvatarConfig) => void;
  setView: (view: AvatarView, autoRotate: boolean) => void;
  dispose: () => void;
}

const MODEL_URL = (name: string) => `/avatars/${name}.glb`;
const loader = new GLTFLoader();
const cache = new Map<string, Promise<GLTF>>();
function loadModel(name: string): Promise<GLTF> {
  let p = cache.get(name);
  if (!p) {
    p = loader.loadAsync(MODEL_URL(name));
    p.catch(() => cache.delete(name));
    cache.set(name, p);
  }
  return p;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Procedural "shape keys": the free base meshes ship without morph targets, so
// belly and overall bulk are computed from the bind-pose vertices.
function addMorphs(geom: THREE.BufferGeometry, minY: number, h: number) {
  const pos = geom.attributes.position;
  const nor = geom.attributes.normal;
  const n = pos.count;
  const belly = new Float32Array(n * 3);
  const bulk = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = nor.getX(i);
    const ny = nor.getY(i);
    const nz = nor.getZ(i);
    const t = (y - minY) / h;
    const w =
      Math.exp(-(((t - 0.575) / 0.085) ** 2)) *
      Math.exp(-((x / (0.115 * h)) ** 2)) *
      Math.max(0, nz);
    const bw = 0.055 * h * w;
    belly[i * 3] = nx * bw * 0.4;
    belly[i * 3 + 1] = ny * bw * 0.2;
    belly[i * 3 + 2] = (nz * 0.6 + 0.4) * bw;
    const bk = smooth(0.84, 0.74, t) * smooth(0, 0.06, t) * 0.02 * h;
    bulk[i * 3] = nx * bk;
    bulk[i * 3 + 1] = ny * bk * 0.3;
    bulk[i * 3 + 2] = nz * bk;
  }
  geom.morphAttributes.position = [
    new THREE.BufferAttribute(belly, 3),
    new THREE.BufferAttribute(bulk, 3),
  ];
  geom.morphTargetsRelative = true;
}

// Kit pieces are thin shells cut from the body mesh by bone + height and
// skinned to the same skeleton, so they follow the pose and the morphs.
function shellFrom(
  body: THREE.SkinnedMesh,
  region: (bone: string, t: number) => boolean,
  offset: number,
  color: string,
  minY: number,
  h: number,
): THREE.SkinnedMesh {
  const g = body.geometry;
  const index = g.index?.array as ArrayLike<number>;
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const uv = g.attributes.uv;
  const si = g.attributes.skinIndex;
  const sw = g.attributes.skinWeight;
  const names = body.skeleton.bones.map(b => b.name);
  const ok = new Uint8Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    let best = 0;
    let bw = -1;
    for (let k = 0; k < 4; k++) {
      const w = sw.getComponent(i, k);
      if (w > bw) {
        bw = w;
        best = si.getComponent(i, k);
      }
    }
    ok[i] = region(names[best] ?? "", (pos.getY(i) - minY) / h) ? 1 : 0;
  }
  const map = new Map<number, number>();
  const verts: number[] = [];
  const tris: number[] = [];
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t];
    const b = index[t + 1];
    const c = index[t + 2];
    if (!(ok[a] && ok[b] && ok[c])) continue;
    for (const v of [a, b, c]) {
      let m = map.get(v);
      if (m === undefined) {
        m = verts.length;
        map.set(v, m);
        verts.push(v);
      }
      tris.push(m);
    }
  }
  const n = verts.length;
  const P = new Float32Array(n * 3);
  const N = new Float32Array(n * 3);
  const U = new Float32Array(n * 2);
  const SI = new Uint16Array(n * 4);
  const SW = new Float32Array(n * 4);
  verts.forEach((v, i) => {
    P[i * 3] = pos.getX(v) + nor.getX(v) * offset;
    P[i * 3 + 1] = pos.getY(v) + nor.getY(v) * offset;
    P[i * 3 + 2] = pos.getZ(v) + nor.getZ(v) * offset;
    N[i * 3] = nor.getX(v);
    N[i * 3 + 1] = nor.getY(v);
    N[i * 3 + 2] = nor.getZ(v);
    U[i * 2] = uv.getX(v);
    U[i * 2 + 1] = uv.getY(v);
    for (let k = 0; k < 4; k++) {
      SI[i * 4 + k] = si.getComponent(v, k);
      SW[i * 4 + k] = sw.getComponent(v, k);
    }
  });
  const ng = new THREE.BufferGeometry();
  ng.setAttribute("position", new THREE.BufferAttribute(P, 3));
  ng.setAttribute("normal", new THREE.BufferAttribute(N, 3));
  ng.setAttribute("uv", new THREE.BufferAttribute(U, 2));
  ng.setAttribute("skinIndex", new THREE.BufferAttribute(SI, 4));
  ng.setAttribute("skinWeight", new THREE.BufferAttribute(SW, 4));
  ng.setIndex(
    new THREE.BufferAttribute(
      n > 65535 ? new Uint32Array(tris) : new Uint16Array(tris),
      1,
    ),
  );
  addMorphs(ng, minY, h);
  const mesh = new THREE.SkinnedMesh(
    ng,
    new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0 }),
  );
  mesh.bind(body.skeleton, body.bindMatrix);
  mesh.frustumCulled = false;
  mesh.updateMorphTargets();
  return mesh;
}

function disposeObject(root: THREE.Object3D) {
  root.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    // Shared model textures stay cached; only free what we created.
    if (mesh.userData.ownGeometry) mesh.geometry.dispose();
    const mat = mesh.material as THREE.Material;
    if (mat?.userData.own) mat.dispose();
  });
}

async function buildAvatar(config: AvatarConfig): Promise<BuiltAvatar> {
  const gltf = await loadModel(config.gender);
  const root = SkeletonUtils.clone(gltf.scene);
  const skinned: THREE.SkinnedMesh[] = [];
  root.traverse(o => {
    if ((o as THREE.SkinnedMesh).isSkinnedMesh)
      skinned.push(o as THREE.SkinnedMesh);
  });
  const body = skinned.find(m => !/eye|brow/i.test(m.name));
  const brows = skinned.find(m => /brow/i.test(m.name));
  if (!body) throw new Error("avatar body mesh not found");

  body.geometry.computeBoundingBox();
  const bb = body.geometry.boundingBox as THREE.Box3;
  const minY = bb.min.y;
  const h = bb.max.y - bb.min.y;
  body.geometry = body.geometry.clone();
  body.userData.ownGeometry = true;
  addMorphs(body.geometry, minY, h);
  body.updateMorphTargets();
  const bodyMat = (body.material as THREE.MeshStandardMaterial).clone();
  bodyMat.userData.own = true;
  const skin = SKIN_TONES.find(s => s.id === config.skin) ?? SKIN_TONES[2];
  bodyMat.color.setRGB(skin.rgb[0], skin.rgb[1], skin.rgb[2]);
  body.material = bodyMat;

  const hairColor =
    HAIR_COLORS.find(c => c.id === config.hairColor) ?? HAIR_COLORS[0];
  if (brows) {
    const m = (brows.material as THREE.MeshStandardMaterial).clone();
    m.userData.own = true;
    m.color.setRGB(hairColor.rgb[0], hairColor.rgb[1], hairColor.rgb[2]);
    m.alphaTest = 0.5;
    m.side = THREE.DoubleSide;
    brows.material = m;
  }

  const bone = (name: string) => body.skeleton.bones.find(b => b.name === name);
  // The base meshes are in a T-pose; lower the arms into a relaxed stance.
  bone("upperarm_l")?.rotateZ(-1.05);
  bone("upperarm_r")?.rotateZ(1.05);
  bone("lowerarm_l")?.rotateZ(-0.12);
  bone("lowerarm_r")?.rotateZ(0.12);
  root.updateMatrixWorld(true);

  const group = new THREE.Group();
  group.add(root);
  const kit = KITS.find(k => k.id === config.kit) ?? KITS[0];
  const off = 0.0065 * (h / 1.8);
  const kitMeshes: THREE.SkinnedMesh[] = [];
  const addShell = (
    region: (b: string, t: number) => boolean,
    color: string,
    o: number,
  ) => {
    const m = shellFrom(body, region, o, color, minY, h);
    m.userData.ownGeometry = true;
    (m.material as THREE.Material).userData.own = true;
    body.parent?.add(m);
    kitMeshes.push(m);
  };
  addShell(
    (b, t) => /upperarm|clavicle/.test(b) || (/spine/.test(b) && t >= 0.52),
    kit.shirt,
    off * 1.1,
  );
  addShell(
    (b, t) =>
      ((/pelvis/.test(b) || /spine_01/.test(b)) && t < 0.6) ||
      (/thigh/.test(b) && t > 0.4),
    kit.shorts,
    off * 1.2,
  );
  addShell(
    (b, t) => /calf/.test(b) || (/thigh/.test(b) && t < 0.3),
    kit.socks,
    off,
  );
  addShell(b => /foot|ball/.test(b), "#15181d", off * 1.2);

  const addHair = async (name: string) => {
    const hg = await loadModel(`hair_${name}`);
    let src: THREE.SkinnedMesh | undefined;
    hg.scene.traverse(o => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) src = o as THREE.SkinnedMesh;
    });
    const head = src?.skeleton.bones.findIndex(b => b.name === "Head") ?? -1;
    if (!src || head < 0) return;
    // The hair meshes were rigged to a head bone with a slightly different
    // rest pose, so they are attached rigidly to the body's Head bone using
    // the hair's own inverse bind matrix instead of re-skinning.
    const g = src.geometry.clone();
    g.deleteAttribute("skinIndex");
    g.deleteAttribute("skinWeight");
    const mat = (src.material as THREE.MeshStandardMaterial).clone();
    mat.color.setRGB(hairColor.rgb[0], hairColor.rgb[1], hairColor.rgb[2]);
    mat.alphaTest = 0.5;
    mat.transparent = false;
    mat.side = THREE.DoubleSide;
    mat.userData.own = true;
    const mesh = new THREE.Mesh(g, mat);
    mesh.userData.ownGeometry = true;
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(src.skeleton.boneInverses[head]);
    mesh.frustumCulled = false;
    bone("Head")?.add(mesh);
  };
  if (config.hair !== "none") await addHair(config.hair);
  if (config.beard && config.gender === "male") await addHair("Beard");

  return { group, morphMeshes: [body, ...kitMeshes], kitMeshes };
}

function createEngine(
  mount: HTMLDivElement,
  opts: { interactive: boolean },
): Engine {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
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

  scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x0b0f14, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(2.5, 4, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x7cff4f, 1.6);
  rim.position.set(-3, 2.5, -3);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0x38bdf8, 0.7);
  fill.position.set(-3, 1, 3);
  scene.add(fill);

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

  const holder = new THREE.Group();
  scene.add(holder);
  let current: BuiltAvatar | null = null;
  let seq = 0;
  let visible = true;

  const resize = () => {
    const w = mount.clientWidth || 1;
    const h = mount.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // Narrow containers (phones) need the camera further back to fit the
    // whole platform; the face view keeps its close-up distance.
    if (camera.position.length() > 3) {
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

  const setView = (view: AvatarView, autoRotate: boolean) => {
    if (view === "face") {
      camera.position.set(0, 1.62, 1.35);
      controls.target.set(0, 1.58, 0);
    } else {
      camera.position.set(0, 1.05, 4.6);
      controls.target.set(0, 0.92, 0);
    }
    controls.autoRotate =
      autoRotate &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    controls.autoRotateSpeed = 1.1;
    controls.update();
  };

  const applyDynamic = (config: AvatarConfig) => {
    if (!current) return;
    for (const m of current.morphMeshes) {
      if (!m.morphTargetInfluences) continue;
      m.morphTargetInfluences[0] = config.belly;
      m.morphTargetInfluences[1] = config.bulk;
    }
    for (const m of current.kitMeshes) m.visible = config.kitOn;
    const w = 1 + config.bulk * 0.05;
    const hgt = Math.min(
      HEIGHT_RANGE.max,
      Math.max(HEIGHT_RANGE.min, config.height),
    );
    current.group.scale.set(w, hgt, w);
  };

  const build = async (config: AvatarConfig) => {
    const mine = ++seq;
    const built = await buildAvatar(config);
    if (mine !== seq) {
      disposeObject(built.group);
      return;
    }
    if (current) {
      holder.remove(current.group);
      disposeObject(current.group);
    }
    holder.add(built.group);
    current = built;
    applyDynamic(config);
  };

  renderer.setAnimationLoop(() => {
    if (!visible) return;
    controls.update();
    renderer.render(scene, camera);
  });

  return {
    build,
    applyDynamic,
    setView,
    dispose: () => {
      seq++;
      renderer.setAnimationLoop(null);
      ro.disconnect();
      io.disconnect();
      controls.dispose();
      if (current) disposeObject(current.group);
      ringGeo.dispose();
      (ring.material as THREE.Material).dispose();
      disc.geometry.dispose();
      (disc.material as THREE.Material).dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

export default function Avatar3DCanvas({
  config,
  view = "full",
  autoRotate = true,
  interactive = true,
  className,
  onUnsupported,
}: Avatar3DCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const configRef = useRef(config);
  configRef.current = config;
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
  ].join("|");

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let engine: Engine;
    try {
      engine = createEngine(mount, { interactive });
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

  // biome-ignore lint/correctness/useExhaustiveDependencies: buildKey summarises the rebuild-only fields of config; interactive recreates the engine
  useEffect(() => {
    engineRef.current
      ?.build(configRef.current)
      .catch(() => unsupportedRef.current?.());
  }, [buildKey, interactive]);

  useEffect(() => {
    engineRef.current?.applyDynamic(config);
  }, [config]);

  useEffect(() => {
    engineRef.current?.setView(view, autoRotate);
  }, [view, autoRotate]);

  return <div ref={mountRef} className={className} aria-hidden="true" />;
}
