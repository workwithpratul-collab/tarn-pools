"""Tarn Pools: the pool cut open from the side, from the terrace down to the clay. One tall picture. entries {w,h,spp,out,kind:day|dusk}"""
exec(compile(open(D + "/base.py", encoding="utf8").read(), "base", "exec"))
HW = 2.15; Z0 = -2.45; BACK = 4.2; TH = .24   # half width, floor, back wall, shell thickness
def prof(off=0, top=-.0, n=14, r=.55):
    """Inside line of the shell, wall to wall, with the big radius a sprayed shell has. off pushes it outwards."""
    L = [(-HW - off, top)]; rr = r + off
    for i in range(n + 1): a = pi + pi / 2 * i / n; L.append((-HW + r + rr * math.cos(a), Z0 + r + rr * math.sin(a)))
    for i in range(n + 1): a = 1.5 * pi + pi / 2 * i / n; L.append((HW - r + rr * math.cos(a), Z0 + r + rr * math.sin(a)))
    return L + [(HW + off, top)]
def sweep(A, B, y0, y1, m, name, inner=None):
    """A solid between two lines A (inside) and B (outside), from y0 to y1; the cut face looks at us."""
    n = len(A); v = [(x, y0, z) for x, z in A] + [(x, y0, z) for x, z in B] + [(x, y1, z) for x, z in A] + [(x, y1, z) for x, z in B]
    f = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]; o = add(name, v, f, m); add(name + "in", v, [(i, 2 * n + i, 2 * n + i + 1, i + 1) for i in range(n - 1)], inner or m, True, .4); add(name + "end", v, [(0, n, 3 * n, 2 * n), (n - 1, 3 * n - 1, 4 * n - 1, 2 * n - 1)], m); return o
def slab(z0, z1, m, hw=2.0, d=1.5, y=.15, rough=0, name="slab", bev=.012):
    o = box(-hw, hw, y, y + d, z0, z1, m, bev, name)
    if rough:
        s = o.modifiers.new("s", "SUBSURF"); s.subdivision_type = "SIMPLE"; s.levels = s.render_levels = 7; t = bpy.data.textures.new("n", "CLOUDS"); t.noise_scale = .12; t.noise_depth = 4; dd = o.modifiers.new("d", "DISPLACE"); dd.texture = t; dd.strength = rough; dd.mid_level = .5; dd.texture_coords = "GLOBAL"; o.modifiers.move(len(o.modifiers) - 1, len(o.modifiers) - 1)
    return o
def rebar(z, m, hw=2.0, y0=.15, d=1.5, s=.2, r=.0085):
    P = []; n = int(2 * hw / s); k = int(d / s)
    def bar(a, b):
        v, f = tubev([Vector(a).lerp(Vector(b), i / 60) for i in range(61)], r, 7); return [(x[0] + 0, x[1], x[2]) for x in v], f
    for i in range(n + 1): x = -hw + 2 * hw * i / n; P.append(bar((x, y0 - .05, z), (x, y0 + d + .05, z)))
    for j in range(k + 1): y = y0 + d * j / k; P.append(bar((-hw - .06, y, z + 2 * r), (hw + .06, y, z + 2 * r)))
    merge("rebar", P, m)
    T = []   # tie wire at every crossing we can see
    for i in range(n + 1):
        for j in range(3): x, y = -hw + 2 * hw * i / n, y0 + d * j / k; T.append(tubev([(x - .014, y - .014, z - .004), (x, y, z + 3.4 * r), (x + .014, y + .014, z - .004), (x + .02, y + .03, z + .02)], .0012, 5))
    merge("ties", T, mat("wire", (.10, .09, .08), .5, .8))
def gravel(z0, z1, hw=2.0, y0=.15, d=1.5, n=10500):
    base = []; cs = [mat("gr%d" % i, c, .85, bump=.4, bs=40) for i, c in enumerate(((.42, .39, .34), (.30, .285, .26), (.52, .47, .39), (.20, .19, .18)))]
    for i in range(12):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1); o = bpy.context.object; sd = R.uniform(0, 50)
        for v in o.data.vertices: q = v.co.normalized(); v.co = q * (.78 + .5 * noise.noise(q * 1.3 + Vector((sd, 0, 0)))); v.co.x *= 1.25; v.co.z *= .8
        o.data.materials.append(cs[i % 4]); o.data.shade_smooth(); col.objects.unlink(o) if o.name in col.objects else None; base.append(o)
    for i in range(n):
        face = R.random() < .45; x = R.uniform(-hw, hw); z = z0 + (z1 - z0) * R.random(); y = y0 + (R.uniform(-.015, .05) if face else d * R.random()); z = z if face else z1 + R.uniform(-.03, .01); inst(base[R.randrange(12)], (x, y, z), R.uniform(0, 6), R.uniform(.011, .024), R.uniform(0, 6), R.uniform(0, 6))
def text(s, x, y, z, size, m, bold=True):
    c = bpy.data.curves.new("t", "FONT"); c.body = s; c.size = size; c.align_x = "CENTER"; c.align_y = "CENTER"; c.extrude = .0012; c.offset = .004; fp = os.path.join(D, "Overpass-Heavy.ttf")
    if os.path.exists(fp): c.font = bpy.data.fonts.load(fp, check_existing=True)
    c.materials.append(m); o = bpy.data.objects.new("t", c); o.location = (x, y, z); o.rotation_euler = (pi / 2, 0, 0); col.objects.link(o); return o
def build(q):
    reset(); dusk = q.get("kind") == "dusk"
    pl = mat("plasterin", (.80, .79, .76), .6, bump=.06, bs=80); gun = mat("gunite", (.52, .51, .48), .92, tex="rough_concrete", ts=1.1, tint=1.15); soil = mat("soil", (1., .82, .66), .95, tex="excavated_soil_wall", ts=.55, tint=.8); st = mat("steel", (.26, .13, .07), .75, .6, bump=.5, bs=260); pvc = mat("pvc", (.82, .82, .80), .28, coat=.3); cp = mat("coping", (.70, .63, .52), .5, bump=.25, bs=26); pv = mat("pave", (.64, .57, .46), .6, bump=.3, bs=20); sand = mat("sand", (.60, .47, .31), .95, bump=.6, bs=500)
    A, B0, B = prof(0), prof(.016), prof(TH); sweep(A, B0, 0, BACK, mat("plcut", (.86, .85, .81), .7), "plaster", pl); sweep(B0, B, 0, BACK, gun, "shell")
    C = prof(TH + .13); sweep(B, C, 0, BACK, mat("gbed", (.36, .33, .29), .95, tex="gravel_floor", ts=1.3), "bed")
    add("backwall", [(x, BACK, z) for x, z in A], [tuple(range(len(A)))], pl)
    P = []   # steel inside the cut shell: a bar along it, and bar ends every 20 cm
    mid = prof(TH / 2); P.append(tubev([(x, -.004, z) for x, z in mid[1:-1]], .009, 7)); merge("bar", P, st); d = 0; dots = []
    for i in range(1, len(mid)):
        a, b = Vector((mid[i - 1][0], 0, mid[i - 1][1])), Vector((mid[i][0], 0, mid[i][1])); L = (b - a).length; t = .1 - d
        while t < L: p = a.lerp(b, t / L); dots.append(tubev([(p.x, -.006, p.z + .02), (p.x, .1, p.z + .02)], .009, 10)); dots.append(([(p.x + .009 * math.cos(j * pi / 5), -.0061, p.z + .02 + .009 * math.sin(j * pi / 5)) for j in range(10)], [tuple(range(10))[::-1]])); t += .2
        d = L - t + .2 if t - L > 0 else 0; d = max(0, .2 - (t - L)) - .1 if False else (L - (t - .2))
        d = d - .1
    merge("ends", dots, mat("steelcut", (.32, .24, .19), .4, .9))
    # tile at the water line, and the depth marks set into the back wall
    tm = mat("tile", (.13, .27, .33), .15, coat=.4); tm2 = mat("tile2", (.26, .41, .45), .15, coat=.4); a, b = [], []
    for iz in range(4):
        for ix in range(int(2 * HW / .05)): x = -HW + .05 * ix + .026; z = -.02 - .05 * iz; (a if R.random() < .55 else b).append(([(x - .0238, BACK - .006, z - .0476), (x + .0238, BACK - .006, z - .0476), (x + .0238, BACK - .006, z), (x - .0238, BACK - .006, z)], [(0, 1, 2, 3)]))
    merge("ta", a, tm, False); merge("tb", b, tm2, False)
    wt = mat("marktile", (.88, .88, .85), .18, coat=.5); ink = mat("ink", (.02, .06, .09), .3, coat=.4)
    for z, s in ((-.62, "3 FT"), (-1.3, "5 FT"), (-2.0, "8 FT")):
        for i in range(4): x = -.30 + .2 * i; box(x - .097, x + .097, BACK - .012, BACK, z - .147, z + .147, wt, .003)
        text(s, 0, BACK - .0135, z, .285, ink)
    for x in (-1.45, 1.45): q1 = turn([(.0, .0), (.095, .0), (.12, .018), (.12, .03), (.0, .034)], mat("lens", (.8, .85, .85), .1, emit=(1, .82, .6), power=14 if dusk else 1.2), (x, BACK, -1.05), 40); q1.rotation_euler = (pi / 2, 0, 0)
    # terrace: slab on sand on soil, both sides and behind
    for s in (-1, 1):
        x0 = s * (HW - .035); x1 = s * (HW + .33); box(min(x0, x1), max(x0, x1), 0, BACK + .3, -.055, .022, cp, .018)
        k = 0; x = HW + .335
        while x < 7: w = .9; a, b = sorted((s * x, s * (x + w))); box(a + .003, b - .003, 0, 2.0, -.05, 0, pv, .004); box(a + .003, b - .003, 2.006, 4.4, -.05, 0, pv, .004); x += w
        a, b = sorted((s * (HW + TH), s * 7)); box(a, b, .003, 12, -.11, -.05, sand, 0); box(a, b, .006, 12, -.30, -.11, mat("gbed", (1, 1, 1)), 0); add("soilface", [(a, .009, -9), (b, .009, -9), (b, .009, -.3), (a, .009, -.3)], [(0, 1, 2, 3)], soil)
    box(-HW - .33, HW + .33, BACK - .035, BACK + .33, -.055, .022, cp, .018)
    lw = mat("lawn", (.62, .86, .42), .9, tex="leafy_grass", ts=.42, tint=.9); add("lawn", [(-70, 4.9, -.03), (70, 4.9, -.03), (70, 160, -.03), (-70, 160, -.03)], [(0, 1, 2, 3)], lw); box(-7, 7, BACK + .33, 4.95, -.05, 0, pv, .004)
    # planting and trees behind the terrace
    s1, s2, g2, g1, t1, t2 = scan("searsia_lucida", 1.2), scan("searsia_burchellii", 1.0), scan("grass_medium_02", .8), scan("grass_medium_01", .55), scan("island_tree_02", 7.6), scan("jacaranda_tree", 9.5)
    for i in range(46):
        o = (s1, g2, s2, g1)[i % 4]
        if o: inst(o, (-6.4 + 12.8 * i / 46 + R.uniform(-.1, .1), 5.5 + R.uniform(-.2, .5), -.03), R.uniform(0, 6), R.uniform(.7, 1.1))
    for o, x, y, s, r in ((t1, -5.8, 13, 1., .5), (t1, 6.6, 15, 1.05, 2.2), (t2, 1.2, 24, 1., 1.), (t2, -9, 26, 1.1, 3.), (t1, -1.6, 34, 1.2, 4.), (t2, 9, 30, 1.2, 5.)): o and inst(o, (x, y, -.1), r, s)
    for i in range(26): o = (t1, t2)[i % 2]; o and inst(o, (R.uniform(-46, 46), R.uniform(44, 90), -.2), R.uniform(0, 6), R.uniform(1, 1.5))
    pt = scan("planter_pot_clay", .46)
    if pt: inst(pt, (HW + .95, 3.0, 0)); g2 and inst(g2, (HW + .95, 3.0, .4), 1, .75)
    # ---- opened out below the floor: each layer on its own
    add("earth", [(-7, 2.6, -9), (7, 2.6, -9), (7, 2.6, Z0 - TH - .1), (-7, 2.6, Z0 - TH - .1)], [(0, 1, 2, 3)], soil); hw = 1.9
    slab(-3.30, -3.284, mat("plcut", (.86, .85, .81), .7), hw, name="L1", bev=.003)
    slab(-4.02, -3.80, gun, hw, rough=.016, name="L2"); rebar(-4.52, st, hw); rebar(-4.62, st, hw)
    for x in (-1.2, -.35, .5, 1.3): tube([(x, -.02, -5.12), (x, 1.75, -5.12)], .030, pvc, 24); 
    tube([(-1.95, .75, -5.12), (1.95, .75, -5.12)], .038, pvc, 24); [turn([(.030, -.07), (.045, -.07), (.045, .07), (.030, .07)], pvc, (0, 0, 0), 24).__setattr__("matrix_world", Matrix.Translation((x, .75, -5.12)) @ Matrix.Rotation(pi / 2, 4, "X")) for x in (-1.2, -.35, .5, 1.3)]; [turn([(.038, -.08), (.053, -.08), (.053, .08), (.038, .08)], pvc, (0, 0, 0), 24).__setattr__("matrix_world", Matrix.Translation((x, .75, -5.12)) @ Matrix.Rotation(pi / 2, 4, "Y")) for x in (-1.2, -.35, .5, 1.3)]
    for x in (-1.2, .5): turn([(.0, -5.0), (.10, -5.0), (.10, -5.02), (.075, -5.05), (.05, -5.12), (.0, -5.12)], pvc, (x, .35, 0), 36)
    gravel(-5.78, -5.62, hw); slab(-5.77, -5.66, mat("gbed", (1, 1, 1)), hw - .02, 1.46, .17, name="L5")
    # light: hot afternoon above, a soft studio light below ground
    if dusk: hdri("qwantani_dusk_2_puresky", .5, 200, (.8, .88, 1.2)); [area((x, BACK - .15, -1.05), (x, 0, -1.4), 150, (1, .82, .62), .25, .25, 0) for x in (-1.45, 1.45)]
    else: hdri("kloofendal_48d_partly_cloudy_puresky", .55, 150, (.9, .98, 1.1), (-150, 46, 5.4, (1, .9, .76), .5))
    area((-2.6, -3.2, -2.6), (0, .8, -4.7), 120, (1, .88, .74), 1.6, 3.2, 0, 1.6); area((3.2, -2.6, -5.2), (0, .8, -4.6), 40, (.72, .84, 1), 1.6, 2.6, 0, 1.6); area((0, -5, -1.0), (0, 2, -1.4), 26, (.9, .97, 1), 3.4, 1.6, 0)
    H = 8.5; W = H * q["w"] / q["h"]; dist = 13; cz = .9; c = camera((0, -dist, cz), (0, 0, cz), 2 * math.degrees(math.atan(H / 2 / dist)), True, (0, (2.2 - H / 2 - cz) / H)); shoot(q)
run(build)
