import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  AnimationMixer,
  type Material,
  Mesh,
  MeshStandardMaterial,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { jerseyTexture } from "./jersey";

export interface Look {
  jersey: string;
  shorts: string;
  trim: string;
  socks: string;
  skin: string;
  hair: boolean;
  name: string;
  number: string;
  body: number;
  jaw: number;
  badge: HTMLImageElement | null;
}

export function Avatar({
  url,
  look,
  animate,
  onReady,
}: {
  url: string;
  look: Look;
  animate: boolean;
  onReady: () => void;
}) {
  const invalidate = useThree(state => state.invalidate);
  const gltf = useLoader(GLTFLoader, url);
  const { scene, materials } = useMemo(() => {
    const scene = clone(gltf.scene);
    const materials: Material[] = [];
    scene.traverse(node => {
      if (!(node instanceof Mesh)) return;
      const copy = (material: Material) => {
        const cloned = material.clone();
        materials.push(cloned);
        return cloned;
      };
      node.material = Array.isArray(node.material)
        ? node.material.map(copy)
        : copy(node.material);
      node.frustumCulled = false;
    });
    return { scene, materials };
  }, [gltf.scene]);
  const mixer = useMemo(() => new AnimationMixer(scene), [scene]);
  useEffect(() => {
    const clip = gltf.animations[0];
    if (clip) {
      mixer.clipAction(clip).play();
      mixer.setTime(0);
    }
    onReady();
    invalidate();
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
      for (const material of materials) material.dispose();
    };
  }, [gltf.animations, invalidate, materials, mixer, onReady, scene]);

  const {
    jersey,
    name,
    number,
    badge,
    shorts,
    socks,
    skin,
    body,
    jaw,
    hair,
    trim,
  } = look;
  useEffect(() => {
    const texture = jerseyTexture(jersey, name, number, badge);
    for (const material of materials) {
      if (
        !(material instanceof MeshStandardMaterial) ||
        material.name !== "Jersey"
      )
        continue;
      material.map = texture;
      material.color.set("#ffffff");
      material.needsUpdate = true;
    }
    invalidate();
    return () => {
      texture.dispose();
    };
  }, [jersey, name, number, badge, invalidate, materials]);
  useEffect(() => {
    const colors = new Map([
      ["Shorts", shorts],
      ["Socks", socks],
      ["Skin", skin],
    ]);
    for (const material of materials) {
      const color = material.name.endsWith("Trim")
        ? trim
        : colors.get(material.name);
      if (color && material instanceof MeshStandardMaterial)
        material.color.set(color);
    }
    scene.traverse(node => {
      if (node.userData.avatarModule === "hair") node.visible = hair;
      if (
        !(node instanceof Mesh) ||
        !node.morphTargetDictionary ||
        !node.morphTargetInfluences
      )
        return;
      const { BodyBuild, JawWidth } = node.morphTargetDictionary;
      if (BodyBuild !== undefined) node.morphTargetInfluences[BodyBuild] = body;
      if (JawWidth !== undefined) node.morphTargetInfluences[JawWidth] = jaw;
    });
    invalidate();
  }, [
    shorts,
    socks,
    skin,
    body,
    jaw,
    hair,
    trim,
    invalidate,
    materials,
    scene,
  ]);
  useFrame((_, delta) => {
    if (animate) mixer.update(Math.min(delta, 0.05));
  });
  return <primitive object={scene} />;
}

export function CameraControls({
  auto,
  view,
}: {
  auto: boolean;
  view: { angle: number };
}) {
  const { camera, gl, invalidate } = useThree();
  const controls = useMemo(() => {
    const instance = new OrbitControls(camera);
    instance.enableDamping = true;
    instance.enablePan = false;
    instance.minDistance = 1.65;
    instance.maxDistance = 6;
    instance.maxPolarAngle = Math.PI * 0.54;
    instance.autoRotateSpeed = 0.85;
    return instance;
  }, [camera]);
  useEffect(() => {
    controls.connect(gl.domElement);
    const changed = () => invalidate();
    controls.addEventListener("change", changed);
    return () => {
      controls.removeEventListener("change", changed);
      controls.dispose();
    };
  }, [controls, gl, invalidate]);
  useEffect(() => {
    const { angle } = view;
    camera.position.set(Math.sin(angle) * 3.65, 1.28, Math.cos(angle) * 3.65);
    controls.target.set(0, 0.92, 0);
    controls.update();
    invalidate();
  }, [camera, controls, view, invalidate]);
  useFrame((_, delta) => {
    controls.autoRotate = auto;
    controls.update(delta);
  });
  return null;
}
