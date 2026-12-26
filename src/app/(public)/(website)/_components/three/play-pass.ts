import * as THREE from "three";
import { football } from "./render-ball";

// Use a small transparent surface for the moving ball, never a full-screen renderer.
export function playPass(
  host: HTMLElement,
  path: SVGPathElement,
  height: number,
) {
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 10);
  const scene = new THREE.Scene();
  const ball = football();
  scene.add(ball);
  const canvas = renderer.domElement;
  renderer.setSize(96, 96, false);
  canvas.className = "pass-ball";
  host.append(canvas);
  const length = path.getTotalLength();
  const trail = path.ownerSVGElement?.querySelector("mask path");
  const start = performance.now();
  let raf = 0,
    finished = false;
  function dispose() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(raf);
    canvas.remove();
    trail?.removeAttribute("stroke-dashoffset");
    ball.material.dispose();
    ball.geometry.dispose();
    renderer.dispose();
  }
  function paint(now: number) {
    const t = THREE.MathUtils.clamp((now - start) / 1550, 0, 1);
    if (t === 1) {
      dispose();
      return;
    }
    const travel = 1 - (1 - t) ** 1.55;
    trail?.setAttribute("stroke-dashoffset", String(1 - travel));
    const point = path.getPointAtLength(length * travel);
    const lift = 4 * travel * (1 - travel);
    camera.position.z = 5.1 - 1.42 * lift;
    ball.rotation.set(0.3 + travel * 1.6, (travel * length) / 13, -0.25);
    canvas.style.left = `${(point.x / 390) * 100}%`;
    canvas.style.top = `${(point.y / height) * 100}%`;
    canvas.style.transform = `translate(-50%,${-50 - lift * 42}%)`;
    canvas.style.filter = `drop-shadow(0 ${2 + 13 * lift}px ${2 + 3 * lift}px #00190880)`;
    canvas.style.opacity = String(Math.min(t * 9, 1, (1 - t) * 7));
    renderer.render(scene, camera);
    raf = requestAnimationFrame(paint);
  }
  raf = requestAnimationFrame(paint);
  return dispose;
}
