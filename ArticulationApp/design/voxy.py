"""Models Voxy's head and renders it with an empty face screen and a transparent background.

The eyes, brows and mouth are drawn live by src/components/VoxyMascot, so one image serves every expression.

python -m pip install "bpy==4.5.*"   (Python 3.11), then:
python voxy.py -- OUT_FILE.png SIZE SAMPLES
"""
import math
import os
import sys

import bpy
from mathutils import Vector

out, size, samples = sys.argv[sys.argv.index('--') + 1:]
VIEW = 2.60  # Width of the picture in model units; VoxyExpressions.js lays the face out on a 100-unit square.


def linear(h):
    f = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)) + (1,)


def material(name, color, rough=.3, metal=0, glow=0, coat=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = linear(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Specular IOR Level'].default_value = .12 if name == 'screen' else .5
    if glow:
        b.inputs['Emission Color'].default_value = linear(color)
        b.inputs['Emission Strength'].default_value = glow
    return m


def link(me, mat, parent, smooth=True):
    ob = bpy.data.objects.new(me.name, me)
    bpy.context.collection.objects.link(ob)
    me.materials.append(mat)
    if smooth:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    ob.parent = parent
    return ob


def grid(name, rows, mat, parent, wrap=True):
    """Mesh from a list of equally long rows of points."""
    n = len(rows[0])
    verts = [p for r in rows for p in r]
    faces = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j)
             for i in range(len(rows) - 1) for j in range(n if wrap else n - 1)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate()
    return link(me, mat, parent)


def blob(center, half, mat, parent, e=1.0, rot=(0, 0, 0)):
    """Rounded solid: e=1 is an ellipsoid, smaller values are closer to a box."""
    f = lambda v: math.copysign(abs(v) ** e, v)
    rows = []
    for i in range(65):
        a = -math.pi / 2 + math.pi * i / 64
        rows.append([(half[0] * f(math.cos(a)) * f(math.cos(t)), half[1] * f(math.cos(a)) * f(math.sin(t)), half[2] * f(math.sin(a)))
                     for t in (2 * math.pi * j / 128 for j in range(128))])
    ob = grid('blob', rows, mat, parent)
    ob.location = center
    ob.rotation_euler = rot
    return ob


def light(size, pos, power, color):
    d = bpy.data.lights.new('area', 'AREA')
    d.size, d.energy, d.color = size, power, linear(color)[:3]
    ob = bpy.data.objects.new('area', d)
    bpy.context.collection.objects.link(ob)
    ob.location = pos
    ob.rotation_euler = (-Vector(pos)).to_track_quat('-Z', 'Y').to_euler()


bpy.ops.wm.read_factory_settings(use_empty=True)
pearl = material('pearl', '#F8F7F4', .24, metal=.05, coat=.9)
silver = material('silver', '#C3CCCE', .22, metal=.95)
blue = material('blue', '#1D30BC', .26, metal=.2, coat=.8)
aqua = material('aqua', '#6F94FF', .4, glow=.55)
screen = material('screen', '#050D33', .30, coat=.10)
head = bpy.data.objects.new('head', None)
bpy.context.collection.objects.link(head)

# A soft, slightly wide shell with a face screen set in a silver frame.
blob((0, 0, 0), (1.0, .84, .86), pearl, head, e=.80)
blob((0, -.60, -.03), (.825, .27, .625), silver, head, e=.62)
blob((0, -.63, -.03), (.785, .285, .585), screen, head, e=.60)

# Blue crest inlaid over the crown, tapering to a pale light: Voxy's signature.
f = lambda v: math.copysign(abs(v) ** .80, v)
rows = []
for i in range(61):
    a = math.radians(47 + 110 * i / 60)
    half = .05 + .15 * min(1, i / 26) ** .8
    rows.append([(half * t, -.84 * f(math.cos(a)) * 1.012 * (1 - .012 * t * t), .86 * f(math.sin(a)) * 1.012 * (1 - .012 * t * t)) for t in (-1, -.9, -.6, -.3, 0, .3, .6, .9, 1)])
grid('crest', rows, blue, head, wrap=False)
blob(Vector(rows[2][4]) * 1.0, (.050, .035, .032), aqua, head)

# Listening pods.
for s in (-1, 1):
    blob((s * 1.0, .02, -.03), (.12, .29, .31), silver, head, e=.78)
    blob((s * 1.09, .02, -.03), (.085, .235, .25), blue, head, e=.78)
    blob((s * 1.15, -.02, -.03), (.045, .13, .14), aqua, head, e=.9)

sc = bpy.context.scene
w = sc.world = bpy.data.worlds.new('world')
w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = linear('#DDE9F0')
w.node_tree.nodes['Background'].inputs[1].default_value = .55
light(3.4, (-3.0, -4.8, 4.6), 430, '#FFFFFF')
light(4.5, (4.4, -3.8, .6), 60, '#DCE8FE')
light(5, (0, -5.0, -4.2), 120, '#E6F4FA')
light(2.5, (2.8, 3.2, 3.2), 260, '#8FB0FF')
light(2.5, (-3.2, 3.0, 2.4), 170, '#FFFFFF')
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
bpy.context.collection.objects.link(cam)
sc.camera = cam
cam.location = (0, -12, .55)
cam.rotation_euler = (-Vector(cam.location)).to_track_quat('-Z', 'Y').to_euler()
cam.data.lens = 36 * 12.01 / VIEW

r = sc.render
r.engine = 'CYCLES'
r.film_transparent = True
r.resolution_x = r.resolution_y = int(size)
r.image_settings.file_format, r.image_settings.color_mode = 'PNG', 'RGBA'
sc.view_settings.view_transform = 'Standard'
sc.cycles.samples, sc.cycles.use_denoising, sc.cycles.max_bounces = int(samples), True, 6
prefs = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
    try:
        prefs.compute_device_type = kind
        prefs.get_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == kind
            sc.cycles.device = 'GPU'
            break
    except TypeError:
        pass
r.filepath = os.path.abspath(out)
bpy.ops.render.render(write_still=True)
