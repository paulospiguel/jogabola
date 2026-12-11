"""Build the curl, ponytail and braid geometry on the weighted scalp cap."""
import math
import random

import bpy
from mathutils import Vector

from football import linear_color, material


class HairMesh:
    def __init__(self):
        self.vertices = []
        self.faces = []

    def tube(self, points, radii, sides=8, braid=False):
        start = len(self.vertices)
        for index, (point, radius) in enumerate(zip(points, radii)):
            tangent = (points[min(index + 1, len(points) - 1)] - points[max(index - 1, 0)]).normalized()
            axis = tangent.cross(Vector((1, 0, 0))).normalized()
            across = tangent.cross(axis)
            for side in range(sides):
                angle = side * math.tau / sides
                thickness = radius * (1 + .21 * math.cos(angle * 3 + index * 1.65)) if braid else radius
                self.vertices.append(point + (axis * math.cos(angle) + across * math.sin(angle)) * thickness)
        for section in range(len(points) - 1):
            for side in range(sides):
                a = start + section * sides + side
                b = start + section * sides + (side + 1) % sides
                self.faces.append((a, b, b + sides, a + sides))
        self.faces.append(tuple(reversed(range(start, start + sides))))
        last = start + (len(points) - 1) * sides
        self.faces.append(tuple(range(last, last + sides)))


def curls(mesh, center, width, depth, crown):
    jitter = random.Random(143)
    for layer, elevation in enumerate((.11, .32, .56, .78, 1.02, 1.28)):
        for index in range(19 - layer * 2):
            angle = index * math.tau / (19 - layer * 2) + layer * .2
            ring = math.cos(elevation)
            point = Vector((
                center.x + width * ring * math.sin(angle),
                center.y + depth * ring * math.cos(angle),
                crown - .069 + .071 * math.sin(elevation),
            ))
            if math.cos(angle) < -.38 and elevation < .30:
                continue
            radius = jitter.uniform(.012, .018)
            mesh.tube(
                [point + Vector((radius * .65 * math.sin(s * .92), radius * .62 * math.cos(s * .92),
                                 radius * (s / 5 - .34))) for s in range(6)],
                [radius * scale for scale in (.23, .70, .83, .80, .62, .31)], sides=6,
            )


def tied_hair(mesh, center, width, depth, crown, braided):
    count = 13 if braided else 11
    for index in range(count):
        across = (index / (count - 1) - .5) * 2
        x = center.x + across * .061
        top = crown - abs(across) * .039
        start = Vector((x, center.y - depth * .77, top - .041))
        gathered = Vector((center.x + across * .027, center.y + depth * .91, crown - .020))
        points = []
        for step in range(12):
            t = step / 11
            point = start.lerp(gathered, t)
            point.z += math.sin(t * math.pi) * (.050 - abs(across) * .012)
            point.x += math.sin(t * math.pi) * across * .013
            points.append(point)
        radius = .006 if braided else .010
        mesh.tube(points, [radius] * len(points), braid=braided)
    count = 16 if braided else 12
    for index in range(count):
        turn = index * math.tau / count
        length = (.262 if braided else .205) + .026 * math.cos(turn * 2)
        points = []
        radii = []
        for step in range(20):
            t = step / 19
            bunch = (1 - t * .57) * (.028 if braided else .033)
            wave = math.sin(t * math.pi * 1.4)
            points.append(Vector((
                center.x + math.sin(turn) * bunch + wave * .012,
                center.y + depth * .89 + math.cos(turn) * bunch + .073 * math.sin(t * math.pi / 2),
                crown - .028 + .020 * math.sin(t * math.pi * 3) * (1 - t) - length * t,
            )))
            radii.append((.0075 if braided else .012) * (1.0 - t * .79))
        mesh.tube(points, radii, braid=braided)


def add_hair_detail(cap, rig, appearance):
    style = appearance["hairStyle"]
    if style == "parted":
        return
    points = [cap.matrix_world @ Vector(corner) for corner in cap.bound_box]
    low = [min(point[axis] for point in points) for axis in range(3)]
    high = [max(point[axis] for point in points) for axis in range(3)]
    center = Vector(tuple((a + b) / 2 for a, b in zip(low, high)))
    width, depth = (high[0] - low[0]) / 2, (high[1] - low[1]) / 2
    shape = HairMesh()
    if style == "curls":
        curls(shape, center, width, depth, high[2])
    else:
        tied_hair(shape, center, width, depth, high[2], style == "braids")
    data = bpy.data.meshes.new("HairStrands")
    data.from_pydata(shape.vertices, [], shape.faces)
    data.materials.append(material("HairStrands", linear_color(appearance["hairColor"]), .67))
    data.update()
    uv = data.uv_layers.new(name="UVMap")
    for polygon in data.polygons:
        polygon.use_smooth = True
        for loop_index in polygon.loop_indices:
            vertex = shape.vertices[data.loops[loop_index].vertex_index]
            uv.data[loop_index].uv = (vertex.x + .5, vertex.z / 2)
    obj = bpy.data.objects.new("hair-detail", data)
    bpy.context.collection.objects.link(obj)
    obj["avatarModule"] = "hair"
    obj.vertex_groups.new(name="Head").add(list(range(len(data.vertices))), 1, "REPLACE")
    obj.modifiers.new(name="HeadAttachment", type="ARMATURE").object = rig
