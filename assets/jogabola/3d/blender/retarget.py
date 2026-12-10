"""Bake in-place rotations from a GLB animation through an explicit bone map."""
import bpy


def retarget(source, target, mapping):
    scene = bpy.context.scene
    action = source.animation_data and source.animation_data.action
    if not action:
        raise ValueError("The animation source has no active action.")
    pairs = [(source.pose.bones[src], target.pose.bones[dst]) for dst, src in mapping.items()]
    if not pairs or len(set(mapping.values())) != len(mapping):
        raise ValueError("The animation map must connect distinct source bones.")
    start, end = map(round, action.frame_range)
    if end - start > 1200:
        raise ValueError("Animation exceeds 1,200 frames.")
    target.animation_data_clear()
    for frame in range(start, end + 1):
        scene.frame_set(frame)
        for src, dst in pairs:
            basis = (dst.bone.matrix_local.to_quaternion().inverted() @
                     src.bone.matrix_local.to_quaternion())
            dst.rotation_mode = "QUATERNION"
            rotation = basis @ src.matrix_basis.to_quaternion() @ basis.inverted()
            rotation.make_compatible(dst.rotation_quaternion)
            dst.rotation_quaternion = rotation
            dst.keyframe_insert("rotation_quaternion", frame=frame - start + 1, group=dst.name)
    target.animation_data.action.name = "Retargeted"
