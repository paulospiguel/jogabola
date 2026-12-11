"""Build realistic MPFB2 football player GLBs (male, female, hair, beard) for JogaBola."""
import importlib
import json
import math
import os
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Quaternion, Vector


def mpfb_import(mod_suffix, attr):
    for name in list(sys.modules):
        if name.endswith(mod_suffix):
            return getattr(importlib.import_module(name), attr)
    raise RuntimeError(f"MPFB module not loaded: {mod_suffix}")


HumanService = mpfb_import("mpfb.services.humanservice", "HumanService")
TargetService = mpfb_import("mpfb.services.targetservice", "TargetService")
AssetService = mpfb_import("mpfb.services.assetservice", "AssetService")
ObjectService = mpfb_import("mpfb.services.objectservice", "ObjectService")
ClothesService = mpfb_import("mpfb.services.clothesservice", "ClothesService")
MaterialService = mpfb_import("mpfb.services.materialservice", "MaterialService")
HumanObjectProperties = mpfb_import("mpfb.entities.objectproperties", "HumanObjectProperties")
Mhclo = mpfb_import("mpfb.entities.clothes.mhclo", "Mhclo")


ROOT = Path(__file__).resolve().parents[4]
OUT_DIR = ROOT / "public" / "avatars"
WORK_DIR = Path(__file__).resolve().parents[1] / ".work" / "mpfb_build"


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.render.fps = 30
    scene.frame_start = 1
    scene.frame_end = 61


def find_target(stem):
    return TargetService.target_full_path(stem)


def eval_coords(obj):
    kb = obj.shape_key_add(name="_tmp_eval", from_mix=True)
    coords = [p.co.copy() for p in kb.data]
    obj.shape_key_remove(kb)
    return coords


def set_macro(human, **overrides):
    for k, v in overrides.items():
        HumanObjectProperties.set_value(k, v, entity_reference=human)
    TargetService.reapply_macro_details(human)
    bpy.context.view_layer.update()


def record_target_states(human, gender_str):
    """Evaluate real anatomical MPFB2 morph states and return Basis + 4 state coordinate arrays."""
    # Ensure clean neutral basis
    set_macro(human, gender=1.0 if gender_str == "male" else 0.0, age=0.5, muscle=0.5, weight=0.5, height=0.5, proportions=0.5)
    basis = eval_coords(human)

    # 1. MuscleLow (lean/slim)
    set_macro(human, muscle=0.0)
    muscle_low = eval_coords(human)

    # 2. MuscleHigh (athletic muscular + subtle V-taper)
    set_macro(human, muscle=1.0)
    vshape_path = find_target("torso-vshape-incr")
    vshape_name = None
    if vshape_path:
        TargetService.load_target(human, vshape_path, weight=0.28, name="tmp_vshape")
        vshape_name = "tmp_vshape"
    bpy.context.view_layer.update()
    muscle_high = eval_coords(human)
    if vshape_name and human.data.shape_keys and vshape_name in human.data.shape_keys.key_blocks:
        human.shape_key_remove(human.data.shape_keys.key_blocks[vshape_name])

    # 3. Bulk (higher overall body weight/mass)
    set_macro(human, muscle=0.5, weight=1.0)
    bulk = eval_coords(human)

    # 4. Belly (abdominal circumference)
    set_macro(human, muscle=0.5, weight=0.5)
    belly_targets = []
    for stem, w in (("stomach-pregnant-incr", 0.55), ("measure-waist-circ-incr", 0.35)):
        p = find_target(stem)
        if p:
            tname = f"tmp_{stem}"
            TargetService.load_target(human, p, weight=w, name=tname)
            belly_targets.append(tname)
    bpy.context.view_layer.update()
    belly = eval_coords(human)
    for tname in belly_targets:
        if human.data.shape_keys and tname in human.data.shape_keys.key_blocks:
            human.shape_key_remove(human.data.shape_keys.key_blocks[tname])

    # Restore neutral state
    set_macro(human, muscle=0.5, weight=0.5)
    return {
        "Basis": basis,
        "MuscleLow": muscle_low,
        "MuscleHigh": muscle_high,
        "Bulk": bulk,
        "Belly": belly,
    }


def apply_coords_as_shapekeys(obj, states, basis_key="Basis"):
    """Replace all shape keys on obj with Basis + MuscleLow, MuscleHigh, Bulk, Belly."""
    if obj.data.shape_keys:
        for kb in list(obj.data.shape_keys.key_blocks):
            obj.shape_key_remove(kb)

    basis_coords = states[basis_key]
    for i, v in enumerate(obj.data.vertices):
        v.co = basis_coords[i]
    obj.data.update()

    obj.shape_key_add(name="Basis", from_mix=False)
    for key_name in ("MuscleLow", "MuscleHigh", "Bulk", "Belly"):
        sk = obj.shape_key_add(name=key_name, from_mix=False)
        coords = states[key_name]
        for i, co in enumerate(coords):
            sk.data[i].co = co
        sk.value = 0.0


def fit_clothes_states(clothes, human, mhclo_path, gender_str):
    """Use MPFB2's exact mhclo solver to compute clothing coordinates across all 5 states."""
    mhclo = Mhclo()
    mhclo.load(mhclo_path)
    mhclo.clothes = clothes

    def capture_fit():
        # Temporarily clear shape keys on clothes before refit
        if clothes.data.shape_keys:
            for kb in list(clothes.data.shape_keys.key_blocks):
                clothes.shape_key_remove(kb)
        ClothesService.fit_clothes_to_human(clothes, human, mhclo, set_parent=False)
        bpy.context.view_layer.update()
        return [v.co.copy() for v in clothes.data.vertices]

    # Basis
    set_macro(human, gender=1.0 if gender_str == "male" else 0.0, age=0.5, muscle=0.5, weight=0.5, height=0.5, proportions=0.5)
    basis = capture_fit()

    # MuscleLow
    set_macro(human, muscle=0.0)
    muscle_low = capture_fit()

    # MuscleHigh
    set_macro(human, muscle=1.0)
    vshape_path = find_target("torso-vshape-incr")
    if vshape_path:
        TargetService.load_target(human, vshape_path, weight=0.28, name="tmp_vshape")
    bpy.context.view_layer.update()
    muscle_high = capture_fit()
    if human.data.shape_keys and "tmp_vshape" in human.data.shape_keys.key_blocks:
        human.shape_key_remove(human.data.shape_keys.key_blocks["tmp_vshape"])

    # Bulk
    set_macro(human, muscle=0.5, weight=1.0)
    bulk = capture_fit()

    # Belly
    set_macro(human, muscle=0.5, weight=0.5)
    belly_targets = []
    for stem, w in (("stomach-pregnant-incr", 0.55), ("measure-waist-circ-incr", 0.35)):
        p = find_target(stem)
        if p:
            tname = f"tmp_{stem}"
            TargetService.load_target(human, p, weight=w, name=tname)
            belly_targets.append(tname)
    bpy.context.view_layer.update()
    belly = capture_fit()
    for tname in belly_targets:
        if human.data.shape_keys and tname in human.data.shape_keys.key_blocks:
            human.shape_key_remove(human.data.shape_keys.key_blocks[tname])

    # Restore neutral
    set_macro(human, muscle=0.5, weight=0.5)
    apply_coords_as_shapekeys(clothes, {
        "Basis": basis,
        "MuscleLow": muscle_low,
        "MuscleHigh": muscle_high,
        "Bulk": bulk,
        "Belly": belly,
    })


def strip_helper_geometry(human):
    """Remove all non-body helper vertices from human while keeping shape keys & vertex groups."""
    body_vg = human.vertex_groups.get("body")
    if not body_vg:
        return
    body_idx = body_vg.index
    keep_mask = [any(g.group == body_idx for g in v.groups) for v in human.data.vertices]

    # Record shape key positions per kept vertex before deleting in bmesh
    sk_blocks = []
    if human.data.shape_keys:
        for kb in human.data.shape_keys.key_blocks:
            sk_blocks.append((kb.name, [kb.data[i].co.copy() for i, keep in enumerate(keep_mask) if keep]))
        for kb in list(human.data.shape_keys.key_blocks):
            human.shape_key_remove(kb)

    bm = bmesh.new()
    bm.from_mesh(human.data)
    bm.verts.ensure_lookup_table()
    to_del = [v for i, v in enumerate(bm.verts) if not keep_mask[i]]
    bmesh.ops.delete(bm, geom=to_del, context="VERTS")
    bm.to_mesh(human.data)
    bm.free()
    human.data.update()

    # Remove the MASK modifier since helper verts are physically removed
    for mod in list(human.modifiers):
        if mod.type == "MASK":
            human.modifiers.remove(mod)

    if sk_blocks:
        for name, coords in sk_blocks:
            sk = human.shape_key_add(name=name, from_mix=False)
            for i, co in enumerate(coords):
                sk.data[i].co = co
            sk.value = 0.0


def trim_boots_above_z(boots, max_z=0.128, inflate=0.0065):
    """Trim ankle sock from shoes05 and inflate shoe shell slightly so toes stay hidden."""
    keep_mask = [v.co.z <= max_z for v in boots.data.vertices]
    sk_blocks = []
    if boots.data.shape_keys:
        for kb in boots.data.shape_keys.key_blocks:
            sk_blocks.append((
                kb.name,
                [
                    kb.data[i].co.copy() + boots.data.vertices[i].normal * inflate
                    for i, keep in enumerate(keep_mask)
                    if keep
                ],
            ))
        for kb in list(boots.data.shape_keys.key_blocks):
            boots.shape_key_remove(kb)

    bm = bmesh.new()
    bm.from_mesh(boots.data)
    bm.verts.ensure_lookup_table()
    to_del = [v for i, v in enumerate(bm.verts) if not keep_mask[i]]
    bmesh.ops.delete(bm, geom=to_del, context="VERTS")
    bm.to_mesh(boots.data)
    bm.free()
    boots.data.update()

    if sk_blocks:
        for name, coords in sk_blocks:
            sk = boots.shape_key_add(name=name, from_mix=False)
            for i, co in enumerate(coords):
                sk.data[i].co = co
            sk.value = 0.0


def project_jersey_uvs(jersey):
    """Replace jersey UVs with clean front/back planar coordinates for crest, name, and number."""
    mesh = jersey.data
    while len(mesh.uv_layers) > 0:
        mesh.uv_layers.remove(mesh.uv_layers[0])
    uv_layer = mesh.uv_layers.new(name="UVMap")

    zs = [v.co.z for v in mesh.vertices]
    min_z, max_z = min(zs), max(zs)
    torso_verts = [v for v in mesh.vertices if abs(v.co.x) < 0.23 and v.co.z < max_z - 0.03]
    half_w = max(abs(v.co.x) for v in torso_verts) if torso_verts else 0.19
    span_z = max(0.01, max_z - min_z)

    for poly in mesh.polygons:
        is_sleeve = any(abs(mesh.vertices[vi].co.x) > half_w * 0.98 for vi in poly.vertices)
        # In MPFB2 coordinates, -Y is front (camera faces -Y), +Y is back
        is_front = poly.normal.y <= 0.05
        for loop_idx in poly.loop_indices:
            vi = mesh.loops[loop_idx].vertex_index
            co = mesh.vertices[vi].co
            if is_sleeve:
                uv_layer.data[loop_idx].uv = (0.04, 0.5)
            else:
                v_coord = max(0.0, min(1.0, (co.z - min_z) / span_z))
                nx = max(-1.0, min(1.0, co.x / half_w))
                if is_front:
                    # Front half: -Y faces camera -> +nx is viewer's right (left chest crest)
                    uv_layer.data[loop_idx].uv = (0.25 + nx * 0.21, v_coord)
                else:
                    # Back half: +Y faces camera -> -nx puts left-to-right text properly
                    uv_layer.data[loop_idx].uv = (0.75 - nx * 0.21, v_coord)
    mesh.update()


def make_simple_material(name, base_color=(0.8, 0.8, 0.8, 1.0), roughness=0.84, metalness=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = base_color
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metalness
    return mat


def build_shell_garment(human, name, rig, z_min, z_max, face_extra_pred, offset_fn, mat, bisect_cuts=True, sock_uv=False):
    """Build a razor-clean, weight-transferred 3D garment shell around human with shape key tracking."""
    mesh_src = human.data
    margin = 0.075 if bisect_cuts else 0.0
    keep_faces = [
        f for f in mesh_src.polygons
        if any((z_min - margin) <= mesh_src.vertices[vi].co.z <= (z_max + margin) for vi in f.vertices)
        and face_extra_pred(mesh_src, f)
    ]
    if not keep_faces:
        raise RuntimeError(f"No faces matched for {name}")

    used_verts = sorted({vi for f in keep_faces for vi in f.vertices})
    remap = {src: idx for idx, src in enumerate(used_verts)}

    basis_coords = []
    for src in used_verts:
        co = mesh_src.vertices[src].co.copy()
        no = mesh_src.vertices[src].normal
        basis_coords.append(offset_fn(co, no))

    new_mesh = bpy.data.meshes.new(name)
    new_mesh.from_pydata(
        basis_coords,
        [],
        [[remap[vi] for vi in f.vertices] for f in keep_faces],
    )
    new_mesh.materials.append(mat)

    obj = bpy.data.objects.new(name, new_mesh)
    bpy.context.collection.objects.link(obj)

    for vg in human.vertex_groups:
        obj.vertex_groups.new(name=vg.name)
    for new_vi, src_vi in enumerate(used_verts):
        for g in mesh_src.vertices[src_vi].groups:
            vg_name = human.vertex_groups[g.group].name
            obj.vertex_groups[vg_name].add([new_vi], g.weight, "REPLACE")

    if bisect_cuts:
        bm = bmesh.new()
        bm.from_mesh(new_mesh)
        bm.verts.layers.deform.verify()
        for cut_z, normal_z in ((z_min, -1.0), (z_max, 1.0)):
            bmesh.ops.bisect_plane(
                bm,
                geom=[*bm.verts, *bm.edges, *bm.faces],
                dist=0.00005,
                plane_co=Vector((0.0, 0.0, cut_z)),
                plane_no=Vector((0.0, 0.0, normal_z)),
                clear_outer=True,
            )
        deform = bm.verts.layers.deform.active
        for v in bm.verts:
            w = v[deform]
            tot = sum(w.values())
            if tot > 0:
                for k in list(w.keys()):
                    w[k] /= tot
        bm.to_mesh(new_mesh)
        bm.free()

    for poly in new_mesh.polygons:
        poly.use_smooth = True

    if sock_uv:
        uv_layer = new_mesh.uv_layers.new(name="UVMap")
        zs = [v.co.z for v in new_mesh.vertices]
        min_z, max_z = min(zs), max(zs)
        span_z = max(0.01, max_z - min_z)
        for poly in new_mesh.polygons:
            for li in poly.loop_indices:
                vi = new_mesh.loops[li].vertex_index
                co = new_mesh.vertices[vi].co
                u = (math.atan2(co.y, co.x) / math.tau) + 0.5
                v = 1.0 - max(0.0, min(1.0, (co.z - min_z) / span_z))
                uv_layer.data[li].uv = (u, v)

    from mathutils.bvhtree import BVHTree
    bm_src = bmesh.new()
    bm_src.from_mesh(mesh_src)
    bvh = BVHTree.FromBMesh(bm_src)
    bm_src.verts.ensure_lookup_table()
    bm_src.faces.ensure_lookup_table()

    nearest_vert_for_v = []
    for v in new_mesh.vertices:
        _, _, face_idx, _ = bvh.find_nearest(v.co)
        if face_idx is not None:
            face = bm_src.faces[face_idx]
            best_v = min(face.verts, key=lambda bv: (bv.co - v.co).length_squared)
            nearest_vert_for_v.append(best_v.index)
        else:
            nearest_vert_for_v.append(0)
    bm_src.free()

    obj.shape_key_add(name="Basis", from_mix=False)
    basis_src = mesh_src.shape_keys.key_blocks["Basis"].data
    for kb in human.data.shape_keys.key_blocks:
        if kb.name == "Basis":
            continue
        sk = obj.shape_key_add(name=kb.name, from_mix=False)
        for i, v in enumerate(new_mesh.vertices):
            src_i = nearest_vert_for_v[i]
            delta = kb.data[src_i].co - basis_src[src_i].co
            sk.data[i].co = v.co + delta
        sk.value = 0.0

    mod = obj.modifiers.new("Armature", "ARMATURE")
    mod.object = rig
    obj.parent = rig
    return obj


def bone_world(rig, name):
    return rig.matrix_world @ rig.data.bones[name].head_local


def build_shorts(human, rig):
    pelvis_z = bone_world(rig, "pelvis").z
    thigh_l = bone_world(rig, "thigh_l")
    knee_z = bone_world(rig, "calf_l").z
    hem_z = thigh_l.z + 0.54 * (knee_z - thigh_l.z)
    waist_z = pelvis_z + 0.125
    leg_center_x = abs(thigh_l.x)

    def pred(mesh, poly):
        pts = [mesh.vertices[vi].co for vi in poly.vertices]
        c = sum(pts, Vector()) / len(pts)
        return abs(c.x) <= 0.25

    def offset_fn(co, no):
        out = co + no * 0.011
        if co.z < thigh_l.z + 0.02:
            t_leg = max(0.0, min(1.0, (thigh_l.z + 0.02 - co.z) / max(0.05, thigh_l.z + 0.02 - hem_z)))
            cx = leg_center_x if co.x >= 0 else -leg_center_x
            radial = Vector((co.x - cx, co.y - thigh_l.y, 0.0))
            if radial.length > 0.001:
                radial.normalize()
                out += radial * (0.014 * t_leg)
        return out

    mat = make_simple_material("Shorts", (0.06, 0.07, 0.09, 1.0), roughness=0.84)
    obj = build_shell_garment(human, "shorts", rig, hem_z, waist_z, pred, offset_fn, mat, bisect_cuts=True)
    obj["avatarModule"] = "shorts"
    return obj


def build_socks(human, rig):
    knee_z = bone_world(rig, "calf_l").z
    foot_z = bone_world(rig, "foot_l").z
    top_z = knee_z - 0.048
    bot_z = foot_z + 0.005

    def pred(mesh, poly):
        return True

    def offset_fn(co, no):
        return co + no * 0.0055

    mat = make_simple_material("Socks", (0.12, 0.14, 0.18, 1.0), roughness=0.86)
    obj = build_shell_garment(human, "socks", rig, bot_z, top_z, pred, offset_fn, mat, bisect_cuts=True, sock_uv=True)
    obj["avatarModule"] = "socks"
    return obj


def build_gloves(human, rig):
    hand_bones = {
        "hand_l", "hand_r",
        "index_01_l", "index_02_l", "index_03_l",
        "middle_01_l", "middle_02_l", "middle_03_l",
        "pinky_01_l", "pinky_02_l", "pinky_03_l",
        "ring_01_l", "ring_02_l", "ring_03_l",
        "thumb_01_l", "thumb_02_l", "thumb_03_l",
        "index_01_r", "index_02_r", "index_03_r",
        "middle_01_r", "middle_02_r", "middle_03_r",
        "pinky_01_r", "pinky_02_r", "pinky_03_r",
        "ring_01_r", "ring_02_r", "ring_03_r",
        "thumb_01_r", "thumb_02_r", "thumb_03_r",
    }
    bone_names = {b.name for b in rig.data.bones}
    all_bone_vgs = {human.vertex_groups[b].index for b in bone_names if b in human.vertex_groups}
    vg_indices = {human.vertex_groups[b].index for b in hand_bones if b in human.vertex_groups}

    def pred(mesh, poly):
        for vi in poly.vertices:
            bgroups = [g for g in mesh.vertices[vi].groups if g.group in all_bone_vgs]
            best_g = max(bgroups, key=lambda g: g.weight, default=None)
            if not best_g or best_g.group not in vg_indices:
                return False
        return True

    def offset_fn(co, no):
        return co + no * 0.004

    mat = make_simple_material("Gloves", (0.94, 0.96, 0.98, 1.0), roughness=0.52)
    obj = build_shell_garment(human, "gloves", rig, -1.0, 3.0, pred, offset_fn, mat, bisect_cuts=False)
    obj["avatarModule"] = "gloves"
    return obj


def make_opaque_material(mat):
    """Disconnect Alpha links on opaque materials so glTF exports alphaMode OPAQUE."""
    mat.blend_method = "OPAQUE"
    if not mat.node_tree:
        return
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf and "Alpha" in bsdf.inputs:
        for link in list(bsdf.inputs["Alpha"].links):
            mat.node_tree.links.remove(link)
        bsdf.inputs["Alpha"].default_value = 1.0


def tune_skin_material(human):
    mat = human.data.materials[0]
    mat.name = "Skin"
    make_opaque_material(mat)
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Roughness"].default_value = 0.72
        if "Metallic" in bsdf.inputs:
            bsdf.inputs["Metallic"].default_value = 0.0
        if "Specular IOR Level" in bsdf.inputs:
            bsdf.inputs["Specular IOR Level"].default_value = 0.35
    for n in nodes:
        if n.type == "BUMP":
            n.inputs["Strength"].default_value = 0.15


def tune_eyes_and_brows(eyes, brows):
    emat = eyes.data.materials[0]
    emat.name = "Eyes"
    make_opaque_material(emat)
    bsdf = emat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Roughness"].default_value = 0.12
    eyes["avatarModule"] = "eyes"

    bmat = brows.data.materials[0]
    bmat.name = "Eyebrows"
    bmat.blend_method = "CLIP"
    bmat.alpha_threshold = 0.18
    bsdf = bmat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Roughness"].default_value = 0.85
    brows["avatarModule"] = "eyebrows"


def add_kit_idle_animation(rig):
    """Create a relaxed athletic football stance + gentle breathing loop ('KitIdle')."""
    if not rig.animation_data:
        rig.animation_data_create()
    action = bpy.data.actions.new("KitIdle")
    rig.animation_data.action = action

    # Relaxed football stance bone Euler offsets (XYZ in bone local space)
    base_pose = {
        # Bring arms down smoothly from MakeHuman 45deg A-pose
        "upperarm_l": (-0.06, 0.0, -0.58),
        "upperarm_r": (-0.06, 0.0, 0.58),
        "lowerarm_l": (0.20, 0.0, -0.10),
        "lowerarm_r": (0.20, 0.0, 0.10),
        "hand_l": (0.0, 0.0, -0.06),
        "hand_r": (0.0, 0.0, 0.06),
        # Natural relaxed finger curl
        "index_01_l": (0.18, 0.0, 0.0),
        "index_02_l": (0.30, 0.0, 0.0),
        "middle_01_l": (0.22, 0.0, 0.0),
        "middle_02_l": (0.34, 0.0, 0.0),
        "ring_01_l": (0.26, 0.0, 0.0),
        "ring_02_l": (0.38, 0.0, 0.0),
        "pinky_01_l": (0.30, 0.0, 0.0),
        "pinky_02_l": (0.40, 0.0, 0.0),
        "thumb_01_l": (0.10, 0.14, 0.0),
        "index_01_r": (0.18, 0.0, 0.0),
        "index_02_r": (0.30, 0.0, 0.0),
        "middle_01_r": (0.22, 0.0, 0.0),
        "middle_02_r": (0.34, 0.0, 0.0),
        "ring_01_r": (0.26, 0.0, 0.0),
        "ring_02_r": (0.38, 0.0, 0.0),
        "pinky_01_r": (0.30, 0.0, 0.0),
        "pinky_02_r": (0.40, 0.0, 0.0),
        "thumb_01_r": (0.10, -0.14, 0.0),
    }

    for frame, breathe in ((1, 0.0), (31, 1.0), (61, 0.0)):
        frame_pose = dict(base_pose)
        frame_pose["spine_02"] = (0.015 * breathe, 0.0, 0.0)
        frame_pose["spine_03"] = (-0.012 * breathe, 0.0, 0.0)
        frame_pose["head"] = (0.010 * breathe, 0.018 * (breathe - 0.5), 0.0)
        frame_pose["upperarm_l"] = (-0.06 + 0.018 * breathe, 0.0, -0.58 - 0.012 * breathe)
        frame_pose["upperarm_r"] = (-0.06 + 0.018 * breathe, 0.0, 0.58 + 0.012 * breathe)

        for bname, euler_rad in frame_pose.items():
            pbone = rig.pose.bones.get(bname)
            if not pbone:
                continue
            pbone.rotation_mode = "QUATERNION"
            pbone.rotation_quaternion = Euler(euler_rad, "XYZ").to_quaternion()
            pbone.keyframe_insert("rotation_quaternion", frame=frame, group=bname)


def build_base_avatar(gender_str):
    clear_scene()
    macro = {
        "gender": 1.0 if gender_str == "male" else 0.0,
        "age": 0.5,
        "muscle": 0.5,
        "weight": 0.5,
        "height": 0.5,
        "proportions": 0.5,
        "race": {"caucasian": 0.34, "african": 0.33, "asian": 0.33},
    }
    human = HumanService.create_human(
        mask_helpers=True,
        detailed_helpers=True,
        extra_vertex_groups=True,
        feet_on_ground=True,
        scale=0.1,
        macro_detail_dict=macro,
    )
    human.name = "body"
    human["avatarModule"] = "body"

    skin_rel = "young_caucasian_male/young_caucasian_male.mhmat" if gender_str == "male" else "young_caucasian_female/young_caucasian_female.mhmat"
    HumanService.set_character_skin(AssetService.find_asset_absolute_path(skin_rel, "skins"), human, skin_type="GAMEENGINE")
    tune_skin_material(human)

    # Record the 4 real anatomical shape keys on human
    human_states = record_target_states(human, gender_str)

    # Add eyes & eyebrows
    eyes_mhclo_path = AssetService.find_asset_absolute_path("low-poly/low-poly.mhclo", "eyes")
    eyes = HumanService.add_mhclo_asset(
        eyes_mhclo_path,
        human, asset_type="Eyes", subdiv_levels=0, material_type="GAMEENGINE",
        alternative_materials={"c4347d15-c3c7-46c2-9d72-4a4d3f22b4b9": "materials/brown.mhmat"},
    )
    eyes.name = "eyes"
    brow_mhclo_path = AssetService.find_asset_absolute_path("eyebrow004/eyebrow004.mhclo", "eyebrows")
    brows = HumanService.add_mhclo_asset(
        brow_mhclo_path,
        human, asset_type="Eyebrows", subdiv_levels=0, material_type="GAMEENGINE",
    )
    brows.name = "eyebrows"
    tune_eyes_and_brows(eyes, brows)

    # Add real 3D t-shirt + real 3D athletic boots, with shape keys fitted across all 5 states
    shirt_mhclo = AssetService.find_asset_absolute_path("toigo_basic_tucked_t-shirt/toigo_basic_tucked_t-shirt.mhclo", "clothes")
    jersey = HumanService.add_mhclo_asset(shirt_mhclo, human, asset_type="Clothes", subdiv_levels=0, material_type="GAMEENGINE")
    jersey.name = "jersey"
    jersey["avatarModule"] = "jersey"
    fit_clothes_states(jersey, human, shirt_mhclo, gender_str)
    # Give jersey 3mm fabric clearance across all shape keys so skin never pokes through
    if jersey.data.shape_keys:
        normals = [v.normal.copy() for v in jersey.data.vertices]
        for kb in jersey.data.shape_keys.key_blocks:
            for i, no in enumerate(normals):
                kb.data[i].co += no * 0.003
    project_jersey_uvs(jersey)
    jersey.data.materials.clear()
    jersey.data.materials.append(make_simple_material("Jersey", (0.85, 0.85, 0.85, 1.0), roughness=0.84))

    boots_mhclo = AssetService.find_asset_absolute_path("shoes05/shoes05.mhclo", "clothes")
    boots = HumanService.add_mhclo_asset(boots_mhclo, human, asset_type="Clothes", subdiv_levels=0, material_type="GAMEENGINE")
    boots.name = "boots"
    boots["avatarModule"] = "boots"
    fit_clothes_states(boots, human, boots_mhclo, gender_str)
    if boots.data.materials:
        boots.data.materials[0].name = "Boots"
        make_opaque_material(boots.data.materials[0])

    # Now apply human's 4 recorded shape keys before rigging (still keeping base verts until weights interpolate)
    apply_coords_as_shapekeys(human, human_states)

    # Rig everything cleanly with game_engine (53 bones) BEFORE stripping helper verts / trimming boots
    rig = HumanService.add_builtin_rig(human, "game_engine")
    rig.name = "Armature"
    for obj, mhclo_path in ((eyes, eyes_mhclo_path), (brows, brow_mhclo_path), (jersey, shirt_mhclo), (boots, boots_mhclo)):
        for mod in list(obj.modifiers):
            if mod.type in ("ARMATURE", "SUBSURF"):
                obj.modifiers.remove(mod)
        m = Mhclo()
        m.load(mhclo_path)
        m.clothes = obj
        ClothesService.set_up_rigging(human, obj, rig, m, interpolate_weights=True, import_subrig=False, import_weights=False)

    strip_helper_geometry(human)
    trim_boots_above_z(boots, max_z=0.108)

    # Build football shorts, knee-high socks, and optional goalkeeper gloves directly from clean human surface
    shorts = build_shorts(human, rig)
    socks = build_socks(human, rig)
    gloves = build_gloves(human, rig)

    add_kit_idle_animation(rig)

    raw_glb = WORK_DIR / f"{gender_str}_raw.glb"
    raw_glb.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=str(raw_glb),
        use_selection=True,
        export_format="GLB",
        export_apply=False,
        export_yup=True,
        export_animations=True,
        export_morph=True,
        export_morph_normal=False,
        export_image_format="AUTO",
        export_extras=True,
    )
    print(f"Exported {raw_glb} ({raw_glb.stat().st_size // 1024} KB)")
    return raw_glb


def desaturate_image_bright(image):
    """Normalize hair/beard albedo texture to bright neutral greyscale so hairColor tints cleanly."""
    if not image or not image.has_data:
        return
    pixels = list(image.pixels)
    # RGBA flat float list
    max_lum = 0.01
    lums = []
    for i in range(0, len(pixels), 4):
        lum = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]
        lums.append(lum)
        if pixels[i + 3] > 0.1 and lum > max_lum:
            max_lum = lum
    scale = min(3.5, 0.92 / max_lum)
    for j, lum in enumerate(lums):
        v = min(1.0, max(0.28, lum * scale))
        idx = j * 4
        pixels[idx] = v
        pixels[idx + 1] = v
        pixels[idx + 2] = v
    image.pixels = pixels
    image.pack()


def build_hair_glb(out_name, asset_type, mhclo_rel, gender_str):
    clear_scene()
    macro = {
        "gender": 1.0 if gender_str == "male" else 0.0,
        "age": 0.5,
        "muscle": 0.5,
        "weight": 0.5,
        "height": 0.5,
        "proportions": 0.5,
        "race": {"caucasian": 0.34, "african": 0.33, "asian": 0.33},
    }
    human = HumanService.create_human(
        mask_helpers=False,
        detailed_helpers=True,
        extra_vertex_groups=True,
        feet_on_ground=True,
        scale=0.1,
        macro_detail_dict=macro,
    )
    rig = HumanService.add_builtin_rig(human, "game_engine")
    mhclo_path = AssetService.find_asset_absolute_path(mhclo_rel, asset_type)
    hair = HumanService.add_mhclo_asset(mhclo_path, human, asset_type=asset_type.capitalize(), subdiv_levels=0, material_type="GAMEENGINE")
    hair.name = out_name

    # Attach 100% to the head bone so it snaps rigidly to male or female heads in Three.js
    hair.vertex_groups.clear()
    vg = hair.vertex_groups.new(name="head")
    vg.add(list(range(len(hair.data.vertices))), 1.0, "REPLACE")
    for mod in list(hair.modifiers):
        if mod.type == "SUBSURF":
            hair.modifiers.remove(mod)

    for mat in hair.data.materials:
        mat.blend_method = "CLIP"
        mat.alpha_threshold = 0.12
        mat.use_backface_culling = False
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        if bsdf:
            bsdf.inputs["Roughness"].default_value = 0.72
        for node in mat.node_tree.nodes:
            if node.type == "TEX_IMAGE" and node.image:
                # Only desaturate Base Color texture (not normal map)
                is_color = any(link.to_socket.name == "Base Color" for out in node.outputs for link in out.links)
                if is_color:
                    desaturate_image_bright(node.image)

    # Remove human mesh, keep only rig (for head bone inverse bind) + hair
    bpy.data.objects.remove(human, do_unlink=True)
    bpy.ops.object.select_all(action="SELECT")

    raw_glb = WORK_DIR / f"hair_{out_name}_raw.glb"
    raw_glb.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(raw_glb),
        use_selection=True,
        export_format="GLB",
        export_apply=False,
        export_yup=True,
        export_animations=False,
        export_image_format="AUTO",
        export_extras=True,
    )
    print(f"Exported {raw_glb} ({raw_glb.stat().st_size // 1024} KB)")
    return raw_glb


def main():
    build_base_avatar("male")
    build_base_avatar("female")

    hairs = [
        ("SimpleParted", "hair", "short02/short02.mhclo", "male"),
        ("Buzzed", "hair", "short01/short01.mhclo", "male"),
        ("BuzzedFemale", "hair", "short04/short04.mhclo", "female"),
        ("Long", "hair", "ponytail01/ponytail01.mhclo", "female"),
        ("Buns", "hair", "rehmanpolanski_hair_bun_brown/rehmanpolanski_hair_bun_brown.mhclo", "female"),
        ("Beard", "clothes", "grinsegold_beard_sigmund_wip/grinsegold_beard_sigmund_wip.mhclo", "male"),
    ]
    for out_name, asset_type, mhclo_rel, gender_str in hairs:
        build_hair_glb(out_name, asset_type, mhclo_rel, gender_str)


if __name__ == "__main__":
    main()
