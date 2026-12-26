import * as THREE from "three";

// A truncated icosahedron has 12 pentagons and 20 hexagons.
// Project each panel and its recessed seam onto the leather sphere.
function panels() {
  const base = new THREE.IcosahedronGeometry(1, 0);
  const positions = base.getAttribute("position");
  const pentagons = new Map<string, THREE.Vector3>();
  const hexagons: THREE.Vector3[] = [];
  for (let i = 0; i < positions.count; i += 3) {
    const center = new THREE.Vector3();
    for (let j = 0; j < 3; j++) {
      const v = new THREE.Vector3().fromBufferAttribute(positions, i + j);
      pentagons.set(v.toArray().join(), v);
      center.add(v);
    }
    hexagons.push(center.normalize());
  }
  base.dispose();
  return [...pentagons.values(), ...hexagons];
}

export function football() {
  const geometry = new THREE.SphereGeometry(1, 80, 56);
  const material = new THREE.ShaderMaterial({
    uniforms: { centers: { value: panels() } },
    vertexShader: `
varying vec3 local;
varying vec3 world;
void main(){
local=position;
world=normalMatrix*normal;
gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`,
    fragmentShader: `
uniform vec3 centers[32];
varying vec3 local;
varying vec3 world;
void main(){
vec3 p=normalize(local);
float best=-1.,second=-1.,green=0.;
for(int i=0;i<32;i++){
float score = dot(p, centers[i]) - (i < 12 ? .012 : 0.);
if(score>best){
second=best;best=score;green = i < 12 ? 1. : 0.;
}else{second=max(second,score);}
}
float gap=best-second;
float groove=smoothstep(.0,.022,gap);
vec3 n=normalize(world);
vec3 light=normalize(vec3(.66,.8,.55));
float key=max(0.,dot(n,light));
float grain=fract(sin(dot(floor(p*220.),vec3(13.13,61.25,43.53)))*4131.);
float spec=pow(max(0.,dot(n,normalize(light+vec3(0.,0.,1.)))),22.);
vec3 dye=mix(vec3(.96,.95,.89),vec3(.014,.093,.058),green);
vec3 color=dye*(.28+.76*key+.06*grain)*(.38+.62*groove);
color+=.34*spec*groove+.12*pow(1.-max(n.z,0.),3.);
color+=.08*smoothstep(.0,.008,gap)*(1.-groove);
gl_FragColor=vec4(color,1.);
#include <colorspace_fragment>
}`,
  });
  return new THREE.Mesh(geometry, material);
}

export function createBall(host: HTMLDivElement) {
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 10);
  camera.position.z = 3.72;
  const ball = football();
  const { geometry, material } = ball;
  scene.add(ball);
  const size = Math.min(
    480,
    Math.ceil(host.clientWidth * Math.min(devicePixelRatio, 2)),
  );
  renderer.setSize(size, size, false);

  renderer.domElement.addEventListener("webglcontextlost", () => {
    renderer.domElement.hidden = true;
  });
  renderer.domElement.addEventListener("webglcontextrestored", () => {
    renderer.domElement.hidden = false;
    request();
  });
  host.appendChild(renderer.domElement);
  let raf = 0;
  let startTime = 0;
  let active = false;
  const resize = new ResizeObserver(() => {
    const nextSize = Math.min(
      480,
      Math.ceil(host.clientWidth * Math.min(devicePixelRatio, 2)),
    );
    if (nextSize && nextSize !== renderer.domElement.width) {
      renderer.setSize(nextSize, nextSize, false);
      if (active) request();
    }
  });
  resize.observe(host);
  function render(now: number) {
    raf = 0;
    const progress = THREE.MathUtils.clamp(
      1 - host.getBoundingClientRect().top / innerHeight,
      0,
      1.3,
    );
    const elapsed = Math.min((now - startTime) / 1550, 1);
    const ease = 1 - (1 - elapsed) ** 3;
    ball.rotation.set(
      0.26 + progress * 1.25,
      progress * 3.2 + ease * 2.7,
      0.3 - progress,
    );
    ball.position.y = 0.065 * Math.sin(progress * 6);
    renderer.render(scene, camera);
    if (elapsed < 1) request();
  }
  function request() {
    if (!raf) raf = requestAnimationFrame(render);
  }
  function stop() {
    active = false;
    cancelAnimationFrame(raf);
    raf = 0;
    window.removeEventListener("scroll", request);
    window.removeEventListener("resize", request);
  }
  return {
    start() {
      if (active) return;
      active = true;
      startTime = performance.now();
      window.addEventListener("scroll", request, { passive: true });
      window.addEventListener("resize", request);
      request();
    },
    stop,
    dispose() {
      stop();
      resize.disconnect();
      renderer.domElement.remove();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
