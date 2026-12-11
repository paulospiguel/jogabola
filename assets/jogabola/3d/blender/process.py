"""Blender background import, normalization, GLB export and preview rendering."""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).parent))
from football import attach_hair, fit_kit, idle, tint_hair
from hair import add_hair_detail
from retarget import retarget


def import_glb(path):
    previous = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=path, disable_bone_shape=True)
    return list(set(bpy.context.scene.objects) - previous)


def one_rig(objects):
    rigs = [obj for obj in objects if obj.type == "ARMATURE"]
    if len(rigs) != 1:
        raise ValueError("Expected one armature.")
    return rigs[0]


def normalize(objects, height, forward):
    meshes = [obj for obj in objects if obj.type == "MESH"]
    if not meshes:
        raise ValueError("No renderable meshes in input.")
    coordinates = [obj.matrix_world @ Vector(corner) for obj in meshes for corner in obj.bound_box]
    low = [min(point[i] for point in coordinates) for i in range(3)]
    high = [max(point[i] for point in coordinates) for i in range(3)]
    if not .00001 < high[2] - low[2] < 10000:
        raise ValueError("Invalid input height.")
    scale = height / (high[2] - low[2])
    center = Vector((-(low[0] + high[0]) / 2, -(low[1] + high[1]) / 2, -low[2]))
    angle = {"-Y": 0, "+Y": math.pi, "+X": -math.pi / 2, "-X": math.pi / 2}[forward]
    transform = Matrix.Scale(scale, 4) @ Matrix.Rotation(angle, 4, "Z") @ Matrix.Translation(center)
    for obj in objects:
        if obj.parent is None:
            obj.matrix_world = transform @ obj.matrix_world
    bpy.context.view_layer.update()


def point_at(obj, position):
    obj.rotation_euler = (Vector(position) - obj.location).to_track_quat("-Z", "Y").to_euler()


def previews(stage, views, height):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.resolution_percentage = 100
    scene.world = bpy.data.worlds.new("Studio")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .4
    for index, (location, power, size, color) in enumerate((
        ((2, -3, 3.4), 390, 2.2, (1, .9, .8)),
        ((-2, -1, 2.0), 180, 2.4, (.7, .82, 1)),
        ((1, 2, 3.0), 400, 1.6, (.82, 1, .94)),
    )):
        light = bpy.data.lights.new(f"Studio_{index}", "AREA")
        light.energy, light.size, light.color = power, size, color
        obj = bpy.data.objects.new(light.name, light)
        scene.collection.objects.link(obj)
        obj.location = location
        point_at(obj, (0, 0, height / 2))
    camera = bpy.data.cameras.new("Turntable")
    camera.type = "ORTHO"
    camera.ortho_scale = height * 1.22
    obj = bpy.data.objects.new(camera.name, camera)
    scene.collection.objects.link(obj)
    scene.camera = obj
    target = (0, 0, height / 2)
    (stage / "turntable").mkdir()

    def frame(angle, size, path):
        obj.location = (math.sin(angle) * 4, -math.cos(angle) * 4, height * .64)
        point_at(obj, target)
        scene.render.resolution_x = scene.render.resolution_y = size
        scene.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)

    frame(.23, 512, stage / "thumbnail.png")
    for index in range(views):
        frame(index * math.tau / views, 384, stage / "turntable" / f"{index:02}.png")


def main():
    job = json.loads(Path(sys.argv[sys.argv.index("--") + 1]).read_text())
    stage = Path(job["stage"])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.render.fps = 30
    scene.frame_start, scene.frame_end = 1, 61
    objects = import_glb(job["generated"])
    for obj in list(objects):
        if obj.type in {"LIGHT", "CAMERA"} or (obj.type == "MESH" and not obj.data.materials and obj.hide_render):
            objects.remove(obj)
            bpy.data.objects.remove(obj, do_unlink=True)
    if job.get("profile") == "football-reference":
        appearance = job["appearance"]
        rig = one_rig(objects)
        body = next(obj for obj in objects if obj.type == "MESH" and obj.name.lower().startswith("superhero_"))
        eyes = next(obj for obj in objects if obj.name == "Eyes")
        eyes["avatarModule"] = "eyes"
        brows = next(obj for obj in objects if obj.name == "Eyebrows")
        brows["avatarModule"] = "accessories"
        tint_hair(brows, appearance["hairColor"])
        fit_kit(body, rig, appearance)
        hair = import_glb(job["hair"])
        cap = attach_hair(
            next(obj for obj in hair if obj.type == "MESH" and obj.data.materials),
            one_rig(hair), rig, appearance["hairColor"],
        )
        add_hair_detail(cap, rig, appearance)
        idle(rig)
    if job.get("animation"):
        rig = one_rig(list(bpy.context.scene.objects))
        motion_objects = import_glb(job["animation"])
        retarget(one_rig(motion_objects), rig, json.loads(Path(job["boneMap"]).read_text()))
        for obj in motion_objects:
            bpy.data.objects.remove(obj, do_unlink=True)
    objects = [obj for obj in scene.objects if obj.type in {"MESH", "ARMATURE", "EMPTY"} and not obj.hide_render]
    normalize(objects, job["heightMeters"], job.get("sourceForward", "+Y"))
    scene.frame_set(1)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    animation_options = {}
    if job.get("animation"):
        animation_options = {
            "export_animation_mode": "ACTIVE_ACTIONS",
            "export_nla_strips_merged_animation_name": "Retargeted",
        }
    bpy.ops.export_scene.gltf(filepath=str(stage / "blender.glb"), use_selection=True,
                              export_format="GLB", export_extras=True, export_animations=True,
                              export_apply=False, export_yup=True, export_tangents=True, **animation_options)
    (stage / "blender.json").write_text(json.dumps({
        "blenderVersion": bpy.app.version_string, "heightMeters": job["heightMeters"],
        "coordinateSystem": {"up": "+Y", "forward": "+Z", "unit": "meter"},
    }))
    previews(stage, job["views"], job["heightMeters"])


if __name__ == "__main__":
    main()
