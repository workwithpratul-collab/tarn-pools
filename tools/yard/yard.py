"""Tarn Pools: the backyard. entries {shape:long|spa|free, stone:cream|grey, time:day|dusk, cam:d|p, w,h,spp,out, mirror?}"""
exec(compile(open(D + "/base.py", encoding="utf8").read(), "base", "exec"))
CAM = {"d": ((0, 0, 2.05), 70, -3.9, False), "p": ((0, .4, 2.15), 64, -8.0, True)}   # place, angle of view, tilt
FAR = 16.6; NEAR = 4.4
def rbox(x, y, cx, cy, hx, hy, r): dx, dy = abs(x - cx) - hx + r, abs(y - cy) - hy + r; return math.hypot(max(dx, 0), max(dy, 0)) + min(max(dx, dy), 0) - r
def sm(a, b, k): h = max(0, min(1, .5 + .5 * (b - a) / k)); return b * (1 - h) + a * h - k * h * (1 - h)
SDF = {"long": lambda x, y: rbox(x, y, 0, 10.5, 2.35, 6.1, .12), "spa": lambda x, y: min(rbox(x, y, 0, 10.5, 2.35, 6.1, .12), rbox(x, y, 3.3, 14.3, 1.7, 2.3, .12)), "free": lambda x, y: sm(math.hypot(x + .35, (y - 7.6) * .86) - 2.75, math.hypot((x - .75) * .8, y - 13.2) - 3.05, 1.6)}
HUB = {"long": (0, 10.5), "spa": (1.3, 14.2), "free": (.2, 10.4)}
def depth(x, y, k):
    """Metres of water: a shelf and steps at the far end, eight feet nearest the camera."""
    if k == "spa" and x > 1.62 and y > 12: return .5
    d = 1.07 + max(0, min(1, (12.4 - y) / 5.2)) * 1.37; s = (FAR if k != "free" else 16.2) - y
    if s < 1.6: d = min(d, .28 if s < .75 else .56 if s < 1.1 else .82 if s < 1.45 else 1.07)
    return d
def base(x, y): return 1.07 + max(0, min(1, (12.4 - y) / 5.2)) * 1.37
def contour(k, off=0, n=1080):
    f, (hx, hy), P = SDF[k], HUB[k], []
    for i in range(n):
        a = 2 * pi * i / n; c, s = math.cos(a), math.sin(a); lo, hi = 0, 14
        for _ in range(40):
            m = (lo + hi) / 2
            if f(hx + c * m, hy + s * m) - off < 0: lo = m
            else: hi = m
        P.append((hx + c * lo, hy + s * lo))
    return P
def ring(A, za, B, zb, m, name, smooth=True):
    n = len(A); return add(name, [(x, y, za if not callable(za) else za(x, y)) for x, y in A] + [(x, y, zb if not callable(zb) else zb(x, y)) for x, y in B], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m, smooth, .5)
def tile(kind):
    if "tile" in M: return M["tile"]
    m = mat("tile", (.16, .30, .36), .16, coat=.4); n, l = m.node_tree.nodes, m.node_tree.links; b = n["Principled BSDF"]; g = n.new("ShaderNodeNewGeometry"); s = n.new("ShaderNodeSeparateXYZ"); a = n.new("ShaderNodeMath"); a.operation = "ADD"; c = n.new("ShaderNodeCombineXYZ"); l.new(g.outputs["Position"], s.inputs[0]); l.new(s.outputs[0], a.inputs[0]); l.new(s.outputs[1], a.inputs[1]); l.new(a.outputs[0], c.inputs[0]); l.new(s.outputs[2], c.inputs[1]); t = n.new("ShaderNodeTexBrick"); t.offset = 0; l.new(c.outputs[0], t.inputs[0])
    for i, v in (("Color1", (.10, .22, .28, 1)), ("Color2", (.24, .38, .42, 1)), ("Mortar", (.55, .55, .5, 1)), ("Scale", 1.), ("Mortar Size", .0022), ("Brick Width", .05), ("Row Height", .05)): t.inputs[i].default_value = v
    l.new(t.outputs[0], b.inputs["Base Color"]); return m
def shell(k):
    P = contour(k); pl = mat("plasterin", (.80, .79, .76), .62, bump=.05, bs=90); n = len(P); hx, hy = HUB[k]; T = 150; v, f = [], []
    for j in range(T + 1): t = (j / T) ** .8; v += [(hx + (x - hx) * t, hy + (y - hy) * t, -base(hx + (x - hx) * t, hy + (y - hy) * t)) for x, y in P]
    for j in range(T): f += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    add("floor", v, f, pl, True, .4); e = FAR if k != "free" else 16.2; X = 1.62 if k == "spa" else 6
    for a, z in ((1.45, .82), (1.1, .56), (.75, .28)): box(-6, X, e - a, e + 3, -3, -z, pl, .02, "step")
    if k == "spa": box(1.62, 6, 12, 20, -3, -.5, pl, .02, "ledge")
    ring(P, -.19, P, lambda x, y: -2.6, pl, "wall"); ring(P, .0, P, -.19, tile("t"), "tileband")
    fit = mat("fit", (.5, .5, .48), .3, 1); turn([(0, .0), (.1, .0), (.11, .012), (.0, .02)], fit, (hx if k != "spa" else 0, 8.2, -depth(0, 8.2, k)), 32)
STONE = {"cream": ("stadium_limestone_gravel_floor", (1., .93, .82)), "grey": ("slate_floor_02", (.9, .92, .95))}
def paving(kind):
    """Large sawn stone slabs with real joints, each its own shade."""
    if "paving" in M: return M["paving"]
    c = (.56, .485, .375) if kind == "cream" else (.23, .235, .235); m = mat("paving", c, .62); n, l = m.node_tree.nodes, m.node_tree.links; b = n["Principled BSDF"]; g = n.new("ShaderNodeNewGeometry"); t = n.new("ShaderNodeTexBrick"); t.offset = .5; l.new(g.outputs["Position"], t.inputs[0]); k = .2 if kind == "cream" else .2
    for i, v in (("Color1", (*[x * (1 - k) for x in c], 1)), ("Color2", (*[min(1, x * (1 + k)) for x in c], 1)), ("Mortar", (*[x * .33 for x in c], 1)), ("Scale", 1.), ("Mortar Size", .005), ("Brick Width", 1.22), ("Row Height", .61), ("Mortar Smooth", .2)): t.inputs[i].default_value = v
    z = n.new("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = 2.6; z.inputs["Detail"].default_value = 12; z.inputs["Roughness"].default_value = .68; l.new(g.outputs["Position"], z.inputs[0]); mr = n.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = .3; mr.inputs["From Max"].default_value = .72; mr.inputs["To Min"].default_value = .74; mr.inputs["To Max"].default_value = 1.2; l.new(z.outputs[0], mr.inputs[0]); x = n.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1; l.new(t.outputs[0], x.inputs[6]); l.new(mr.outputs[0], x.inputs[7]); l.new(x.outputs[2], b.inputs["Base Color"])
    p = n.new("ShaderNodeTexNoise"); p.inputs["Scale"].default_value = 38; p.inputs["Detail"].default_value = 8; l.new(g.outputs["Position"], p.inputs[0]); q = n.new("ShaderNodeMath"); q.operation = "MULTIPLY_ADD"; q.inputs[1].default_value = -.9; l.new(t.outputs[1], q.inputs[0]); l.new(p.outputs[0], q.inputs[2]); u = n.new("ShaderNodeBump"); u.inputs["Strength"].default_value = .55; u.inputs["Distance"].default_value = .006; l.new(q.outputs[0], u.inputs["Height"]); l.new(u.outputs[0], b.inputs["Normal"]); return m
def deck(k, stone):
    pv = paving(stone); O = contour(k, .34); W = 9.5
    o = wallcurve([(-W, -4), (W, -4), (W, 24.2), (-W, 24.2)], [O], pv, .12, 0, "deck"); o.location = (0, 0, -.06)
    c = (.70, .63, .52) if stone == "cream" else (.30, .305, .30); cp = mat("coping", c, .5, bump=.25, bs=26); prof = [(-.025, -.055), (-.032, -.03), (-.025, .0), (-.008, .016), (.03, .022), (.335, .022), (.345, .012), (.345, -.03)]; R0 = [contour(k, a) for a, _ in prof]; n = len(R0[0])
    add("coping", [(x, y, z) for L, (_, z) in zip(R0, prof) for x, y in L], [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)], cp, True, .8)
    P = contour(k, .16); L = 0; jt = []   # joints between the coping stones
    for i in range(len(P)):
        a, b = Vector(P[i]), Vector(P[(i + 1) % len(P)]); L += (b - a).length
        if L > .74: L = 0; d = (b - a).normalized(); q = Vector((-d.y, d.x)); v = [a + q * .19 - d * .003, a + q * .19 + d * .003, a - q * .19 + d * .003, a - q * .19 - d * .003]; jt.append(([(p.x, p.y, .0226) for p in v], [(0, 1, 2, 3)]))
    merge("joints", jt, mat("joint", [x * .35 for x in c], .9), False)
def lawn():
    g = mat("lawn", (.62, .86, .42), .9, tex="leafy_grass", ts=.42, tint=.9); H = 190
    v, f, N = [], [], 90   # the ground rises into wooded hills
    for j in range(N + 1):
        for i in range(N + 1): x, y = (i / N - .5) * 2 * H * 1.4, 60 + j / N * 330; r = max(0, (y - 62) / 300); v.append((x, y, -.09 + 46 * r ** 1.35 * (.55 + .75 * noise.noise((x * .009, y * .008, 3.1)) + .16 * math.cos(x * .013 + 1))))
    add("lawn", v, [(j * (N + 1) + i, j * (N + 1) + i + 1, (j + 1) * (N + 1) + i + 1, (j + 1) * (N + 1) + i) for j in range(N) for i in range(N)], g, True, 3.)
    for x0, x1, y0, y1 in ((-60, -9.5, -4, 24.2), (9.5, 60, -4, 24.2), (-60, 60, 24.2, 60.2), (-60, 60, -20, -4)): add("lawn", [(x0, y0, -.09), (x1, y0, -.09), (x1, y1, -.09), (x0, y1, -.09)], [(0, 1, 2, 3)], g)
    blade = mat("blade", (.12, .215, .04), .5, trans=.4, var=.3); tiles = []
    for t in range(4):
        v, f = [], []
        for i in range(5600):
            x, y = R.uniform(-.5, .5), R.uniform(-.5, .5); h = R.uniform(.03, .066); a = R.uniform(0, 2 * pi); w = R.uniform(.0016, .003); q = R.uniform(0, .03); dx, dy = math.cos(a), math.sin(a); b = len(v); v += [(x - dy * w, y + dx * w, 0), (x + dy * w, y - dx * w, 0), (x + dx * q * .4 + dy * w * .8, y + dy * q * .4 - dx * w * .8, h * .6), (x + dx * q * .4 - dy * w * .8, y + dy * q * .4 + dx * w * .8, h * .6), (x + dx * q, y + dy * q, h)]; f += [(b, b + 1, b + 2, b + 3), (b + 3, b + 2, b + 4)]
        tiles.append(add(f"g{t}", v, f, blade, True, 3., False))
    for iy in range(4, 46):
        for ix in range(9, 12 + iy):
            for s in (-1, 1): hidemir(inst(tiles[R.randrange(4)], (s * (ix + 1.02), iy + .5, -.085), R.randrange(4) * pi / 2, (1, 1, R.uniform(.85, 1.25))))
GROUND = []
def hidemir(o): GROUND.append(o); return o
def house(dusk):
    Y = 27.5; ls = mat("limestone", (1., .93, .82), .8, tex="white_sandstone_blocks_02", ts=.42, tint=1.05); wd = mat("cedar", (.62, .40, .24), .55, tex="wood_planks", ts=.5, tint=.9); bk = mat("blacksteel", (.018, .018, .02), .38, .4); rf = mat("metalroof", (.13, .135, .14), .34, .85, bump=.02, bs=3); wh = mat("ceil", (.72, .66, .58), .8); fl = mat("floorin", (.5, .36, .24), .3, tex="wood_floor", ts=.4)
    gl = mat("glass", (1, 1, 1), 0.); gl.node_tree.nodes["Principled BSDF"].inputs["Transmission Weight"].default_value = 1; gl.node_tree.nodes["Principled BSDF"].inputs["IOR"].default_value = 1.02; gl.node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = .55; gl.node_tree.nodes["Principled BSDF"].inputs["Coat Roughness"].default_value = .0
    X0, X1, E, RZ = -8.6, 6.2, 3.35, 5.9
    box(X0, X1, Y, Y + 9, -.1, .05, fl, 0); box(X0, X1, Y + 6.4, Y + 6.6, 0, E, mat("backwall", (.70, .64, .55), .85, tex="white_plaster_rough_01", ts=.4), 0); [box(x - .18, x + .18, Y, Y + 9, 0, E, ls, .01) for x in (X0, X1)]; box(X0, X1, Y, Y + 8, E - .05, E, wh, 0)
    n = 6; bw = (X1 - X0 - 3.4) / n
    for i in range(n + 1): x = X0 + 1.7 + bw * i; box(x - .035, x + .035, Y - .04, Y + .06, 0, E - .35, bk, .004)
    for z in (.02, 2.45, E - .37): box(X0 + 1.7, X1 - 1.7, Y - .04, Y + .06, z, z + .07, bk, .004)
    add("pane", [(X0 + 1.7, Y, 0), (X1 - 1.7, Y, 0), (X1 - 1.7, Y, E - .35), (X0 + 1.7, Y, E - .35)], [(0, 1, 2, 3)], gl)
    box(X0, X0 + 1.7, Y - .12, Y + .1, 0, E, ls, .01); box(X1 - 1.7, X1, Y - .12, Y + .1, 0, E, ls, .01); box(X0, X1, Y - .08, Y + .1, E - .32, E, wd, .01)
    # roof: standing seams, low pitch, deep porch
    def slope(x0, x1, y0, z0, y1, z1, seam=.42):
        th = .07; add("roof", [(x0, y0, z0), (x1, y0, z0), (x1, y1, z1), (x0, y1, z1), (x0, y0, z0 - th), (x1, y0, z0 - th), (x1, y1, z1 - th), (x0, y1, z1 - th)], [(0, 1, 2, 3), (5, 4, 7, 6), (4, 5, 1, 0), (1, 5, 6, 2), (3, 2, 6, 7), (4, 0, 3, 7)], rf); N = int((x1 - x0) / seam)
        for i in range(N + 1): x = x0 + (x1 - x0) * i / N; add("seam", [(x - .012, y0, z0), (x + .012, y0, z0), (x + .012, y1, z1), (x - .012, y1, z1), (x - .012, y0, z0 + .045), (x + .012, y0, z0 + .045), (x + .012, y1, z1 + .045), (x - .012, y1, z1 + .045)], [(4, 5, 6, 7), (0, 4, 7, 3), (1, 2, 6, 5), (0, 1, 5, 4)], rf)
    slope(X0 - .7, X1 + .7, Y - 3.6, E - .42, Y + 4.4, RZ); slope(X0 - .7, X1 + .7, Y + 9.6, E, Y + 4.4, RZ)
    for i in range(int((X1 - X0 + 1.4) / .9) + 1): x = X0 - .7 + .9 * i; add("rafter", [(x - .04, Y - 3.55, E - .67), (x + .04, Y - 3.55, E - .67), (x + .04, Y + .3, E + .85), (x - .04, Y + .3, E + .85), (x - .04, Y - 3.55, E - .5), (x + .04, Y - 3.55, E - .5), (x + .04, Y + .3, E + 1.0), (x - .04, Y + .3, E + 1.0)], [(0, 3, 2, 1), (0, 1, 5, 4), (0, 4, 7, 3), (1, 2, 6, 5)], wd)
    box(X0 - .5, X1 + .5, Y - 3.35, Y - 3.13, E - .92, E - .62, wd, .01)
    for x in (X0 + .1, X0 + 4.9, X1 - 4.9, X1 - .1): box(x - .11, x + .11, Y - 3.35, Y - 3.13, 0, E - .9, wd, .008); box(x - .24, x + .24, Y - 3.48, Y - 3.0, 0, .85, ls, .02)
    box(-1.2 + 9.6, -1.2 + 10.9, Y + 1.2, Y + 2.3, 0, 7.4, ls, .02)   # chimney
    x0, x1 = X1 + .3, X1 + 8.6; box(x0, x1, Y + 1.8, Y + 8, 0, 3.0, ls, .02); box(x0 - .3, x1 + .35, Y + 1.4, Y + 8.3, 3.0, 3.22, bk, .01); box(x0 + 1.4, x0 + 4.8, Y + 1.74, Y + 1.8, .9, 2.45, bk, .01); add("p2", [(x0 + 1.5, Y + 1.72, 1.), (x0 + 4.7, Y + 1.72, 1.), (x0 + 4.7, Y + 1.72, 2.35), (x0 + 1.5, Y + 1.72, 2.35)], [(0, 1, 2, 3)], gl); [box(x0 + 1.4 + 1.13 * i - .02, x0 + 1.4 + 1.13 * i + .02, Y + 1.70, Y + 1.76, .9, 2.45, bk, 0) for i in (1, 2)]; box(x0 + .5, x1 - .3, Y + 5.0, Y + 5.1, 0, 3, wh, 0)
    # life inside
    s = scan("modern_arm_chair_01", .82); t = scan("dining_table", .76); c = scan("mid_century_lounge_chair", .85); pic = scan("hanging_picture_frame_01", .9); pp = scan("potted_plant_02", 1.4)
    if s: inst(s, (-4.4, Y + 2.8, .05), 2.6); inst(s, (-2.6, Y + 2.6, .05), 3.6)
    if t: inst(t, (2.0, Y + 3.2, .05), pi / 2)
    if pp: inst(pp, (-6.2, Y + 4.6, .05)); inst(pp, (4.0, Y + 5.2, .05), 1.4)
    so = mat("sofafab", (.36, .33, .28), .9, bump=.2, bs=500); box(-5.4, -2.2, Y + 4.2, Y + 5.1, .15, .5, so, .08); box(-5.4, -2.2, Y + 4.9, Y + 5.25, .4, .95, so, .1); box(-5.2, -2.4, Y + 6.35, Y + 6.4, 1.3, 2.3, mat("art", (.25, .32, .3), .8, bump=.3, bs=3), .01)
    if c: inst(c, (-6.4, Y - 1.8, 0), 2.7); inst(c, (-4.9, Y - 1.7, 0), 3.4)
    e = 1.5 if dusk else .35
    for x in (-6, -3.4, -.8, 1.8, 4.3): area((x, Y + 2.8, E - .1), (x, Y + 2.8, 0), 95 * e, (1, .66, .38), .5, .5, 0); area((x, Y - 1.6, E - .15), (x, Y - 1.7, 0), 34 * e, (1, .62, .34), .25, .25, 0)
    if dusk:
        for x in (X0 + .1, X0 + 4.9, X1 - 4.9, X1 - .1): spot((x, Y - 3.75, .1), (x, Y - 3.3, 3), 30, (1, .62, .33), 50, 0)
        area((x0 + 3, Y + 3.4, 2.8), (x0 + 3, Y + 3.4, 0), 70, (1, .64, .36), .6, .6, 0)
def garden(k, dusk):
    a, b, c, e = scan("island_tree_02", 8.6), scan("jacaranda_tree", 10.5), scan("tree_small_02", 7.6), scan("island_tree_01", 7.2)
    P = [(a, -12.8, 17.5, 1.12, .4), (a, 13.4, 14.2, 1.05, 2.5), (b, 17.5, 23, 1.1, 1.), (a, -17.5, 27, 1.2, 3.8), (c, -11.8, 25.6, 1., .2), (e, 9.2, 23.4, .62, 1.2), (b, -24, 40, 1.3, 2), (a, 25, 41, 1.35, .7), (b, 4, 47, 1.2, 4), (b, -9, 49, 1.25, 5.2), (a, 16, 45, 1.35, 2.2)]
    for i in range(70): P.append(((a, b)[i % 2], R.choice((-1, 1)) * R.uniform(3, 110), R.uniform(58, 170), R.uniform(1.0, 1.6), R.uniform(0, 6)))
    for o, x, y, s, r in P:
        if o: z = 0 if y < 60 else 46 * max(0, (y - 62) / 300) ** 1.35 * (.55 + .75 * noise.noise((x * .009, y * .008, 3.1)) + .16 * math.cos(x * .013 + 1)) - .5; inst(o, (x, y, z - .1), r, s)
    if dusk: [spot((x * .93, y - .8, .1), (x, y, 5), 260, (1, .68, .4), 62, 0, .06) for _, x, y, _, _ in P[:6]]
    # low stone wall, planting behind it
    ls = mat("limestone", (1., .93, .82), .8, tex="white_sandstone_blocks_02", ts=.42, tint=1.05); s1, s2, g2 = scan("searsia_lucida", 1.5), scan("searsia_burchellii", 1.2), scan("grass_medium_02", .75); g1 = scan("grass_medium_01", .5)
    for s in (-1, 1): box(s * 9.5 - .18, s * 9.5 + .18, 9.0, 24.2, -.1, .46, ls, .02); box(s * 9.5 - .23, s * 9.5 + .23, 8.95, 24.25, .46, .52, mat("cap", (.66, .59, .48), .6, bump=.2, bs=30), .01)
    for i in range(34):
        s = 1 if i % 2 else -1; y = 9.4 + 14.6 * i / 34; q = (s1, s2, g2, g1)[i % 4]
        if q: inst(q, (s * (10.35 + R.uniform(-.2, .35)), y, -.08), R.uniform(0, 6), R.uniform(.75, 1.15))
    bl = scan("boulder_01", .8)
    if bl: inst(bl, (-7.6, 20.6, -.12), .7, .9); inst(bl, (-8.4, 19.6, -.1), 2.2, .55)
    for x, y in ((-6.9, 20.0), (-8.2, 21.2), (-7.2, 21.6)): q = g2 or g1; q and inst(q, (x, y, 0), R.uniform(0, 6), .9)
def loungers(k):
    """Two loungers, a towel, a parasol: someone lives here."""
    fr = mat("teak", (.40, .24, .13), .5, tex="oak_wood_planks", ts=.8, tint=.7); cu = mat("cushion", (.78, .75, .68), .9, bump=.18, bs=420, sheen=.3); tw = mat("towel", (.16, .30, .34), .95, bump=.5, bs=300, sheen=.6); X = 5.2 if k != "spa" else -5.0
    def one(x, y, rz):
        O = [box(-.34, .34, -1.0, .95, .24, .29, fr, .008)] + [box(a - .03, a + .03, b - .03, b + .03, 0, .26, fr, .006) for a in (-.3, .3) for b in (-.85, .8)] + [box(-.33, .33, -1.0, .30, .29, .39, cu, .04)]
        bk = box(-.33, .33, 0, .82, 0, .1, cu, .04); bk.matrix_world = Matrix.Translation((0, .3, .3)) @ Matrix.Rotation(rad(34), 4, "X"); f2 = box(-.34, .34, 0, .85, -.05, -.01, fr, .008); f2.matrix_world = bk.matrix_world.copy(); O += [bk, f2]; m = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(rz, 4, "Z")
        for o in O: o.matrix_world = m @ o.matrix_world
        return m
    s = 1 if X > 0 else -1; m1 = one(X, 9.6, s * -1.15); m2 = one(X + s * .15, 11.6, s * -1.22); t = box(-.2, .2, -.55, .15, .391, .415, tw, .012); t.matrix_world = m1 @ t.matrix_world
    box(X - .22 + s * .2, X + .22 + s * .2, 10.4, 10.84, 0, .42, mat("cube", (.55, .49, .40), .7, bump=.2, bs=30), .02)
    px, py = X + s * 1.5, 10.7; tube([(px, py, 0), (px, py, 2.75)], .028, fr, 14); n = 8; cv = mat("canvas", (.80, .76, .66), .85, trans=.35, bump=.08, bs=300); A = [(px + 1.55 * math.cos(2 * pi * i / n), py + 1.55 * math.sin(2 * pi * i / n), 2.28) for i in range(n)]; add("parasol", [(px, py, 2.78)] + A + [(x, y, 2.1) for x, y, _ in A], [(0, i + 1, (i + 1) % n + 1) for i in range(n)] + [(i + 1, i + 1 + n, (i + 1) % n + 1 + n, (i + 1) % n + 1) for i in range(n)], cv); box(px - .28, px + .28, py - .28, py + .28, 0, .07, mat("base", (.05, .05, .05), .6), .02)
    ts = scan("outdoor_table_chair_set_01", .85); tx = -X
    if ts: inst(ts, (tx * 1.12, 20.6, 0), .5)
    pt = scan("planter_pot_clay", .5); g = scan("grass_medium_02", .7)
    for x, y in ((-3.6, 22.6), (3.9, 22.7), (tx * 1.35, 18.2)):
        if pt: inst(pt, (x, y, 0), R.uniform(0, 6), 1.1)
        if g: inst(g, (x, y, .45), R.uniform(0, 6), .8)
def light(t):
    if t == "day": hdri("kloofendal_48d_partly_cloudy_puresky", .5, 150, (.9, .98, 1.1), (-118, 40, 7.4, (1, .89, .74), .5))
    else: hdri("evening_road_01_puresky", .15, 100, (.50, .78, 1.12))
BASE = {}
def build(q):
    """The house and garden stay; the pool, terrace and chairs are swapped between pictures."""
    global GROUND
    k, t = q["shape"], q["time"]; loc, fov, tilt, vert = CAM[q["cam"]]; mir = q.get("mirror")
    if BASE.get("t") != t: reset(); GROUND = []; lawn(); house(t == "dusk"); garden(k, t == "dusk"); light(t); BASE.update(t=t, keep=set(o.name for o in sc.objects))
    else: [bpy.data.objects.remove(o) for o in [o for o in sc.objects if o.name not in BASE["keep"]]]; M.pop("paving", 0); M.pop("coping", 0); M.pop("joint", 0)
    for o in GROUND + [o for o in bpy.data.objects if o.name.startswith("lawn")]: o.hide_render = bool(mir)
    if not mir: shell(k); deck(k, q["stone"])
    loungers(k)
    if mir and t == "day": area((0, 10, -.3), (0, 10, 10), 400, (1, .9, .75), 14, 14, 0)
    if t == "dusk" and not mir:   # light coming up out of the full pool
        for y in (7, 11, 15): area((0, y, -.05), (0, y, 5), 34, (.45, .9, 1), 3.4, 3.4, 0)
    s = -1 if mir else 1; camera((loc[0], loc[1], s * loc[2]), (loc[0], loc[1] + 10, s * (loc[2] + 10 * math.tan(rad(tilt)))), fov, vert); q.setdefault("ev", .86 if t == "day" else 1.25); shoot(q)
run(build)
