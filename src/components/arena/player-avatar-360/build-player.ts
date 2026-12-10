import * as THREE from "three";
import type { PlayerAppearance } from "./appearance";

export interface PlayerKit {
  /** Shirt colour (hex string). */
  shirt: string;
  shorts: string;
  socks: string;
  /** Accent used for stripes, crest and gloves. */
  accent: string;
  goalkeeper: boolean;
  /** Printed on the back of the shirt. */
  name: string;
  number: number | null;
}

export interface PlayerRig {
  group: THREE.Group;
  /** Called every frame with elapsed seconds for the idle animation. */
  idle: (t: number) => void;
  dispose: () => void;
}

const color = (hex: string | number) => new THREE.Color(hex);

function shirtTexture(kit: PlayerKit): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = kit.shirt;
  ctx.fillRect(0, 0, w, h);

  // Soft vertical sheen so the kit reads as fabric, not plastic.
  const sheen = ctx.createLinearGradient(0, 0, w, 0);
  sheen.addColorStop(0, "rgba(255,255,255,0.08)");
  sheen.addColorStop(0.5, "rgba(0,0,0,0.06)");
  sheen.addColorStop(1, "rgba(255,255,255,0.08)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Hem band.
  ctx.fillStyle = kit.accent;
  ctx.globalAlpha = 0.9;
  ctx.fillRect(0, h - 38, w, 14);
  ctx.globalAlpha = 1;

  // Crest on the wearer's left chest (u ≈ 0.07 on a cylinder whose seam is the front).
  const crestX = w * 0.07;
  ctx.fillStyle = kit.accent;
  ctx.beginPath();
  ctx.arc(crestX, 120, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = kit.shirt;
  ctx.font = "800 26px Sora, Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("JB", crestX, 122);

  // Back: u = 0.5.
  const cx = w * 0.5;
  ctx.fillStyle = kit.accent;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const surname = (kit.name.trim().split(/\s+/).pop() ?? "").toUpperCase();
  if (surname) {
    let size = 54;
    ctx.font = `800 ${size}px Sora, Inter, sans-serif`;
    while (ctx.measureText(surname).width > 280 && size > 26) {
      size -= 2;
      ctx.font = `800 ${size}px Sora, Inter, sans-serif`;
    }
    ctx.fillText(surname, cx, 150);
  }
  if (kit.number != null) {
    ctx.font = "900 190px Sora, Inter, sans-serif";
    ctx.fillText(String(kit.number), cx, 340);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function sockTexture(kit: PlayerKit): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 8;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = kit.socks;
    ctx.fillRect(0, 0, 8, 64);
    ctx.fillStyle = kit.accent;
    ctx.fillRect(0, 6, 8, 5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildPlayer(kit: PlayerKit, look: PlayerAppearance): PlayerRig {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };
  const std = (c: string | number, roughness = 0.7, metalness = 0) =>
    track(
      new THREE.MeshStandardMaterial({ color: color(c), roughness, metalness }),
    );
  const mesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    parent: THREE.Object3D,
    x = 0,
    y = 0,
    z = 0,
  ) => {
    track(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const skin = std(look.skin, 0.62);
  const shorts = std(kit.shorts, 0.8);
  const bootMat = std(0x12161c, 0.4, 0.1);
  const soleMat = std(kit.accent, 0.5);
  const hairMat = std(look.hair, 0.85);

  const shirtTex = track(shirtTexture(kit));
  const shirtMat = track(
    new THREE.MeshStandardMaterial({ map: shirtTex, roughness: 0.78 }),
  );
  const sleeveMat = std(kit.shirt, 0.78);
  const sockTex = track(sockTexture(kit));
  const sockMat = track(
    new THREE.MeshStandardMaterial({ map: sockTex, roughness: 0.85 }),
  );

  // ── Torso ──────────────────────────────────────────────────────────
  const torso = mesh(
    new THREE.CylinderGeometry(0.17, 0.145, 0.48, 40, 1, false),
    shirtMat,
    body,
    0,
    1.26,
    0,
  );
  torso.scale.set(1.12, 1, 0.66);
  const chest = mesh(
    new THREE.SphereGeometry(0.17, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    sleeveMat,
    body,
    0,
    1.5,
    0,
  );
  chest.scale.set(1.12, 0.45, 0.66);

  // ── Shorts + legs ──────────────────────────────────────────────────
  const hips = mesh(
    new THREE.CylinderGeometry(0.15, 0.155, 0.12, 32),
    shorts,
    body,
    0,
    0.99,
    0,
  );
  hips.scale.set(1.12, 1, 0.68);

  const legs: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, 0.95, 0);
    body.add(hip);
    legs.push(hip);
    mesh(
      new THREE.CylinderGeometry(0.093, 0.1, 0.27, 24),
      shorts,
      hip,
      0,
      -0.1,
      0,
    );
    mesh(
      new THREE.CylinderGeometry(0.062, 0.056, 0.2, 20),
      skin,
      hip,
      0,
      -0.3,
      0,
    );
    mesh(
      new THREE.CylinderGeometry(0.055, 0.047, 0.4, 20),
      sockMat,
      hip,
      0,
      -0.62,
      0,
    );
    const boot = mesh(
      new THREE.SphereGeometry(1, 20, 14),
      bootMat,
      hip,
      0,
      -0.86,
      0.045,
    );
    boot.scale.set(0.058, 0.052, 0.13);
    const sole = mesh(
      new THREE.BoxGeometry(0.1, 0.014, 0.25),
      soleMat,
      hip,
      0,
      -0.905,
      0.055,
    );
    sole.scale.set(1, 1, 1);
  }

  // ── Arms ───────────────────────────────────────────────────────────
  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.215, 1.46, 0);
    shoulder.rotation.z = side * (kit.goalkeeper ? 0.42 : 0.16);
    body.add(shoulder);
    arms.push(shoulder);
    mesh(new THREE.SphereGeometry(0.072, 20, 14), sleeveMat, shoulder, 0, 0, 0);
    mesh(
      new THREE.CylinderGeometry(0.066, 0.075, 0.17, 20),
      sleeveMat,
      shoulder,
      0,
      -0.08,
      0,
    );
    mesh(
      new THREE.CylinderGeometry(0.046, 0.05, 0.2, 18),
      skin,
      shoulder,
      0,
      -0.26,
      0,
    );
    const fore = new THREE.Group();
    fore.position.set(0, -0.36, 0);
    fore.rotation.x = -0.34;
    shoulder.add(fore);
    mesh(
      new THREE.CylinderGeometry(0.038, 0.045, 0.22, 18),
      skin,
      fore,
      0,
      -0.1,
      0,
    );
    const hand = mesh(
      new THREE.SphereGeometry(1, 16, 12),
      kit.goalkeeper ? std(kit.accent, 0.55) : skin,
      fore,
      0,
      -0.24,
      0,
    );
    const handSize = kit.goalkeeper ? 0.066 : 0.042;
    hand.scale.set(handSize, handSize * 1.15, handSize * 0.85);
  }

  // ── Neck + head ────────────────────────────────────────────────────
  mesh(
    new THREE.CylinderGeometry(0.05, 0.058, 0.09, 16),
    skin,
    body,
    0,
    1.56,
    0,
  );
  const head = new THREE.Group();
  head.position.set(0, 1.7, 0.008);
  body.add(head);
  const skull = mesh(new THREE.SphereGeometry(1, 32, 24), skin, head);
  skull.scale.set(0.118, 0.136, 0.125);
  for (const side of [-1, 1]) {
    const ear = mesh(
      new THREE.SphereGeometry(1, 12, 10),
      skin,
      head,
      side * 0.108,
      -0.005,
      0,
    );
    ear.scale.set(0.014, 0.026, 0.018);
    const eye = mesh(
      new THREE.SphereGeometry(1, 10, 8),
      std(0x15110f, 0.3),
      head,
      side * 0.04,
      0.012,
      0.108,
    );
    eye.scale.set(0.011, 0.014, 0.008);
    const brow = mesh(
      new THREE.BoxGeometry(0.036, 0.007, 0.006),
      hairMat,
      head,
      side * 0.04,
      0.042,
      0.108,
    );
    brow.rotation.z = side * -0.12;
  }
  const mouth = mesh(
    new THREE.TorusGeometry(0.022, 0.0042, 8, 16, Math.PI),
    std(0x6b2f2a, 0.5),
    head,
    0,
    -0.046,
    0.106,
  );
  mouth.rotation.z = Math.PI;

  switch (look.hairStyle) {
    case "short":
    case "long": {
      const cap = mesh(
        new THREE.SphereGeometry(1, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.56),
        hairMat,
        head,
        0,
        0.012,
        -0.004,
      );
      cap.scale.set(0.116, 0.132, 0.124);
      if (look.hairStyle === "long") {
        const back = mesh(
          new THREE.CapsuleGeometry(0.1, 0.16, 8, 16),
          hairMat,
          head,
          0,
          -0.07,
          -0.055,
        );
        back.scale.set(1.0, 1, 0.55);
      }
      break;
    }
    case "buzz": {
      const cap = mesh(
        new THREE.SphereGeometry(1, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.5),
        std(look.hair, 0.95),
        head,
        0,
        0.006,
        -0.002,
      );
      cap.scale.set(0.11, 0.128, 0.118);
      break;
    }
    case "curly": {
      for (let i = 0; i < 16; i += 1) {
        const a = (i / 16) * Math.PI * 2;
        const r = 0.082;
        const curl = mesh(
          new THREE.SphereGeometry(0.036, 12, 10),
          hairMat,
          head,
          Math.cos(a) * r,
          0.105 + (i % 2) * 0.012,
          Math.sin(a) * r * 0.95 - 0.004,
        );
        curl.scale.set(1, 0.9, 1);
      }
      mesh(
        new THREE.SphereGeometry(0.07, 14, 10),
        hairMat,
        head,
        0,
        0.128,
        -0.004,
      );
      break;
    }
    default:
      break;
  }

  body.position.y = 0;

  const idle = (t: number) => {
    const breathe = Math.sin(t * 1.6);
    torso.scale.set(1.12 + breathe * 0.006, 1 + breathe * 0.008, 0.66);
    chest.position.y = 1.5 + breathe * 0.004;
    head.rotation.y = Math.sin(t * 0.7) * 0.08;
    head.rotation.x = Math.sin(t * 0.9 + 1) * 0.02;
    arms[0].rotation.x = Math.sin(t * 1.6) * 0.03;
    arms[1].rotation.x = -Math.sin(t * 1.6) * 0.03;
  };

  return {
    group,
    idle,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
