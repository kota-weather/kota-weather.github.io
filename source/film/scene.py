# Draws a peak from its height grids. blender -b --factory-startup -P scene.py -- grids.npz out.png key=value ...
import bpy, numpy as np, os, sys, math, time
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; src, out = A[:2]
O = dict(w=640, h=0, samples=24, az=52, dist=3400, up=-1350, aim=-620, lens=36, sun=100, el=7, snow=0.0, step=1, turn=0, frames=1, first=0, last=0, exp=0.0, seed=0, warm=0.0, cloud=.5, amp=1.0, big=0.0, sky=1.0, power=1.0, night=0.0, shift=-.12, keys=4, fly=0, lap=2.5, drop=4)
O.update({k: float(v) for k, v in (a.split('=') for a in A[2:])})
D = np.load(src); Z, F, res, half, wide = D['near'], D['far'], float(D['res']), float(D['half']), float(D['wide']); tx, ty = D['top']
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
U = .01                                                   # one unit is 100 m, the summit is the origin
st = int(O['step'])
if st > 1: Z = Z[::st, ::st]; res *= st
top = float(Z.max())
def blur(a, r):
    r = max(1, int(round(r)))
    for ax in (0, 1):
        p = np.pad(a, [(r + 1, r) if i == ax else (0, 0) for i in (0, 1)], mode='edge'); c = np.cumsum(p, ax, dtype=np.float64); n = a.shape[ax]
        a = ((c.take(range(2 * r + 1, 2 * r + 1 + n), ax) - c.take(range(0, n), ax)) / (2 * r + 1)).astype(np.float32)
    return a
def grid(name, z, r, h, attrs, hole=None, drop=0):
    n, m = z.shape; X, Y = np.meshgrid(np.arange(m) * r - h - tx, h - np.arange(n) * r - ty)
    v = np.stack([X, Y, z - top - drop], -1).reshape(-1, 3).astype(np.float32) * U
    ix = np.arange(n * m, dtype=np.int32).reshape(n, m); q = np.ones((n - 1, m - 1), bool)
    if hole: q &= ~((np.abs(X[:-1, :-1] + tx + r / 2) < hole) & (np.abs(Y[:-1, :-1] + ty - r / 2) < hole))
    f = np.stack([ix[1:, :-1], ix[1:, 1:], ix[:-1, 1:], ix[:-1, :-1]], -1)[q]
    me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel())
    me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 4, dtype=np.int32)); me.update(calc_edges=False); me.shade_smooth()
    for k, a in attrs.items(): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', a.ravel().astype(np.float32))
    o = bpy.data.objects.new(name, me); s.collection.objects.link(o); return me
def facts(z, r):
    # How steep it is around here, how sheltered, and how deep in a gully, at the sizes snow cares about.
    b = blur(z, 6 / r); gy, gx = np.gradient(b, r); steep = np.degrees(np.arctan(np.hypot(gx, gy)))
    wy, wx = np.gradient(blur(z, 28 / r), r); broad = np.degrees(np.arctan(np.hypot(wx, wy)))
    gully = np.clip((blur(z, 14 / r) - z) / 9, -1, 1); cave = np.clip((blur(z, 45 / r) - z) / 30, -1, 1)
    high = np.clip((z - (top - 1800)) / 1800, -1, 1)
    lay = (47 - steep) / 11 + (47 - broad) / 22 + 1.5 * gully + .5 * cave + .45 * high + O['snow']
    return dict(lay=lay, gully=gully, cave=cave)
near = grid('near', Z, res, half, facts(Z, res))
fr = 2 * wide / (F.shape[0] - 1); far = grid('far', F, fr, wide, {k: (v + (.5 if k == 'lay' else 0)) for k, v in facts(F, fr).items()}, hole=half - O['lap'] * fr, drop=O['drop'])
print('points', len(near.vertices), len(far.vertices))
def camera_at(q):
    a = math.radians(O['az'] + O['turn'] * (q - .5)); C = Vector((math.sin(a) * O['dist'], math.cos(a) * O['dist'], O['up'])) * U
    return C, (Vector((0, 0, O['aim'])) * U - C).to_track_quat('-Z', 'Y').to_matrix()
def material(name, fine):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); L = t.links.new
    def N(k, **p):
        n = t.nodes.new('ShaderNode' + k)
        for a, b in p.items(): setattr(n, a, b)
        return n
    def math_(op, a, b=0., c=None, clamp=False):
        n = N('Math', operation=op, use_clamp=clamp)
        for i, x in enumerate((a, b, c)):
            if x is None: continue
            if isinstance(x, (int, float)): n.inputs[i].default_value = x
            else: L(x, n.inputs[i])
        return n.outputs[0]
    def attr(k): return N('Attribute', attribute_name=k).outputs['Fac']
    pos = N('NewGeometry').outputs['Position']
    # Break up straight lines: push the lookup position around a little first.
    wn = N('TexNoise'); wn.inputs['Scale'].default_value = .9; wn.inputs['Detail'].default_value = 4; L(pos, wn.inputs['Vector'])
    off = N('VectorMath', operation='SCALE'); sub = N('VectorMath', operation='SUBTRACT'); L(wn.outputs['Color'], sub.inputs[0]); sub.inputs[1].default_value = (.5, .5, .5); L(sub.outputs[0], off.inputs[0]); off.inputs['Scale'].default_value = .55
    ad = N('VectorMath', operation='ADD'); L(pos, ad.inputs[0]); L(off.outputs[0], ad.inputs[1]); warped = ad.outputs[0]
    def mapped(scale, rot=(0, 0, 0), v=None):
        n = N('Mapping'); n.inputs['Scale'].default_value = scale; n.inputs['Rotation'].default_value = rot; L(v or warped, n.inputs['Vector']); return n.outputs[0]
    def noise(v, scale, detail=6, rough=.6, kind='FBM'):
        n = N('TexNoise', noise_type=kind, normalize=(kind == 'FBM')); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; L(v, n.inputs['Vector']); return n.outputs[0]
    def cracks(v, scale):
        n = N('TexVoronoi', feature='DISTANCE_TO_EDGE'); n.inputs['Scale'].default_value = scale; L(v, n.inputs['Vector']); return n.outputs['Distance']
    def ramp(x, stops, mode='LINEAR'):
        n = N('ValToRGB'); e = n.color_ramp.elements; n.color_ramp.interpolation = mode; L(x, n.inputs[0])
        while len(e) > 1: e.remove(e[-1])
        e[0].position = stops[0][0]; e[0].color = (*stops[0][1], 1)
        for p, c in stops[1:]: e.new(p).color = (*c, 1)
        return n.outputs[0]
    def mix(f, a, b, how='MIX'):
        n = N('Mix', data_type='RGBA', blend_type=how); fi, ai, bi = [i for i in n.inputs if i.enabled]
        for x, i in ((f, fi), (a, ai), (b, bi)):
            if isinstance(x, (int, float)): i.default_value = x
            elif isinstance(x, tuple): i.default_value = (*x, 1)
            else: L(x, i)
        return next(o for o in n.outputs if o.enabled)
    tilt = (math.radians(9), math.radians(-14), .4)
    strata = noise(mapped((.35, .35, 5.5), tilt), 1, 7, .62); ribs = noise(mapped((2.6, 2.6, .45)), 1, 7, .6)
    lumps = noise(warped, 3.2, 9, .62); grit = noise(pos, 26, 8, .66)
    blocks = cracks(mapped((1.7, 1.7, 1.0), tilt), 3.4); small = cracks(mapped((1.5, 1.5, 1.), tilt), 13)
    gully, cave = attr('gully'), attr('cave')
    # Snow: laid where the slope lets it stay, with an edge broken by ledges and grit.
    edge = math_('ADD', math_('MULTIPLY', math_('SUBTRACT', strata, .5), 5.), math_('ADD', math_('MULTIPLY', math_('SUBTRACT', lumps, .5), 4.2), math_('MULTIPLY', math_('SUBTRACT', grit, .5), 3.)))
    lay = math_('ADD', attr('lay'), edge)
    up = N('SeparateXYZ'); L(N('NewGeometry').outputs['Normal'], up.inputs[0])
    lay = math_('ADD', lay, math_('MULTIPLY', math_('SUBTRACT', up.outputs['Z'], .62), 2.2))
    snow = N('MapRange', interpolation_type='SMOOTHSTEP'); snow.inputs['From Min'].default_value = -.10; snow.inputs['From Max'].default_value = .32; L(lay, snow.inputs['Value']); snow = snow.outputs[0]
    dust = N('MapRange', interpolation_type='SMOOTHSTEP'); dust.inputs['From Min'].default_value = -2.6; dust.inputs['From Max'].default_value = .1; dust.inputs['To Max'].default_value = .30; L(math_('ADD', lay, math_('MULTIPLY', math_('SUBTRACT', grit, .5), 6)), dust.inputs['Value']); dust = dust.outputs[0]
    rock = ramp(strata, [(.28, (.040, .037, .036)), (.42, (.098, .086, .074)), (.50, (.060, .055, .052)), (.58, (.150, .124, .098)), (.70, (.085, .079, .075))])
    rock = mix(.55, rock, ramp(lumps, [(.3, (.45, .45, .47)), (.5, (.95, .93, .90)), (.72, (1.55, 1.42, 1.25))]), 'MULTIPLY')
    rust = math_('MULTIPLY', math_('SUBTRACT', noise(warped, 1.1, 5, .55), .52, clamp=True), 2.4, clamp=True); rock = mix(rust, rock, (.17, .095, .052))
    rock = mix(.75, rock, ramp(ribs, [(.3, (.50, .50, .53)), (.55, (1., 1., 1.)), (.75, (1.3, 1.26, 1.2))]), 'MULTIPLY')
    rock = mix(.9, rock, ramp(blocks, [(0, (.30, .30, .32)), (.05, (.85, .85, .86)), (.16, (1, 1, 1))]), 'MULTIPLY')
    rock = mix(.6, rock, ramp(small, [(0, (.35, .35, .37)), (.07, (1, 1, 1))]), 'MULTIPLY')
    rock = mix(.8, rock, ramp(grit, [(.3, (.6, .6, .6)), (.7, (1.35, 1.35, 1.35))]), 'MULTIPLY')
    deep = math_('ADD', math_('MULTIPLY', gully, .55), math_('MULTIPLY', cave, .30), clamp=True); rock = mix(deep, rock, (.020, .020, .023))
    rock = mix(dust, rock, (.62, .65, .70))
    white = mix(math_('MULTIPLY', noise(warped, 2.2, 6, .55), .5), (.86, .885, .92), (.72, .765, .83))
    b = N('BsdfPrincipled'); L(mix(snow, rock, white), b.inputs['Base Color'])
    rg = N('MapRange'); rg.inputs['To Min'].default_value = .88; rg.inputs['To Max'].default_value = .58; L(snow, rg.inputs['Value']); L(rg.outputs[0], b.inputs['Roughness']); b.inputs['Specular IOR Level'].default_value = .35
    # Shape, in units of 100 m. Rock stands in ribs, ledges and blocks; snow only ripples.
    body = math_('ADD', math_('MULTIPLY', math_('SUBTRACT', ribs, .5), .115), math_('MULTIPLY', math_('SUBTRACT', strata, .5), .10))
    body = math_('ADD', body, math_('MULTIPLY', math_('SUBTRACT', lumps, .5), .10))
    body = math_('ADD', body, math_('MULTIPLY', math_('MINIMUM', blocks, .12), .20))
    body = math_('ADD', body, math_('ADD', math_('MULTIPLY', math_('MINIMUM', small, .15), .045), math_('MULTIPLY', math_('SUBTRACT', grit, .5), .016)))
    body = math_('MULTIPLY', body, O['amp'])
    if O['big']:                                          # coarse height data: add ridges and gullies it is too blurred to hold
        rg1 = noise(mapped((1, 1, .42)), .62, 8, .56); rg2 = math_('ABSOLUTE', math_('SUBTRACT', noise(mapped((1, 1, .5), (0, 0, 1.1)), 1.25, 7, .55), .5))
        body = math_('ADD', body, math_('MULTIPLY', math_('SUBTRACT', math_('MULTIPLY', math_('SUBTRACT', rg1, .5), 1.1), math_('MULTIPLY', rg2, 1.3)), O['big']))
    rip = math_('ADD', math_('MULTIPLY', math_('SUBTRACT', noise(mapped((1, 2.6, 1), (0, 0, .7), pos), 5, 6, .55), .5), .022), .014)
    hold = math_('SUBTRACT', 1., math_('MULTIPLY', snow, .93)); height = math_('ADD', math_('MULTIPLY', body, hold), math_('MULTIPLY', rip, snow))
    dp = N('Displacement'); dp.inputs['Midlevel'].default_value = 0; dp.inputs['Scale'].default_value = 1 if fine else 1.6; L(height, dp.inputs['Height'])
    # Air between the camera and the slope.
    cd = N('CameraData').outputs['View Distance']; air = math_('SUBTRACT', 1., math_('POWER', 2.71828, math_('MULTIPLY', cd, -1 / 330.)))
    em = N('Emission'); em.inputs['Color'].default_value = AIR; em.inputs['Strength'].default_value = 1
    mx = N('MixShader'); L(air, mx.inputs[0]); L(b.outputs[0], mx.inputs[1]); L(em.outputs[0], mx.inputs[2])
    if O['fly']:
        K = int(O['keys']); view = N('VectorMath', operation='SCALE'); L(N('NewGeometry').outputs['Incoming'], view.inputs[0]); L(N('CameraData').outputs['View Distance'], view.inputs['Scale'])
        eye = N('VectorMath', operation='ADD'); L(pos, eye.inputs[0]); L(view.outputs[0], eye.inputs[1]); ex = N('SeparateXYZ'); L(eye.outputs[0], ex.inputs[0])
        a0, a1 = (math.radians(O['az'] + O['turn'] * q) for q in (-.5, .5)); mid = (a0 + a1) / 2
        # The camera's bearing measured from the middle of the turn, so it never crosses the jump at 180 degrees.
        cx = math_('ADD', math_('MULTIPLY', ex.outputs['X'], math.cos(mid)), math_('MULTIPLY', ex.outputs['Y'], -math.sin(mid))); cz = math_('ADD', math_('MULTIPLY', ex.outputs['X'], math.sin(mid)), math_('MULTIPLY', ex.outputs['Y'], math.cos(mid)))
        where = math_('MULTIPLY', math_('ADD', math_('DIVIDE', math_('ARCTAN2', cx, cz), a1 - a0), .5), K - 1)
        total = colour = None
        for k in range(K):
            C, R = camera_at(k / (K - 1)); right, upw, fwd = R.col[0], R.col[1], -R.col[2]
            to = N('VectorMath', operation='SUBTRACT'); L(pos, to.inputs[0]); to.inputs[1].default_value = C
            def dot(v): n = N('VectorMath', operation='DOT_PRODUCT'); L(to.outputs[0], n.inputs[0]); n.inputs[1].default_value = v; return n.outputs['Value']
            depth = dot(fwd); fl = O['lens'] / 36; uv = N('CombineXYZ')
            L(math_('ADD', math_('MULTIPLY', math_('DIVIDE', dot(right), depth), fl), .5 - O['shift']), uv.inputs[0]); L(math_('ADD', math_('MULTIPLY', math_('DIVIDE', dot(upw), depth), fl * O['w'] / (O['h'] or O['w'] * 9 / 16)), .5), uv.inputs[1])
            def tex(kind, how): n = N('TexImage', interpolation=how, extension='EXTEND'); n.image = bpy.data.images.load(os.path.abspath(out.replace('#', f'{kind}{k}').replace('.png', '.exr')), check_existing=True); n.image.colorspace_settings.name = 'Linear Rec.709' if kind == 'key' else 'Non-Color'; L(uv.outputs[0], n.inputs[0]); return n.outputs[0]
            seen = math_('LESS_THAN', depth, math_('ADD', math_('MULTIPLY', tex('far', 'Closest'), 1.006), .12))
            close = math_('SUBTRACT', 1, math_('ABSOLUTE', math_('SUBTRACT', where, k)), clamp=True)
            spare = math_('MULTIPLY', math_('SUBTRACT', K, math_('ABSOLUTE', math_('SUBTRACT', where, k))), .00002)
            weight = math_('ADD', math_('MULTIPLY', seen, math_('ADD', close, .002)), spare)
            part = N('VectorMath', operation='SCALE'); L(tex('key', 'Cubic'), part.inputs[0]); L(weight, part.inputs['Scale'])
            if colour is None: colour, total = part.outputs[0], weight
            else: ad2 = N('VectorMath', operation='ADD'); L(colour, ad2.inputs[0]); L(part.outputs[0], ad2.inputs[1]); colour = ad2.outputs[0]; total = math_('ADD', total, weight)
        fin = N('VectorMath', operation='SCALE'); L(colour, fin.inputs[0]); L(math_('DIVIDE', 1, total), fin.inputs['Scale']); mx = N('Emission'); L(fin.outputs[0], mx.inputs['Color'])
    o = N('OutputMaterial'); L(mx.outputs[0], o.inputs['Surface']); L(dp.outputs[0], o.inputs['Displacement']); m.displacement_method = 'BOTH' if fine else 'BUMP'; return m
O_BAND = (.55, .35, .62); el = O['el']; day = min(1, max(0, (el - 3) / 25)); AIR = tuple(a * (1 - day) + b * day for a, b in zip((.36, .33, .40), (.38, .52, .78))) + (1,)
if O['night']: AIR = (.010, .017, .036, 1)
near.materials.append(material('near', True)); far.materials.append(material('far', False))
az, e = math.radians(O['sun']), math.radians(el); d = Vector((math.sin(az) * math.cos(e), math.cos(az) * math.cos(e), math.sin(e)))
sl = bpy.data.lights.new('s', 'SUN'); so = bpy.data.objects.new('s', sl); so.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(so)
sl.angle = math.radians(.55); sl.color = tuple(a * (1 - day) + b * day for a, b in zip((1, .44, .18), (1, .93, .84))); sl.energy = (12.5 * (1 - day) + 5.2 * day) * O['power']
wo = bpy.data.worlds.new('w'); s.world = wo; wo.use_nodes = True; t = wo.node_tree; bg = next(n for n in t.nodes if n.type == 'BACKGROUND'); sk = t.nodes.new('ShaderNodeTexSky')
sk.sky_type = 'MULTIPLE_SCATTERING'; sk.sun_disc = False; sk.sun_elevation = e; sk.sun_rotation = az; sk.altitude = 3000; sk.air_density = 1.; sk.aerosol_density = .8; sk.ozone_density = 1.6
# Thin high cloud, drawn on a flat layer overhead so it narrows towards the horizon.
tc = t.nodes.new('ShaderNodeTexCoord'); sx = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(tc.outputs['Generated'], sx.inputs[0])
def wm(op, a, b, c=None):
    n = t.nodes.new('ShaderNodeMath'); n.operation = op
    for i, x in enumerate((a, b, c)):
        if x is None: continue
        if isinstance(x, (int, float)): n.inputs[i].default_value = x
        else: t.links.new(x, n.inputs[i])
    return n.outputs[0]
hz = wm('ADD', wm('MAXIMUM', sx.outputs['Z'], 0), .10); cb = t.nodes.new('ShaderNodeCombineXYZ'); t.links.new(wm('DIVIDE', sx.outputs['X'], hz), cb.inputs[0]); t.links.new(wm('MULTIPLY', wm('DIVIDE', sx.outputs['Y'], hz), 2.6), cb.inputs[1])
cn = t.nodes.new('ShaderNodeTexNoise'); cn.inputs['Scale'].default_value = .55; cn.inputs['Detail'].default_value = 9; cn.inputs['Roughness'].default_value = .62; cn.inputs['Distortion'].default_value = .5; t.links.new(cb.outputs[0], cn.inputs['Vector'])
cr = t.nodes.new('ShaderNodeMapRange'); cr.interpolation_type = 'SMOOTHSTEP'; cr.inputs['From Min'].default_value = .50; cr.inputs['From Max'].default_value = .82; cr.inputs['To Max'].default_value = O['cloud']; t.links.new(cn.outputs[0], cr.inputs['Value'])
cm = t.nodes.new('ShaderNodeMix'); cm.data_type = 'RGBA'; fi, ai, bi = [i for i in cm.inputs if i.enabled]; t.links.new(cr.outputs[0], fi); t.links.new(sk.outputs[0], ai); bi.default_value = tuple(a * (1 - day) + b * day for a, b in zip((1.9, 1.15, .85), (6.5, 6.8, 7.2))) + (1,)
t.links.new(next(o for o in cm.outputs if o.enabled), bg.inputs[0]); bg.inputs[1].default_value = (.25 * (1 - day) + .11 * day) * O['sky']
cam = bpy.data.cameras.new('c'); cam.lens = O['lens']; cam.shift_x = O['shift']; cam.clip_start = .1; cam.clip_end = 2000; co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co
r = s.render; r.engine = 'CYCLES'; r.resolution_x = int(O['w']); r.resolution_y = int(O['h'] or O['w'] * 9 // 16); r.image_settings.file_format = 'PNG'; r.use_persistent_data = True
cy = s.cycles; cy.samples = int(O['samples']); cy.use_adaptive_sampling = True; cy.adaptive_threshold = .05; cy.use_denoising = True; cy.max_bounces = 4; cy.diffuse_bounces = 3; cy.seed = int(O['seed'])
p = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA'):
    try:
        p.compute_device_type = kind; p.get_devices(); g = [x for x in p.devices if x.type == kind]
        if g:
            for x in p.devices: x.use = x.type == kind
            cy.device = 'GPU'; print('device', kind, [x.name for x in g]); break
    except TypeError: pass
if O['night']:
    sl.color = (.62, .74, 1); sl.energy = .95 * O['power']; bg.inputs[1].default_value = 1
    dirv = tc.outputs['Generated']; vo = t.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 170; t.links.new(dirv, vo.inputs['Vector']); bright = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(vo.outputs['Color'], bright.inputs[0])
    size = wm('MULTIPLY', wm('POWER', bright.outputs[0], 9), .085); star = wm('MULTIPLY', wm('MAXIMUM', wm('SUBTRACT', 1, wm('DIVIDE', vo.outputs['Distance'], wm('ADD', size, .022))), 0), wm('ADD', wm('MULTIPLY', wm('POWER', bright.outputs[0], 14), 5), .10))
    # A faint band of the Milky Way, broken by dust.
    ma = t.nodes.new('ShaderNodeVectorMath'); ma.operation = 'DOT_PRODUCT'; t.links.new(dirv, ma.inputs[0]); ma.inputs[1].default_value = Vector(O_BAND).normalized()
    mn = t.nodes.new('ShaderNodeTexNoise'); mn.inputs['Scale'].default_value = 5; mn.inputs['Detail'].default_value = 10; mn.inputs['Roughness'].default_value = .62; t.links.new(dirv, mn.inputs['Vector'])
    band = wm('MULTIPLY', wm('POWER', 2.71828, wm('MULTIPLY', wm('POWER', ma.outputs['Value'], 2), -22)), wm('MULTIPLY', wm('MAXIMUM', wm('SUBTRACT', mn.outputs[0], .33), 0), .16))
    low = wm('MULTIPLY', wm('POWER', 2.71828, wm('MULTIPLY', wm('MAXIMUM', sx.outputs['Z'], 0), -5)), .035)
    cc = t.nodes.new('ShaderNodeCombineColor'); t.links.new(wm('ADD', wm('ADD', wm('MULTIPLY', low, .55), wm('MULTIPLY', band, .92)), wm('ADD', star, .0045)), cc.inputs[0]); t.links.new(wm('ADD', wm('ADD', wm('MULTIPLY', low, .85), band), wm('ADD', star, .0085)), cc.inputs[1]); t.links.new(wm('ADD', wm('ADD', wm('MULTIPLY', low, 1.3), wm('MULTIPLY', band, 1.25)), wm('ADD', wm('MULTIPLY', star, 1.08), .020)), cc.inputs[2]); t.links.new(cc.outputs[0], bg.inputs[0])
s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = O['exp']
import OpenImageIO as oiio
def shoot(q, path):
    co.location, m = camera_at(q); co.rotation_euler = m.to_euler(); r.filepath = os.path.abspath(path); k = time.time(); bpy.ops.render.render(write_still=True); print('FRAME', os.path.basename(path), 'seconds', round(time.time() - k), flush=True)
n = int(O['frames']); K = int(O['keys'])
if O['fly']:
    cy.use_denoising = False; cy.use_adaptive_sampling = False; cy.max_bounces = 0
    span = range(int(O['first']), int(O['last'] or n))
    for i in [i for i in span if i % 2 == 0] + [i for i in span if i % 2]:   # every second one first, so a stopped run still leaves an even film
        p = out.replace('#', f'{i:04d}')
        if not os.path.exists(p): shoot(i / (n - 1), p)
elif n > 1:                                                # the key pictures, with how far away everything is
    s.view_layers[0].use_pass_z = True; r.image_settings.media_type = 'MULTI_LAYER_IMAGE'; r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; r.image_settings.color_depth = '32'
    for k in range(K):
        ck, cf = (os.path.abspath(out.replace('#', f'{x}{k}').replace('.png', '.exr')) for x in ('key', 'far'))
        if os.path.exists(cf): continue
        t0 = out.replace('#', f'raw{k}').replace('.png', '.exr'); shoot(k / (K - 1), t0)
        part = {}; i = 0; inp = oiio.ImageInput.open(os.path.abspath(t0))
        while inp.seek_subimage(i, 0): part[inp.spec().get_string_attribute('name').split('.')[-1]] = inp.read_image(i, 0, 0, 99, oiio.FLOAT); i += 1
        inp.close(); rgb = np.ascontiguousarray(part['Combined'][:, :, :3]); z = part['Depth'].reshape(rgb.shape[0], rgb.shape[1], 1)
        for path, arr in ((ck, rgb), (cf, np.repeat(np.minimum(z, 1e6), 3, 2))): w_ = oiio.ImageBuf(arr.copy()); w_.set_write_format(oiio.FLOAT if path == cf else oiio.HALF); w_.write(path)
        os.remove(os.path.abspath(t0))
else: shoot(.5, out)
