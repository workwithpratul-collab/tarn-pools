"""Tarn Pools, second look: one backyard seen from several places. entries {shape,stone,time,cam:'arrive-d', w,h,spp,out, fence?, pano?}"""
_s = open(D + "/yard.py", encoding="utf8").read().replace("\r", ""); _s = _s[:_s.rindex("run(build)")].replace("(.62, .86, .42), .9, tex=\"leafy_grass\"", "(.60, .66, .36), .9, tex=\"leafy_grass\"").replace("(.12, .215, .04), .5, trans=.4", "(.155, .185, .06), .5, trans=.4"); exec(compile(_s, "yard", "exec"))
# place, aim, angle, vertical
CAMS = {
 "arrive-d": ((-5.7, .7, 1.62), (1.55, 14.6, 1.30), 62, False), "arrive-p": ((-3.9, -1.2, 1.72), (1.7, 13.0, 1.05), 66, True),
 "stone-d": ((-4.3, 1.9, 2.75), (.95, 10.2, .1), 62, False), "stone-p": ((-3.1, -.4, 3.0), (.75, 10.6, -.1), 66, True),
 "water-d": ((.55, 5.6, -.015), (.1, 17, .55), 74, False), "water-p": ((.35, 5.2, -.015), (.1, 17, .25), 72, True),
 "yours-d": ((6.3, 1.2, 1.75), (-1.2, 13.2, .95), 62, False), "yours-p": ((5.2, -.4, 1.85), (-.6, 13.4, .7), 66, True),
 "night-d": ((-2.9, 2.6, 1.30), (2.0, 17.5, 1.62), 64, False), "night-p": ((-2.2, 1.0, 1.45), (1.2, 17, 1.2), 66, True)}
SUN = {"day": (104, 33), "dusk": None}
def limestone():
    return mat("lime2", (1.02, .97, .89), .82, tex="white_sandstone_blocks_02", ts=.36, tint=1.08)
def paving(kind):
    if "paving" in M: return M["paving"]
    c = (.60, .53, .43) if kind == "cream" else (.215, .225, .235); m = mat("paving", c, .6); n, l = m.node_tree.nodes, m.node_tree.links; b = n["Principled BSDF"]; g = n.new("ShaderNodeNewGeometry")
    def mr(src, a, z, lo, hi): q = n.new("ShaderNodeMapRange"); q.inputs["From Min"].default_value = a; q.inputs["From Max"].default_value = z; q.inputs["To Min"].default_value = lo; q.inputs["To Max"].default_value = hi; l.new(src, q.inputs[0]); return q.outputs[0]
    def nz(s, d=8, r=.6, st=(1, 1, 1)): mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = st; l.new(g.outputs["Position"], mp.inputs[0]); z = n.new("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = s; z.inputs["Detail"].default_value = d; z.inputs["Roughness"].default_value = r; l.new(mp.outputs[0], z.inputs[0]); return z.outputs[0]
    def mul(a, fac, k=1.): x = n.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = k; l.new(a, x.inputs[6]); l.new(fac, x.inputs[7]); return x.outputs[2]
    t = n.new("ShaderNodeTexBrick"); t.offset = .5; l.new(g.outputs["Position"], t.inputs[0]); k = .13
    for i, v in (("Color1", (*[x * (1 - k) for x in c], 1)), ("Color2", (c[0] * (1 + k), c[1] * (1 + k * .9), c[2] * (1 + k * .7), 1)), ("Mortar", (*[x * .42 for x in c], 1)), ("Scale", 1.), ("Mortar Size", .0035), ("Brick Width", 1.2), ("Row Height", .8), ("Mortar Smooth", .25)): t.inputs[i].default_value = v
    vein = mr(nz(1.6, 14, .66, (1, 3.4, 1)), .34, .68, .76, 1.16); pits = mr(nz(46, 6, .7, (1, 2.2, 1)), .30, .42, .72, 1.); stain = mr(nz(.42, 6, .6), .36, .66, .84, 1.06)
    out = mul(mul(mul(t.outputs[0], vein), pits, .8), stain); l.new(out, b.inputs["Base Color"]); l.new(mr(nz(3.1, 8), .3, .7, .40, .78), b.inputs["Roughness"])
    q = n.new("ShaderNodeMath"); q.operation = "MULTIPLY_ADD"; q.inputs[1].default_value = -1.2; l.new(t.outputs[1], q.inputs[0]); l.new(pits, q.inputs[2]); u = n.new("ShaderNodeBump"); u.inputs["Strength"].default_value = .5; u.inputs["Distance"].default_value = .005; l.new(q.outputs[0], u.inputs["Height"]); l.new(u.outputs[0], b.inputs["Normal"]); return m
def deck(k, stone):
    pv = paving(stone); O = contour(k, .34); W = 9.5; o = wallcurve([(-W, -5), (W, -5), (W, 25.1), (-W, 25.1)], [O], pv, .12, 0, "deck"); o.location = (0, 0, -.06)
    c = (.70, .635, .53) if stone == "cream" else (.29, .30, .31); cp = mat("coping", c, .42, bump=.3, bs=34); prof = [(-.02, -.055), (-.028, -.03), (-.022, .0), (-.008, .012), (.02, .018), (.335, .018), (.343, .010), (.343, -.03)]; R0 = [contour(k, a) for a, _ in prof]; n = len(R0[0])
    add("coping", [(x, y, z) for L, (_, z) in zip(R0, prof) for x, y in L], [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)], cp, True, .8)
    P = contour(k, .16); L = 0; jt = []
    for i in range(len(P)):
        a, b = Vector(P[i]), Vector(P[(i + 1) % len(P)]); L += (b - a).length
        if L > .8: L = 0; d = (b - a).normalized(); q = Vector((-d.y, d.x)); v = [a + q * .185 - d * .0025, a + q * .185 + d * .0025, a - q * .19 + d * .0025, a - q * .19 - d * .0025]; jt.append(([(p.x, p.y, .0186) for p in v], [(0, 1, 2, 3)]))
    merge("joints", jt, mat("joint", [x * .35 for x in c], .9), False); wet(k)
def wetmat():
    if "wet" in M: return M["wet"]
    m = bpy.data.materials.new("wet"); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; o = n["Material Output"]; n.remove(n["Principled BSDF"]); t = n.new("ShaderNodeBsdfTransparent"); t.inputs[0].default_value = (.89, .87, .84, 1); g = n.new("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value = .06; f = n.new("ShaderNodeFresnel"); f.inputs[0].default_value = 1.33; x = n.new("ShaderNodeMixShader"); l.new(f.outputs[0], x.inputs[0]); l.new(t.outputs[0], x.inputs[1]); l.new(g.outputs[0], x.inputs[2]); l.new(x.outputs[0], o.inputs[0]); M["wet"] = m; return m
def blob(cx, cy, rx, ry, a, z, seed, n=90):
    P = []
    for i in range(n): t = 2 * pi * i / n; q = 1 + .18 * noise.noise((math.cos(t) * 1.6 + seed, math.sin(t) * 1.6, seed * .7)) + .22 * noise.noise((math.cos(t) * 5 + seed, math.sin(t) * 5, 2.)); x, y = rx * q * math.cos(t), ry * q * math.sin(t); P.append((cx + x * math.cos(a) - y * math.sin(a), cy + x * math.sin(a) + y * math.cos(a), z))
    return [(cx, cy, z)] + P, [(0, i + 1, (i + 1) % n + 1) for i in range(n)]
def wet(k):
    """Someone has just climbed out: a damp edge and a line of footprints."""
    G = []; m = wetmat(); C = [contour(k, a) for a in (.0, .04, .10, .17, .24, .30, .335)]; n = len(C[0])
    def edge(c, w, seed):   # a run of damp coping, its outer line uneven, spilling on to the terrace in places
        N = int(w * n); V, F = [], []
        for i in range(N + 1):
            t = i / N; r = max(0, math.sin(pi * t)) ** .5 * (.66 + .5 * noise.noise((t * w * 34 + seed, seed, 0)) + .10 * noise.noise((t * w * 130 + seed, 1, seed))); r = max(.0, min(1., r)); a, b = Vector(C[0][(int(c * n) + i) % n]), Vector(C[-1][(int(c * n) + i) % n]); V += [(*a, .0192), (*a.lerp(b, r), .0192)]
        F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(N)]; ar = (Vector(V[1]) - Vector(V[0])).cross(Vector(V[2]) - Vector(V[0])).z if N else 1; ar = sum((Vector(V[f[1]]) - Vector(V[f[0]])).cross(Vector(V[f[2]]) - Vector(V[f[0]])).z for f in F); G.append((V, F if ar > 0 else [f[::-1] for f in F]))
    for c, w, q in (): edge(c, w, q)
    x, y, a = -2.95, 7.2, pi - .15
    for i in range(12):
        s = 1 if i % 2 else -1; a -= .115; x += math.cos(a) * .36; y += math.sin(a) * .36; px, py = x - math.sin(a) * s * .1, y + math.cos(a) * s * .1; q = max(.5, 1 - i * .04)
        for dx, dy, rx, ry in ((.05, 0, .055, .042), (-.085, 0, .036, .031), (-.02, -.012 * s, .06, .02), (.125, .026 * s, .014, .012), (.128, .004 * s, .010, .009), (.122, -.014 * s, .009, .008), (.112, -.030 * s, .008, .007)): v, f = blob(px + dx * math.cos(a) - dy * math.sin(a), py + dx * math.sin(a) + dy * math.cos(a), rx * q, ry * q, a, .0012, i + dx, 18); G.append((v, f))
    merge("wetness", G, m, False)
def curtain(x0, x1, y, z0, z1, m):
    n = int(abs(x1 - x0) * 90); P = [(x0 + (x1 - x0) * i / n, y + .05 * math.sin(i * .62) + .02 * math.sin(i * .23 + 1)) for i in range(n + 1)]
    add("curtain", [(x, yy, z) for z in (z0, z1) for x, yy in P], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)], m, True)
def house(dusk):
    Y = 25.; ls = limestone(); wd = mat("cedar", (.86, .60, .40), .5, tex="wood_planks", ts=.62, tint=.95); bk = mat("bronze", (.030, .027, .024), .36, .6); wh = mat("render", (.80, .765, .70), .85, bump=.25, bs=60); fl = mat("floorin", (.95, .78, .6), .32, tex="oak_veneer_01", ts=.4); fas = mat("fascia", (.055, .050, .045), .4, .5)
    gl = mat("glass", (1, 1, 1), 0.); b = gl.node_tree.nodes["Principled BSDF"]; b.inputs["Transmission Weight"].default_value = 1; b.inputs["IOR"].default_value = 1.02; b.inputs["Coat Weight"].default_value = .55; b.inputs["Coat Roughness"].default_value = 0
    A0, A1, H = -6.8, 6.9, 3.45
    # living room: floor, back wall in oak, ceiling
    box(A0, A1, Y, Y + 9, -.1, .02, fl, 0); box(A0, A1, Y + 8, Y + 8.2, 0, H, mat("oakwall", (.80, .76, .70), .5, tex="oak_veneer_01", ts=.9), 0); box(A0, A1, Y, Y + 8.2, H - .06, H, mat("ceil", (.78, .75, .70), .8), 0)
    # one long flat roof with a deep cedar ceiling over the porch
    box(A0 - .3, A1 + 1.1, Y - 3.9, Y + 9.5, H + .02, H + .34, fas, .012); box(A0 - .28, A1 + 1.08, Y - 3.88, Y - .02, H - .03, H + .02, wd, 0)
    for x in (A0 + .1, -2.3, 2.3, A1 - .15): box(x - .055, x + .055, Y - 3.6, Y - 3.49, 0, H, bk, .004)
    n = 6; bw = (A1 - A0) / n
    for i in range(n + 1): x = A0 + bw * i; box(x - .03, x + .03, Y - .04, Y + .05, 0, H - .03, bk, .003)
    for z in (.0, H - .1): box(A0, A1, Y - .04, Y + .05, z, z + .06, bk, .003)
    for i in range(n):
        if i == 3: continue   # one panel stands open
        add("pane", [(A0 + bw * i + .03, Y, .05), (A0 + bw * (i + 1) - .03, Y, .05), (A0 + bw * (i + 1) - .03, Y, H - .1), (A0 + bw * i + .03, Y, H - .1)], [(0, 1, 2, 3)], gl)
    # stone wing on the left with a tall slot window, taller white wing on the right, chimney between
    box(-14.5, A0, Y - .9, Y + 9, -.1, 4.35, ls, .012); box(-14.6, A0 + .06, Y - .98, Y + 9.1, 4.35, 4.45, fas, .01); box(-11.2, -10.2, Y - .93, Y - .88, .0, 3.4, bk, .003); area((-10.7, Y - .80, 1.7), (-10.7, Y - 5, 1.4), 22 if dusk else 3, (1, .68, .4), .8, 3.1, 0); add("slot", [(-11.15, Y - .94, .05), (-10.25, Y - .94, .05), (-10.25, Y - .94, 3.35), (-11.15, Y - .94, 3.35)], [(0, 1, 2, 3)], mat("slotg", (.9, .6, .35), .15, emit=(1, .62, .33), power=1.6 if dusk else .30, coat=1))
    box(A1 + .05, A1 + 1.75, Y - 2.6, Y + 2, 0, 6.35, ls, .014); box(A1 + .02, A1 + 1.78, Y - 2.63, Y + 2.03, 6.35, 6.43, fas, .006)
    box(A1 + .5, A1 + 1.3, Y - 2.62, Y - 2.2, .42, 1.12, mat("soot", (.012, .011, .010), .9), 0)
    X0, X1 = A1 + 1.75, A1 + 9; box(X0, X1, Y + .8, Y + 9, 0, 6.0, wh, .012); box(X0 - .1, X1 + .4, Y + .1, Y + 9.3, 6.0, 6.24, fas, .01)
    for z0, z1 in ((.0, 2.7), (3.3, 5.7)):
        box(X0 + .9, X0 + 4.7, Y + .74, Y + .82, z0, z1, bk, .004); add("up", [(X0 + 1., Y + .73, z0 + .06), (X0 + 4.6, Y + .73, z0 + .06), (X0 + 4.6, Y + .73, z1 - .06), (X0 + 1., Y + .73, z1 - .06)], [(0, 1, 2, 3)], mat("upg", (.10, .085, .07), .06, emit=(1, .64, .36), power=.95 if dusk else .10, coat=1)); [box(X0 + .9 + 1.27 * i - .02, X0 + .9 + 1.27 * i + .02, Y + .70, Y + .76, z0, z1, bk, 0) for i in (1, 2)]
    # rooms
    ct, ch, art, pp, ac, la, dt, dc = scan("modern_coffee_table_02", .36), scan("mid_century_lounge_chair", .84), scan("hanging_picture_frame_01", 1.2), scan("potted_plant_02", 1.5), scan("modern_arm_chair_01", .8), scan("modern_ceiling_lamp_01", .5), scan("dining_table", .76), scan("dining_chair_02", .86)
    sf = mat("sofa", (.62, .57, .49), .95, bump=.5, bs=260, sheen=.5)
    def pad(x0, x1, y0, y1, z0, z1): o = box(x0, x1, y0, y1, z0, z1, sf, .055); o.modifiers["b"].segments = 5
    for x in (-5.5, -4.55, -3.6): pad(x, x + .93, Y + 3.9, Y + 4.75, .30, .50); pad(x + .02, x + .91, Y + 4.55, Y + 4.85, .48, .90)
    pad(-5.75, -5.5, Y + 3.9, Y + 4.95, .14, .66); pad(-2.67, -2.42, Y + 3.9, Y + 4.95, .14, .66); pad(-5.5, -2.65, Y + 3.95, Y + 4.95, .12, .32); pad(-5.5, -2.67, Y + 4.8, Y + 5.0, .14, .72)
    pad(-5.35, -4.95, Y + 4.32, Y + 4.5, .50, .86); box(-6.4, -1.9, Y + 1.7, Y + 5.2, .02, .035, mat("rug", (.52, .47, .40), .98, bump=.8, bs=160, sheen=.4), .004)
    if ct: inst(ct, (-4.1, Y + 3.0, .02))
    if ac: inst(ac, (-6.0, Y + 2.6, .02), 1.9); inst(ac, (-2.3, Y + 2.5, .02), -1.8)
    if art: inst(art, (-4.1, Y + 7.9, 1.2), 0, 1.6)
    if pp: inst(pp, (-1.35, Y + 5.6, .02)); inst(pp, (6.3, Y + 1.0, .02), 1.3)
    box(1.2, 4.9, Y + 3.6, Y + 4.7, .02, .94, mat("island", (.80, .77, .72), .35, coat=.3), .01); box(.5, 6.2, Y + 7.3, Y + 7.95, .02, 2.6, mat("oakwall"), .01); box(1.6, 4.8, Y + 7.22, Y + 7.32, 1.0, 1.7, mat("splash", (.62, .60, .55), .25), 0)
    for x in (2.0, 3.05, 4.1): tube([(x, Y + 4.1, 2.05), (x, Y + 4.1, H - .06)], .006, bk, 6); turn([(.0, 2.05), (.13, 1.86), (.135, 1.82), (.13, 1.82), (.02, 2.03)], bk, (x, Y + 4.1, 0)); point((x, Y + 4.1, 1.80), 26 if dusk else 9, (1, .70, .42), .06, 0)
    cu = mat("curt", (.80, .77, .70), .95, trans=.35); curtain(A0 + .1, A0 + 1.0, Y + .22, .03, H - .08, cu); curtain(A1 - 1.0, A1 - .1, Y + .22, .03, H - .08, cu)
    if dt: inst(dt, (4.55, Y - 1.75, 0), 0)
    if dc: [inst(dc, (4.55 + a, Y - 1.75 + c, 0), r) for a, c, r in ((-.5, -.75, pi), (.5, -.75, pi), (-.5, .75, 0), (.5, .75, 0))]
    if ch: inst(ch, (-5.4, Y - 1.7, 0), .5); inst(ch, (-3.7, Y - 1.6, 0), -.4)
    e = 1.6 if dusk else .75
    for x in (-5.4, -3.0, -.6, 1.8, 4.2): area((x, Y + 3.2, H - .08), (x, Y + 3.2, 0), 100 * e, (1, .82, .62), .5, .5, 0)
    for x in (-4.6, 0, 4.6): area((x, Y - 1.8, H - .06), (x, Y - 1.8, 0), 26 * e, (1, .68, .40), .22, .22, 0)
    if dusk: [spot((x, Y - 1.05, .1), (x, Y - .95, 4), 46, (1, .66, .38), 58, 0) for x in (-13.6, -12.2, -8.8, -7.5)]; [spot((A1 + .9 + d, Y - 2.8, .1), (A1 + .9 + d, Y - 2.65, 6), 60, (1, .66, .38), 50, 0) for d in (-.5, .5)]; point((A1 + .9, Y - 2.75, .72), 50, (1, .45, .16), .18, 0)
def plant(o, x, y, z=-.05, r=None, s=1.):
    if o: q = inst(o, (x, y, z), R.uniform(0, 6.3) if r is None else r, s); q.pass_index = 1; return q
KIND = {}
def kinds(i, h):
    """These scans hold several plants standing in a row. Take them apart."""
    if i in KIND: return [o for o in KIND[i]]
    o = scan(i, h); KIND[i] = []
    if not o: return []
    me = o.data; n = len(me.vertices); co = np.empty(n * 3, np.float32); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3); ax = int(np.argmax((co.max(0) - co.min(0))[:2])); x = co[:, ax]; s = np.sort(x[co[:, 2] < h * .5] if (co[:, 2] < h * .5).any() else x); g = np.diff(s); cut = [(s[k] + s[k + 1]) / 2 for k in np.where(g > .035)[0]]; E = [-1e9] + cut + [1e9]
    for a, b in zip(E, E[1:]):
        inn = (x > a) & (x <= b)
        if inn.sum() < 40: continue
        bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[int(k)] for k in np.where(~inn)[0]], context="VERTS"); m2 = bpy.data.meshes.new(i); bm.to_mesh(m2); bm.free(); [m2.materials.append(m) for m in me.materials]; c = co[inn]; m2.transform(Matrix.Translation((-(c[:, 0].min() + c[:, 0].max()) / 2, -(c[:, 1].min() + c[:, 1].max()) / 2, -c[:, 2].min()))); KIND[i].append(bpy.data.objects.new(i, m2))
        if len(KIND[i]) > 7: break
    log("kinds", i, len(KIND[i])); return KIND[i]
def garden(k, dusk):
    a, b, c, e = scan("island_tree_02", 8.6), scan("jacaranda_tree", 10.5), scan("tree_small_02", 7.6), scan("island_tree_01", 7.2)
    P = [(a, -14.2, 13.5, 1.05, .4), (a, 14.6, 12.2, 1.05, 2.5), (b, 19.5, 21, 1.05, 1.), (a, -19.5, 21, 1.15, 3.8), (e, -10.9, 5.6, .80, 1.1), (b, -24, 40, 1.3, 2), (a, 25, 41, 1.35, .7), (b, 4, 47, 1.2, 4), (b, -9, 49, 1.25, 5.2), (a, 16, 45, 1.35, 2.2), (e, 12.0, 4.2, .86, 3.3), (c, -12.6, 19.4, .8, .2)]
    for i in range(130): P.append(((a, b)[i % 2], R.choice((-1, 1)) * R.uniform(3, 110), R.uniform(58, 170), R.uniform(1.0, 1.6), R.uniform(0, 6)))
    for o, x, y, s, r in P: z = 0 if y < 60 else 46 * max(0, (y - 62) / 300) ** 1.35 * (.55 + .75 * noise.noise((x * .009, y * .008, 3.1)) + .16 * math.cos(x * .013 + 1)) - .5; plant(o, x, y, z - .1, r, s)
    if dusk: [spot((x * .93, y - .8, .1), (x, y, 5), 240, (1, .68, .4), 62, 0, .06) for _, x, y, _, _ in P[:5] + [P[10]]]
    if dusk: [area((s * 9.28, y, .37), (s * 9.24, y, 0), 7, (1, .66, .36), .05, .5, 0) for s in (-1, 1) for y in (1, 4.5, 8, 11.5, 15, 18.5, 22)]
    ls = limestone(); cap = mat("cap", (.70, .64, .54), .55, bump=.25, bs=30)
    for s in (-1, 1): box(s * 9.5 - .17, s * 9.5 + .17, -5, 24.0, -.1, .40, ls, .015); box(s * 9.5 - .21, s * 9.5 + .21, -5.05, 24.05, .40, .455, cap, .008)
    soil = mat("soil", (.10, .075, .055), .95, bump=.6, bs=18); [box(s * 9.7 if s > 0 else -13.0, 13.0 if s > 0 else -9.7, -5, 24, -.1, .30, soil, 0) for s in (-1, 1)]
    g1, g2, s1, s2, s3, s4, s5, s6, p1 = kinds("grass_medium_01", .62), kinds("grass_medium_02", .85), kinds("searsia_lucida", 1.35), kinds("searsia_burchellii", 1.15), kinds("shrub_01", .9), kinds("shrub_02", .8), kinds("shrub_03", .8), kinds("shrub_04", 1.1), kinds("periwinkle_plant", .34)
    front, back = g1 + g2 + g1 + p1 + s5 + g2, s1 + s2 + s1 + s3 + s6 + g2
    for s in (-1, 1):
        for i in range(420): y = -4.6 + 28.4 * i / 420 + R.uniform(-.1, .1); front and plant(front[R.randrange(len(front))], s * (9.95 + R.uniform(-.08, .75)), y, .29, None, R.uniform(.7, 1.15))
        for i in range(230): back and plant(back[R.randrange(len(back))], s * (11.2 + R.uniform(-.5, 1.4)), -4.6 + 28.4 * i / 230, .29, None, R.uniform(.8, 1.35))
    L4 = g2 + g1 + s1
    for i in range(90 if L4 else 0): plant(L4[R.randrange(len(L4))], -7.2 - 6.6 * i / 90, 23.7 + R.uniform(-.35, .2), -.03, None, R.uniform(.7, 1.05))
def lounge(k):
    """Two loungers with real cushions, a towel thrown down, a parasol, a low table with a glass, a fire bowl."""
    fr = mat("teak", (.90, .62, .40), .5, tex="oak_veneer_01", ts=.9, tint=.62); cu = mat("cushion", (.80, .765, .69), .92, bump=.35, bs=520, sheen=.25); tw = mat("towel", (.72, .30, .16), .95, bump=.6, bs=420, sheen=.6)
    def pad(x0, x1, y0, y1, z0, z1):
        o = box(x0, x1, y0, y1, z0, z1, cu, 0); s = o.modifiers.new("s", "SUBSURF"); s.levels = s.render_levels = 4; s.subdivision_type = "SIMPLE"; b = o.modifiers.new("b", "BEVEL"); b.width = .035; b.segments = 5; b.limit_method = "ANGLE"; o.data.shade_smooth(); return o
    def one(x, y, rz):
        O = [box(-.36, .36, -1.02, 1.0, .20, .26, fr, .006)] + [box(a - .03, a + .03, b - .03, b + .03, 0, .22, fr, .004) for a in (-.31, .31) for b in (-.9, .86)] + [pad(-.34, .34, -1.0, .32, .262, .372)]
        bk = pad(-.34, .34, 0, .80, 0, .11); bk.matrix_world = Matrix.Translation((0, .31, .285)) @ Matrix.Rotation(rad(38), 4, "X"); f2 = box(-.35, .35, 0, .84, -.045, -.008, fr, .006); f2.matrix_world = bk.matrix_world.copy(); O += [bk, f2]; m = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(rz, 4, "Z")
        for o in O: o.matrix_world = m @ o.matrix_world
        return m
    m1 = one(6.95, 8.2, -1.28); one(7.05, 10.35, -1.34)
    # a towel over the first one: a cloth sheet draped by hand
    n = 40; v = []
    for j in range(n + 1):
        for i in range(n + 1): u, w = i / n, j / n; x = -.47 + .94 * u; y = -.98 + .62 * w + .03 * math.sin(u * 5); e = max(0, abs(x) - .345); z = .384 - min(.17, e * 1.9) + .005 * noise.noise((x * 14, y * 14, 1)) + .007 * math.sin(y * 21 + x * 6); v.append((math.copysign(min(abs(x), .345 + e * .22), x) if e else x, y, z))
    t = add("towel", v, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], tw, True, 3.); t.matrix_world = m1
    st = scan("side_table_tall_01", .46) or scan("side_table_01", .46); tx, ty = 7.25, 9.3
    if st: inst(st, (tx, ty, 0), .4)
    gm = mat("tumbler", (1, 1, 1), 0.); gm.node_tree.nodes["Principled BSDF"].inputs["Transmission Weight"].default_value = 1; turn([(.0, .0), (.030, .0), (.034, .11), (.031, .11), (.028, .012), (.0, .012)], gm, (tx - .05, ty + .06, .462), 40)
    px, py = 8.35, 9.35; al = mat("mast", (.05, .046, .042), .4, .7); tube([(px, py, 0), (px, py, 2.86)], .024, al, 16); cv = mat("canvas", (.86, .82, .74), .9, trans=.4, bump=.1, bs=260); W = 1.55; Q = [(px - W, py - W), (px + W, py - W), (px + W, py + W), (px - W, py + W)]; n = 14; V, F = [(px, py, 2.92)], []
    for i in range(4):   # each side sags between the ribs
        a, b2 = Vector(Q[i]), Vector(Q[(i + 1) % 4]); s0 = len(V)
        for r in range(1, 7):
            for j in range(n + 1): p = a.lerp(b2, j / n); f = r / 6; V.append((px + (p.x - px) * f, py + (p.y - py) * f, 2.92 - .46 * f - .05 * math.sin(pi * j / n) * f * (1.6 - f)))
        F += [(0, s0 + j, s0 + j + 1) for j in range(n)] + [(s0 + (r - 1) * (n + 1) + j, s0 + r * (n + 1) + j, s0 + r * (n + 1) + j + 1, s0 + (r - 1) * (n + 1) + j + 1) for r in range(1, 6) for j in range(n)]
    add("parasol", V, F, cv, True, .5); [tube([(px, py, 2.88), (x, y, 2.44)], .009, al, 6) for x, y in Q]; box(px - .3, px + .3, py - .3, py + .3, 0, .06, al, .01)
    pot = mat("pot", (.60, .55, .47), .75, bump=.4, bs=40); g2, ol = (kinds("grass_medium_02", .8) or [None])[0], scan("island_tree_01", 2.6)
    for x, y, r, h in ((-5.4, 20.2, .36, .62), (-4.55, 20.6, .25, .42), (6.0, 19.9, .34, .56)):
        turn([(.0, 0), (r * .72, 0), (r * .95, h * .45), (r, h), (r * .9, h), (r * .86, h * .9), (0, h * .9)], pot, (x, y, 0), 48)
        if h > .5: plant(ol, x, y, h * .8, None, .75)
        else: plant(g2, x, y, h * .8, None, .8)

def fence(k):
    """Clear glass panels on short steel posts, behind and to the left of the water."""
    gl = mat("fglass", (.93, 1., .97), 0.); b = gl.node_tree.nodes["Principled BSDF"]; b.inputs["Transmission Weight"].default_value = 1; b.inputs["IOR"].default_value = 1.12; b.inputs["Coat Weight"].default_value = .8; b.inputs["Coat Roughness"].default_value = 0
    st = mat("spigot", (.62, .61, .59), .25, 1); ed = mat("gedge", (.30, .52, .46), .1, coat=1)
    def run_(a, c):
        a, c = Vector(a), Vector(c); L = (c - a).length; n = round(L / 1.5); d = (c - a) / n; u = d.normalized(); q = Vector((-u.y, u.x))
        for i in range(n):
            p0, p1 = a + d * i + u * .02, a + d * (i + 1) - u * .02; v = [(*(p + q * s), z) for z in (.07, 1.22) for p, s in ((p0, -.006), (p1, -.006), (p1, .006), (p0, .006))]
            add("fpane", v, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], gl); add("fedge", [(*(p + q * s), z) for z in (1.22, 1.2235) for p, s in ((p0, -.0062), (p1, -.0062), (p1, .0062), (p0, .0062))], [(4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6)], ed)
            for f in (.2, .8): p = p0.lerp(p1, f); box(p.x - .024, p.x + .024, p.y - .024, p.y + .024, 0, .17, st, .004)
    run_((-4.6, .2), (-4.6, 18.9)); run_((-4.6, 18.9), (8.9, 18.9))
def sky(f, st, az, tint, top, sun=None):
    """Turns the sky so its bright side is where our sun is, and takes the sun itself out of the picture."""
    hdri(f, st, az + 234, tint, sun)
    for i in bpy.data.images:
        if f in i.name or f in i.filepath: a = np.empty(len(i.pixels), np.float32); i.pixels.foreach_get(a); np.minimum(a, top, out=a); i.pixels.foreach_set(a); i.update(); i.pack()
def light(t):
    if t == "day": sky("kloofendal_43d_clear_puresky", .95, SUN["day"][0], (1., .97, .92), 7., (*SUN["day"], 6.0, (1, .885, .74), .53))
    else: sky("qwantani_dusk_2_puresky", .15, -30, (.62, .92, 1.12), 14.)
def nodes(out):
    t = bpy.data.node_groups.new("comp", "CompositorNodeTree"); sc.compositing_node_group = t; sc.render.use_compositing = True; n, l = t.nodes, t.links; vl = sc.view_layers[0]; vl.use_pass_object_index = True; rl = n.new("CompositorNodeRLayers")
    fo = n.new("CompositorNodeOutputFile"); fo.directory = out; fo.file_name = "x"; fo.format.media_type = "MULTI_LAYER_IMAGE"; fo.format.color_depth = "32"; fo.format.exr_codec = "ZIP"
    d = n.new("CompositorNodeDenoise"); l.new(rl.outputs["Image"], d.inputs["Image"]); l.new(rl.outputs["Denoising Albedo"], d.inputs["Albedo"]); l.new(rl.outputs["Denoising Normal"], d.inputs["Normal"]); fo.file_output_items.new("RGBA", "c"); l.new(d.outputs[0], fo.inputs["c"])
    fo.file_output_items.new("RGBA", "a"); l.new(rl.outputs["Image"], fo.inputs["a"]); fo.file_output_items.new("FLOAT", "depth"); l.new(rl.outputs["Depth"], fo.inputs["depth"])
    ob = [o for o in rl.outputs if "ndex" in o.name and "Mat" not in o.name]; log("passes", [o.name for o in rl.outputs if o.enabled]); 
    if ob: fo.file_output_items.new("FLOAT", "leaf"); l.new(ob[0], fo.inputs["leaf"])
def depthfile(q):
    """Depth and leaves at a quarter size: 1/z in 16 bits, leaves in the third channel."""
    a, ch = readexr(os.path.join(OUT, "exr", q["out"], "x.exr")); z = a[..., [i for i, k in enumerate(ch) if k.startswith("depth")][0]]; lf = [i for i, k in enumerate(ch) if k.startswith("leaf")]; lf = a[..., lf[0]] if lf else z * 0
    np.savez_compressed(os.path.join(OUT, q["out"] + "-z.npz"), z=z[::2, ::2].astype(np.float32), leaf=(np.clip(lf[::2, ::2], 0, 1) * 255).astype(np.uint8))
BASE = {}
def build(q):
    global GROUND
    t = q["time"]; pano = q.get("pano")
    if BASE.get("t") != t: reset(); KIND.clear(); GROUND = []; lawn(); house(t == "dusk"); garden(None, t == "dusk"); lounge(None); light(t); BASE.update(t=t, keep=set(o.name for o in sc.objects))
    else: [bpy.data.objects.remove(o) for o in [o for o in sc.objects if o.name not in BASE["keep"]]]; [M.pop(k, 0) for k in ("paving", "coping", "joint")]
    shell(q["shape"]); [bpy.data.objects.remove(o) for o in list(sc.objects) if o.name.startswith("turn") and o.data.materials and o.data.materials[0].name.startswith("fit")]; deck(q["shape"], q["stone"])
    if q.get("fence"): fence(q["shape"])
    if t == "dusk":
        for y in (7, 11, 15): area((0, y, -.05), (0, y, 5), 30, (.45, .9, 1), 3.4, 3.4, 0)
    if pano:
        c = camera((0, 10.5, .3), (0, 20, .3), 60); c.data.type = "PANO"; c.data.panorama_type = "EQUIRECTANGULAR"
    else: loc, aim, fov, v = CAMS[q["cam"]]; camera(loc, aim, fov, v)
    q.setdefault("ev", .86 if t == "day" else 1.5); shoot(q); depthfile(q)
run(build)
