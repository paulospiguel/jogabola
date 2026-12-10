import { spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import validator from "gltf-validator";
import { Matrix4, Vector3 } from "three";

const stage = process.argv[2];
const rig = JSON.parse(
  await readFile(new URL("../rig.json", import.meta.url), "utf8"),
);
const contract = { id: rig.id, version: rig.version };
const asset = join(stage, "avatar.glb");
const cli = fileURLToPath(
  new URL("../node_modules/.bin/gltf-transform", import.meta.url),
);

function transform(...args) {
  const process = spawnSync(cli, args, { stdio: "inherit" });
  if (process.error || process.status !== 0)
    throw new Error("Falhou a otimização GLB.");
}

transform(
  "resize",
  join(stage, "blender.glb"),
  join(stage, "resized.glb"),
  "--width",
  "2048",
  "--height",
  "2048",
);
transform(
  "dedup",
  join(stage, "resized.glb"),
  asset,
  "--materials",
  "false",
  "--meshes",
  "false",
);

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const document = await io.read(asset);
const root = document.getRoot();
const scene = root.getDefaultScene();
// glTF evaluates joint matrices in world space and ignores skinned mesh transforms.
for (const node of root.listNodes()) {
  const parent = node.getParentNode();
  if (!scene || !parent || !node.getMesh() || !node.getSkin()) continue;
  parent.removeChild(node);
  scene.addChild(node);
  node.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]);
}
await io.write(asset, document);
const bytes = await readFile(asset);
const official = await validator.validateBytes(new Uint8Array(bytes), {
  maxIssues: 60,
});
const errors = official.issues.messages
  .filter(issue => issue.severity === 0)
  .map(({ code, message }) => `${code}: ${message}`);
if (official.issues.numErrors > errors.length)
  errors.push("O validador Khronos encontrou outros erros.");
const warnings = official.issues.messages
  .filter(issue => issue.severity === 1)
  .map(({ code, message }) => `${code}: ${message}`);

const modules = {};
const morphs = new Set();
const materials = new Set();
let triangles = 0;
let primitives = 0;
let canonicalJoints;
const materialByModule = {
  body: "Skin",
  head: "Skin",
  jersey: "Jersey",
  shorts: "Shorts",
  socks: "Socks",
  boots: "Boots",
};
const morphByModule = {
  body: "BodyBuild",
  head: "JawWidth",
  jersey: "BodyBuild",
  shorts: "BodyBuild",
  socks: "BodyBuild",
  boots: "BodyBuild",
};
const vertex = new Vector3();
const deformed = new Vector3();
const influence = new Vector3();
let invalidWeights = 0;
const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const module = node.getExtras().avatarModule;
  if (![...rig.requiredModules, ...rig.optionalModules].includes(module)) {
    errors.push(`Módulo em falta ou desconhecido em ${node.getName()}.`);
  } else {
    modules[module] ??= [];
    modules[module].push(node.getName());
  }
  const skin = node.getSkin();
  const joints = skin?.listJoints() ?? [];
  const bind = skin?.getInverseBindMatrices();
  const identity = new Matrix4();
  const matrices = joints.map((joint, index) =>
    new Matrix4()
      .fromArray(joint.getWorldMatrix())
      .multiply(
        bind ? new Matrix4().fromArray(bind.getElement(index, [])) : identity,
      ),
  );
  const world = new Matrix4().fromArray(node.getWorldMatrix());
  const jointSet = new Set(joints);
  const byName = new Map(joints.map(joint => [joint.getName(), joint]));
  canonicalJoints ??= byName;
  if (
    byName.size !== joints.length ||
    Object.entries(rig.parents).some(([name, parent]) => {
      const joint = byName.get(name);
      const actualParent = joint?.getParentNode();
      return (
        !joint ||
        (parent
          ? actualParent !== byName.get(parent)
          : jointSet.has(actualParent)) ||
        joint !== canonicalJoints.get(name)
      );
    }) ||
    canonicalJoints.size !== byName.size ||
    joints.some(joint => canonicalJoints.get(joint.getName()) !== joint)
  ) {
    errors.push(
      `Hierarquia ou esqueleto comum incompatível em ${node.getName()}.`,
    );
  }
  const targets = mesh.getExtras().targetNames;
  const targetNames = Array.isArray(targets) ? targets : [];
  for (const name of targetNames) morphs.add(name);
  if (
    Object.hasOwn(morphByModule, module) &&
    !targetNames.includes(morphByModule[module])
  ) {
    errors.push(
      `Morph ${morphByModule[module]} em falta em ${node.getName()}.`,
    );
  }
  const expectedMaterial = Object.hasOwn(materialByModule, module)
    ? materialByModule[module]
    : null;
  let hasBaseMaterial = false;
  for (const primitive of mesh.listPrimitives()) {
    primitives++;
    const positions = primitive.getAttribute("POSITION");
    const count =
      primitive.getIndices()?.getCount() ?? positions?.getCount() ?? 0;
    if (primitive.getMode() !== 4 || !count || count % 3) {
      errors.push(`Topologia triangular inválida em ${node.getName()}.`);
      continue;
    }
    triangles += count / 3;
    const material = primitive.getMaterial();
    if (material) materials.add(material.getName());
    if (expectedMaterial) {
      const materialName = material?.getName();
      hasBaseMaterial ||= materialName === expectedMaterial;
      const matches =
        materialName === expectedMaterial ||
        materialName === `${expectedMaterial}Trim`;
      if (!matches || material?.getExtension("KHR_materials_unlit")) {
        errors.push(
          `Material PBR ${expectedMaterial} incompatível em ${node.getName()}.`,
        );
      }
    }
    if (
      !positions ||
      !primitive.getAttribute("NORMAL") ||
      !primitive.getAttribute("TEXCOORD_0") ||
      !material
    ) {
      errors.push(
        `Atributos de geometria, UV ou material em falta em ${node.getName()}.`,
      );
      continue;
    }
    const weights = primitive.getAttribute("WEIGHTS_0");
    const indices = primitive.getAttribute("JOINTS_0");
    if (!weights || !indices)
      errors.push(`Pesos de pele em falta em ${node.getName()}.`);
    for (let index = 0; index < positions.getCount(); index++) {
      vertex.fromArray(positions.getElement(index, []));
      const amounts = weights?.getElement(index, []);
      const jointIndices = indices?.getElement(index, []);
      if (amounts && jointIndices && joints.length) {
        deformed.set(0, 0, 0);
        let sum = 0;
        for (let slot = 0; slot < amounts.length; slot++) {
          const weight = amounts[slot];
          const matrix = matrices[jointIndices[slot]];
          if (!weight || !matrix) continue;
          deformed.addScaledVector(
            influence.copy(vertex).applyMatrix4(matrix),
            weight,
          );
          sum += weight;
        }
        if (Math.abs(sum - 1) > 0.015) invalidWeights++;
      } else {
        deformed.copy(vertex).applyMatrix4(world);
      }
      [deformed.x, deformed.y, deformed.z].forEach((value, axis) => {
        bounds[axis] = Math.min(bounds[axis], value);
        bounds[axis + 3] = Math.max(bounds[axis + 3], value);
      });
    }
  }
  if (expectedMaterial && !hasBaseMaterial) {
    errors.push(`Slot ${expectedMaterial} em falta em ${node.getName()}.`);
  }
}

if (invalidWeights)
  errors.push(`Pesos sem normalização em ${invalidWeights} vértices.`);
for (const name of rig.requiredModules)
  if (!modules[name]) errors.push(`Módulo obrigatório em falta: ${name}.`);
for (const name of rig.customMaterials)
  if (!materials.has(name))
    errors.push(`Material personalizável em falta: ${name}.`);
const [, minY, , , maxY] = bounds;
const { heightMeters } = JSON.parse(
  await readFile(join(stage, "blender.json"), "utf8"),
);
if (
  !Number.isFinite(minY) ||
  Math.abs(minY) > 0.02 ||
  Math.abs(maxY - minY - heightMeters) > 0.025
) {
  errors.push("A altura ou distância ao chão está fora do contrato.");
}
const textures = root
  .listTextures()
  .map(texture => ({ name: texture.getName(), size: texture.getSize() }));
if (textures.some(({ size }) => !size || Math.max(...size) > 2048))
  errors.push("Textura ilegível ou acima de 2048 px.");
if (triangles < 20_000 || triangles > 40_000)
  warnings.push("Fora do intervalo desejado de 20 000–40 000 triângulos.");
if (bytes.length > 3_000_000) warnings.push("GLB acima de 3 MB.");
const animations = root.listAnimations().map(animation => animation.getName());
const report = {
  schemaVersion: 1,
  rig: contract,
  errors,
  warnings,
  triangles,
  primitives,
  bytes: bytes.length,
  joints: canonicalJoints?.size ?? 0,
  textures,
  materials: [...materials].sort(),
  modules,
  bounds,
  morphs: [...morphs].sort(),
  animations,
  khronos: official.issues,
  manualReview: ["anatomy", "deformation", "modular-fit", "mobile-device"],
};
await writeFile(
  join(stage, "quality.json"),
  `${JSON.stringify(report, null, 2)}\n`,
);
