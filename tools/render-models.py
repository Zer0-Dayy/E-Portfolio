"""Build the portfolio's mechanical GLBs and annotated poster geometry.

Usage: blender -b -t 2 --python tools/render-models.py -- /path/to/source-checkouts
Use the project revisions recorded in assets/models/SOURCES.md.
"""

import gzip
import json
from pathlib import Path
import sys
from xml.etree import ElementTree
from zipfile import ZipFile

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


OUTPUT = Path(__file__).resolve().parents[1] / "assets" / "models"
SOURCES = Path(sys.argv[sys.argv.index("--") + 1])

HYDRO = SOURCES / "Hydroponics-Monitoring-System" / "3D Models"
DROPOFF = SOURCES / "DropLock" / "3D Models"
ROVER = SOURCES / "HomeGuard" / "3D Models"
COLORS = {
    "graphite": (0.047, 0.054, 0.050),
    "charcoal": (0.029, 0.034, 0.031),
    "lettering": (0.83, 0.83, 0.76),
    "light": (0.53, 0.66, 0.54),
    "amber": (0.75, 0.32, 0.10),
    "blue": (0.075, 0.30, 0.58),
    "steel": (0.15, 0.23, 0.32),
}


def import_3mf(path):
    with ZipFile(path) as archive:
        model = ElementTree.fromstring(archive.read("3D/3dmodel.model"))
    items = model.findall("./{*}build/{*}item")
    objects = model.findall("./{*}resources/{*}object")
    if model.get("unit") != "millimeter" or len(items) != 1 or len(objects) != 1:
        raise ValueError(f"Expected one millimeter mesh in {path}")
    if items[0].get("transform") or items[0].get("objectid") != objects[0].get("id"):
        raise ValueError(f"Unsupported build transform in {path}")
    vertices = [
        tuple(float(node.get(axis)) for axis in ("x", "y", "z"))
        for node in objects[0].findall("./{*}mesh/{*}vertices/{*}vertex")
    ]
    faces = [
        tuple(int(node.get(axis)) for axis in ("v1", "v2", "v3"))
        for node in objects[0].findall("./{*}mesh/{*}triangles/{*}triangle")
    ]
    mesh = bpy.data.meshes.new(path.stem)
    mesh.from_pydata(vertices, [], faces)
    part = bpy.data.objects.new(path.stem, mesh)
    bpy.context.collection.objects.link(part)
    return part


def bounds(parts):
    points = [part.matrix_world @ Vector(corner) for part in parts for corner in part.bound_box]
    return (
        Vector(tuple(min(point[i] for point in points) for i in range(3))),
        Vector(tuple(max(point[i] for point in points) for i in range(3))),
    )


def material(color):
    result = bpy.data.materials.get(color) or bpy.data.materials.new(color)
    result.diffuse_color = (*COLORS[color], 1)
    return result


def import_part(path, color, offset=(0, 0, 0)):
    if path.suffix == ".stl":
        bpy.ops.wm.stl_import(filepath=str(path))
        part = bpy.context.selected_objects[0]
    else:
        part = import_3mf(path)
    part.name = path.stem
    part.location = Vector(offset) / 1000
    part.scale = (0.001,) * 3
    part.data.materials.append(material(color))
    if any(offset):
        part["movableLid"] = True

    # These two source STLs have lettering recessed 0.6 mm below the lid.
    # Color the existing engraving floors so port and sensor names read in 3D.
    if path.stem in {"Upper PCB Cover", "Sensor Case Lid"}:
        engraving_z = max(vertex.co.z for vertex in part.data.vertices) - 0.6
        part.data.materials.append(material("lettering"))
        for polygon in part.data.polygons:
            if polygon.normal.z > 0.999 and abs(polygon.center.z - engraving_z) < 0.01:
                polygon.material_index = 1
    bpy.context.view_layer.update()
    return part


def arrange_parts(parts):
    # DropLock's files have separate design origins. Lay them out on a common
    # plane, preserving their dimensions and their original local orientation.
    y = 0
    for row in (parts[:2], parts[2:5], parts[5:]):
        x = 0
        row_depth = 0
        for part in row:
            low, high = bounds([part])
            width, depth, _ = high - low
            part.location += Vector((x, y, 0)) - low
            x += width + 0.023
            row_depth = max(row_depth, depth)
        y += row_depth + 0.028
    bpy.context.view_layer.update()


def render(name, parts, layout=False):
    if layout:
        arrange_parts(parts)
    glb = OUTPUT / f"{name}.glb"
    bpy.ops.export_scene.gltf(filepath=str(glb), export_format="GLB", export_extras=True)
    glb.with_suffix(".glb.gz").write_bytes(gzip.compress(glb.read_bytes(), mtime=0))
    glb.unlink()
    low, high = bounds(parts)
    center = (low + high) / 2
    scene = bpy.context.scene
    bpy.ops.object.camera_add(location=center + Vector((0.48, -0.68, 0.96)))
    camera = bpy.context.object
    camera.rotation_euler = (center - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = (high - low).length * 1.12
    scene.camera = camera
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.resolution_x = 1100
    scene.render.resolution_y = 660
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 86
    scene.render.filepath = str(OUTPUT / f"{name}.webp")
    shading = scene.display.shading
    shading.light = "STUDIO"
    shading.studio_light = "paint.sl"
    shading.color_type = "MATERIAL"
    shading.background_type = "WORLD"
    scene.world.color = (0.79, 0.81, 0.83)
    shading.show_cavity = True
    shading.cavity_type = "BOTH"
    scene.view_settings.view_transform = "Standard"
    bpy.context.view_layer.update()
    # Fit the poster to actual vertices. Bounding-box corners would leave
    # large margins around diagonally oriented models.
    points = [
        world_to_camera_view(scene, camera, part.matrix_world @ vertex.co)
        for part in parts
        for vertex in part.data.vertices
    ]
    radius = max(abs(v[i] - 0.5) for v in points for i in (0, 1))
    camera.data.ortho_scale *= radius / 0.445
    bpy.ops.render.render(write_still=True)
    markers = {}
    for part in parts:
        low, high = bounds([part])
        point = (low + high) / 2
        point.z = high.z
        projected = world_to_camera_view(scene, camera, point)
        markers[part.name] = (round(projected.x * 100, 2), round((1 - projected.y) * 100, 2))
    return markers


def build(name, specs, layout=False):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    parts = [import_part(*spec) for spec in specs]
    return render(name, parts, layout)


def sensor_specs():
    directory = HYDRO / "Sensor Holder"
    paths = sorted(directory.glob("*.stl"))
    specs = []
    for path in paths:
        offset = (0, 0, 0)
        if path.stem in {"Sensor Case Lid", "pH Calibration Plug"}:
            offset = (0, 138, 0)
        color = "charcoal" if path.stem == "Sensor Case Body" else "graphite"
        if "Plate" in path.stem:
            color = "graphite" if path.stem.startswith("Upper") else "charcoal"
        if path.stem == "pH Calibration Plug":
            color = "graphite"
        specs.append((path, color, offset))
    return specs


OUTPUT.mkdir(parents=True, exist_ok=True)
markers = {
    "controller-case": build("controller-case", [
        (HYDRO / "PCB Cover/Lower PCB Cover.stl", "charcoal"),
        (HYDRO / "PCB Cover/Upper PCB Cover.stl", "graphite", (0, 110, 0)),
    ]),
    "sensor-housing": build("sensor-housing", sensor_specs()),
    "locker-parts": build("locker-parts", [
        (DROPOFF / f"{name}.3mf", color)
        for name, color in (
            ("Basic Shell", "steel"), ("Door", "amber"), ("Side Cover", "steel"),
            ("Load Cell Tray", "amber"), ("Tablet Cover", "steel"),
            ("Controller Unit Case", "light"), ("Controller Unit Cover", "amber"),
        )
    ], layout=True),
    "rover-chassis": build("rover-chassis", [
        (ROVER / "Base Model.stl", "blue"),
        (ROVER / "Cover Model.stl", "steel", (0, 0, 48)),
    ]),
}
(OUTPUT / "markers.json").write_text(json.dumps(markers, indent=2) + "\n")
