"""Fit football modules to the weighted reference templates."""
import math

import bmesh
import bpy
from mathutils import Quaternion, Vector


def linear_color(hex_color):
    channels = [int(hex_color[index:index + 2], 16) / 255 for index in (1, 3, 5)]
    return tuple(value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4
                 for value in channels)


def material(name, color, roughness):
    result = bpy.data.materials.new(name)
    result.diffuse_color = (*color, 1)
    result.use_nodes = True
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    return result


def separate(body, name, faces, coating, jersey_uv, offset=0):
    original = body.data
    indices = sorted({index for face in faces for index in face.vertices})
    if not indices:
        raise ValueError(f"No faces matched {name}.")
    remap = {source: target for target, source in enumerate(indices)}
    coordinates = [original.vertices[index].co + original.vertices[index].normal * offset for index in indices]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(coordinates, [], [[remap[index] for index in face.vertices] for face in faces])
    mesh.materials.append(coating)
    mesh.update()
    mesh.normals_split_custom_set_from_vertices([original.vertices[index].normal for index in indices])
    uv = mesh.uv_layers.new(name="UVMap")
    source_uv = original.uv_layers.active
    for target, face in zip(mesh.polygons, faces):
        target.use_smooth = True
        for loop, source_loop in zip(target.loop_indices, face.loop_indices):
            if name == "jersey":
                point = body.matrix_world @ coordinates[mesh.loops[loop].vertex_index]
                front = (body.matrix_world.to_3x3() @ face.normal).y < 0
                x = point.x if front else -point.x
                bottom, top, width = jersey_uv
                u = max(0.005, min(0.995, x / width + .5))
                v = max(0.005, min(0.995, (point.z - bottom) / (top - bottom)))
                uv.data[loop].uv = ((u + (0 if front else 1)) / 2, v)
            elif source_uv:
                uv.data[loop].uv = source_uv.data[source_loop].uv
    result = body.copy()
    result.data = mesh
    result.name = name
    result["avatarModule"] = name
    bpy.context.collection.objects.link(result)
    for group in body.vertex_groups:
        result.vertex_groups.new(name=group.name)
    for vertex, index in enumerate(indices):
        for weight in original.vertices[index].groups:
            result.vertex_groups[weight.group].add([vertex], weight.weight, "REPLACE")
    return result


def trim_garment(part, cuts, trim, accent):
    editable = bmesh.new()
    editable.from_mesh(part.data)
    transform = part.matrix_world
    landmarks, color_region = trim
    for axis, offset, sign in [*cuts, *landmarks]:
        point = Vector((0, 0, 0))
        point[axis] = offset
        outward = Vector((0, 0, 0))
        outward[axis] = sign
        bmesh.ops.bisect_plane(
            editable, geom=[*editable.verts, *editable.edges, *editable.faces],
            dist=.00001, plane_co=transform.inverted() @ point,
            plane_no=transform.to_3x3().transposed() @ outward, clear_outer=(axis, offset, sign) in cuts,
        )
    part.data.materials.append(accent)
    for face in editable.faces:
        face.material_index = int(color_region(transform @ face.calc_center_median()))
    for vertex in editable.verts:
        weights = vertex[editable.verts.layers.deform.active]
        total = sum(weights.values())
        if total:
            for index in weights.keys():
                weights[index] /= total
    editable.to_mesh(part.data)
    editable.free()
    part.data.update()


def make_morphs(part, head_z, torso_z):
    part.shape_key_add(name="Basis")
    if part.name == "head":
        jaw = part.shape_key_add(name="JawWidth")
        for vertex in part.data.vertices:
            point = part.matrix_world @ vertex.co
            strength = math.exp(-((point.z - head_z - .060) / .043) ** 2)
            jaw.data[vertex.index].co.x += vertex.co.x * .13 * strength
        return
    build = part.shape_key_add(name="BodyBuild")
    inverse = part.matrix_world.to_3x3().inverted()
    for vertex in part.data.vertices:
        point = part.matrix_world @ vertex.co
        strength = math.exp(-((point.z - torso_z) / .26) ** 2 - (point.x / .35) ** 2)
        delta = Vector((point.x * .13, (point.y - .04) * .17, 0)) * strength
        build.data[vertex.index].co += inverse @ delta


def kit_parameters(rig, points):
    def joint(name):
        return rig.matrix_world @ rig.data.bones[name].head_local

    hips = joint("pelvis").z
    neck = joint("neck_01").z
    head = joint("Head").z
    shoulder, forearm = joint("upperarm_l"), joint("lowerarm_l")
    upper_leg, knee = joint("thigh_l"), joint("calf_l")
    foot = joint("foot_l").z
    ground = min(point.z for point in points)
    sleeve = shoulder.x + .62 * (forearm.x - shoulder.x)
    bottom, top = hips + .086, neck + .020
    short_hem = upper_leg.z + .65 * (knee.z - upper_leg.z)
    sock_top = knee.z - .070
    side_panel = upper_leg.x + .070
    collar_x = .103

    def both(axis, offset):
        return [(axis, -offset, -1), (axis, offset, 1)]

    cuts = {
        "jersey": [(2, bottom, -1), (2, top, 1), *both(0, sleeve)],
        "shorts": [(2, short_hem, -1), (2, bottom + .027, 1)],
        "socks": [(2, foot + .044, -1), (2, sock_top, 1)],
        "boots": [(2, foot + .067, 1)],
    }
    bands = {
        "jersey": (
            [*both(0, sleeve - .018), *both(0, collar_x), *both(0, side_panel),
             (2, bottom + .14, 1), (2, top - .015, 1)],
            lambda p: abs(p.x) > sleeve - .018 or
            (abs(p.x) < collar_x and p.z > top - .015) or
            (abs(p.x) > side_panel and p.z < bottom + .14),
        ),
        "shorts": (both(0, side_panel), lambda p: abs(p.x) > side_panel),
        "socks": (
            [(2, sock_top - .017, 1), (2, sock_top - .038, 1)],
            lambda p: sock_top - .038 < p.z < sock_top - .017,
        ),
        "boots": ([(2, ground + .023, 1)], lambda p: p.z < ground + .023),
    }
    return head, (hips + neck) / 2, cuts, bands, (bottom, top, sleeve * 1.53)


def fit_kit(body, rig, appearance):
    skin = body.data.materials[0]
    skin.name = "Skin"
    shader = skin.node_tree.nodes.get("Principled BSDF")
    for link in list(shader.inputs["Base Color"].links):
        skin.node_tree.links.remove(link)
    shader.inputs["Base Color"].default_value = (*linear_color(appearance["skinColor"]), 1)
    shader.inputs["Roughness"].default_value = .58
    for node in skin.node_tree.nodes:
        if node.type == "NORMAL_MAP":
            node.inputs["Strength"].default_value = .38
    points = [body.matrix_world @ vertex.co for vertex in body.data.vertices]
    faces = list(body.data.polygons)
    module_faces = {"body": [], "head": []}
    head_z, torso, cuts, bands, jersey_uv = kit_parameters(rig, points)
    for name in cuts:
        module_faces[name] = []
    for face in faces:
        vertices = [points[index] for index in face.vertices]
        center = sum(vertices, Vector()) / len(vertices)
        module_faces["head" if center.z > head_z - .039 and abs(center.x) < .15 else "body"].append(face)
        for name, planes in cuts.items():
            if all(any(sign * (point[axis] - offset) <= .028 for point in vertices)
                   for axis, offset, sign in planes):
                module_faces[name].append(face)
    base_color = linear_color(appearance["kitColor"])
    trim_color = linear_color(appearance["trimColor"])
    for name, sections in module_faces.items():
        garment = name in cuts
        title = name.title()
        roughness = {"jersey": .84, "shorts": .86, "socks": .91, "boots": .50}.get(name, .58)
        coating = material(title, base_color, roughness) if garment else skin
        part = separate(body, name, sections, coating, jersey_uv, .014 if garment else 0)
        if garment:
            accent = material(f"{title}Trim", trim_color, roughness)
            trim_garment(part, cuts[name], bands[name], accent)
        scale_reference_shape(part, appearance, head_z, torso)
        make_morphs(part, head_z, torso)
    bpy.data.objects.remove(body, do_unlink=True)


def scale_reference_shape(part, appearance, head, torso):
    transform = part.matrix_world
    inverse = transform.inverted()
    for vertex in part.data.vertices:
        point = transform @ vertex.co
        if part.name == "head":
            region = math.exp(-((point.z - head - .059) / .041) ** 2)
            adjustment = appearance["jawScale"] - 1
        else:
            region = math.exp(-((point.z - torso) / .22) ** 2 - (point.x / .3) ** 4)
            adjustment = appearance["torsoScale"] - 1
        point.x *= 1 + adjustment * region
        vertex.co = inverse @ point


def tint_hair(obj, color):
    for coating in obj.data.materials:
        shader = coating.node_tree.nodes.get("Principled BSDF")
        for link in list(shader.inputs["Base Color"].links):
            coating.node_tree.links.remove(link)
        shader.inputs["Base Color"].default_value = (*linear_color(color), 1)


def attach_hair(hair, imported_rig, rig, color):
    source_head = imported_rig.matrix_world @ imported_rig.data.bones["Head"].head_local
    target_head = rig.matrix_world @ rig.data.bones["Head"].head_local
    if (source_head - target_head).length > .06:
        raise ValueError(f"Hair head attachment differs by {(source_head - target_head).length:.3f} m.")
    matrix = hair.matrix_world.copy()
    matrix.translation += target_head - source_head
    hair.parent = rig
    hair.matrix_world = matrix
    hair.vertex_groups.clear()
    hair.vertex_groups.new(name="Head").add(list(range(len(hair.data.vertices))), 1, "REPLACE")
    for modifier in hair.modifiers:
        if modifier.type == "ARMATURE":
            modifier.object = rig
    tint_hair(hair, color)
    hair.name = "hair"
    hair["avatarModule"] = "hair"
    bpy.data.objects.remove(imported_rig, do_unlink=True)
    bpy.context.view_layer.update()
    return hair


def idle(rig):
    for frame, sway in ((1, 0), (31, .035), (61, 0)):
        for bone_name, angle in {
            "upperarm_l": -.99, "upperarm_r": .99, "spine_03": sway,
        }.items():
            bone = rig.pose.bones[bone_name]
            axis = bone.bone.matrix_local.to_3x3().inverted() @ Vector((0, -1, 0))
            bone.rotation_mode = "QUATERNION"
            bone.rotation_quaternion = Quaternion(axis, angle)
            bone.keyframe_insert("rotation_quaternion", frame=frame, group=bone.name)
    rig.animation_data.action.name = "KitIdle"
