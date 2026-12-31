"""Three other houses for the finished pools, and a plain yard to try the photo tool on."""
_b = open(D + "/back.py", encoding="utf8").read().replace("\r", ""); _b = _b[:_b.rindex("run(build)")]; exec(compile(_b, "back", "exec"))
_h = _s[_s.index("def house(dusk):"):_s.index("def garden(k, dusk):")]; exec(compile(_h.replace("def house(", "def ranch("), "ranch", "exec"))
CAMS.update({"oak-d": ((4.6, 1.6, 1.62), (-1.6, 14.5, 1.35), 64, False), "hill-d": ((-4.9, 2.2, 1.55), (2.4, 14.8, 1.15), 64, False), "kids-d": ((-1.2, -1.6, 1.75), (.9, 13, 1.15), 60, False), "sample-d": ((-1.6, -6.4, 1.66), (.4, 12, .1), 66, False)})
def trees(P, n=130):
    a, b, c, e = scan("island_tree_02", 8.6), scan("jacaranda_tree", 10.5), scan("tree_small_02", 7.6), scan("island_tree_01", 7.2); K = dict(a=a, b=b, c=c, e=e)
    for o, x, y, s, r in P: plant(K[o], x, y, -.1, r, s)
    for i in range(n): x, y = R.choice((-1, 1)) * R.uniform(3, 110), R.uniform(58, 170); plant((a, b)[i % 2], x, y, 46 * max(0, (y - 62) / 300) ** 1.35 * (.55 + .75 * noise.noise((x * .009, y * .008, 3.1)) + .16 * math.cos(x * .013 + 1)) - .6, None, R.uniform(1., 1.6))
def bed(x0, x1, y0, y1, n, tall=False, z=-.06):
    K = (kinds("searsia_lucida", 1.35) + kinds("shrub_04", 1.1) + kinds("shrub_01", .9)) if tall else (kinds("grass_medium_02", .85) + kinds("grass_medium_01", .62) + kinds("periwinkle_plant", .34) + kinds("grass_medium_01", .62))
    for i in range(n if K else 0): plant(K[R.randrange(len(K))], R.uniform(x0, x1), R.uniform(y0, y1), z, None, R.uniform(.7, 1.25))
def stucco(dusk):
    Y = 24.; wh = mat("render", (.82, .79, .73), .85, bump=.25, bs=60); bk = mat("bronze", (.030, .027, .024), .36, .6); wd = mat("cedar", (.86, .60, .40), .5, tex="wood_planks", ts=.62, tint=.95); fas = mat("fascia", (.055, .050, .045), .4, .5); g = mat("upg", (.10, .085, .07), .06, emit=(1, .64, .36), power=.16, coat=1)
    def win(x0, x1, z0, z1, n, y): box(x0, x1, y - .06, y + .02, z0, z1, bk, .004); add("w", [(x0 + .07, y - .065, z0 + .07), (x1 - .07, y - .065, z0 + .07), (x1 - .07, y - .065, z1 - .07), (x0 + .07, y - .065, z1 - .07)], [(0, 1, 2, 3)], g); [box(x0 + (x1 - x0) * i / n - .025, x0 + (x1 - x0) * i / n + .025, y - .09, y - .05, z0, z1, bk, 0) for i in range(1, n)]
    box(-8, 1.5, Y, Y + 9, 0, 6.3, wh, .015); box(-8.4, 1.9, Y - .5, Y + 9.4, 6.3, 6.5, fas, .01); box(1.5, 9.5, Y + 1.2, Y + 9, 0, 3.4, wh, .015); box(1.3, 9.9, Y - 1.8, Y + 9.3, 3.4, 3.62, fas, .01); box(1.32, 9.88, Y - 1.78, Y + 1.2, 3.36, 3.4, wd, 0)
    win(-7.2, -1.2, 0, 2.75, 4, Y); win(-7.2, -4.6, 3.6, 5.6, 2, Y); win(-3.2, -.2, 3.6, 5.6, 3, Y); win(2.2, 8.9, 0, 2.85, 5, Y + 1.2); box(-.7, .9, Y - .05, Y + .05, 0, 6.3, wd, .006)
    for x in (1.6, 9.6): box(x - .06, x + .06, Y - 1.6, Y - 1.48, 0, 3.4, bk, .004)
    t, c = scan("dining_table", .76), scan("dining_chair_02", .86)
    if t: inst(t, (5.4, Y - .4, 0))
    if c: [inst(c, (5.4 + a, Y - .4 + b, 0), r) for a, b, r in ((-.5, -.75, pi), (.5, -.75, pi), (-.5, .75, 0), (.5, .75, 0))]
def pergola(dusk):
    wd = mat("cedar", (.86, .60, .40), .5, tex="wood_planks", ts=.62, tint=.95); ls = limestone()
    for x in (-5, 0, 5):
        for y in (19.4, 23.2): box(x - .09, x + .09, y - .09, y + .09, 0, 2.75, wd, .006)
    for y in (19.4, 23.2): box(-5.5, 5.5, y - .06, y + .06, 2.62, 2.86, wd, .006)
    for i in range(27): x = -5.4 + 10.8 * i / 26; box(x - .025, x + .025, 18.8, 23.8, 2.86, 3.02, wd, .003)
    box(-5.4, 5.4, 23.9, 24.3, 0, 1.5, ls, .015); so = mat("cushion", (.80, .765, .69), .92, bump=.35, bs=520, sheen=.25)
    for x in (-3.9, -2.95, -2.0): box(x, x + .93, 22.6, 23.4, .18, .44, so, .05); box(x, x + .93, 23.2, 23.5, .4, .8, so, .05)
    box(-4.1, -.9, 22.5, 23.6, .04, .2, wd, .01); fb = scan("stone_fire_pit", .42)
    if fb: inst(fb, (-2.3, 21.0, 0))
    point((-2.3, 21.0, .62), 60, (1, .45, .16), .2, 0); point((2.6, 21.3, 2.3), 26, (1, .70, .42), .1, 0); fl = mat("fire", (1, .5, .15), .5, emit=(1, .36, .08), power=25)
    for i in range(7): a = i * .9; turn([(.0, 0), (.035, .05), (.028, .16), (.0, .34 + .05 * math.sin(i * 3))], fl, (-2.3 + .13 * math.cos(a), 21 + .13 * math.sin(a), .3), 10)
    for x in range(-5, 6): turn([(.0, -.045), (.03, -.03), (.03, .0), (.0, .02)], mat("bulb", (1, .8, .5), .4, emit=(1, .72, .42), power=22), (x, 21.3 + .3 * math.sin(x), 2.55), 10)
    t, c = scan("round_wooden_table_01", .74), scan("dining_chair_02", .86)
    if t: inst(t, (2.6, 21.3, 0))
    if c: [inst(c, (2.6 + .85 * math.cos(a), 21.3 + .85 * math.sin(a), 0), a - pi / 2) for a in (.4, 2, 3.6, 5.2)]
def plainyard():
    br = mat("brick", (1., .94, .88), .85, tex="red_brick", ts=.5, tint=.95); wh = mat("trim", (.80, .79, .76), .6); rf = mat("shingle", (.55, .52, .5), .9, tex="roof", ts=.35, tint=.9); g = mat("upg2", (.05, .06, .07), .05, coat=1); Y = 24
    box(-9.5, 9.5, Y, Y + 8, 0, 2.75, br, .01); add("roof", [(-10.1, Y - .7, 2.62), (10.1, Y - .7, 2.62), (10.1, Y + 4, 5.1), (-10.1, Y + 4, 5.1)], [(0, 1, 2, 3)], rf); add("gable", [(-9.5, Y, 2.7), (-9.5, Y + 8, 2.7), (-9.5, Y + 4, 5.0)], [(0, 1, 2)], br); box(-10.1, 10.1, Y - .74, Y - .68, 2.44, 2.64, wh, .004)
    for x0, x1, z0, z1 in ((-8.4, -6.6, .9, 2.15), (-5.2, -3.4, .9, 2.15), (-1.6, 1.5, .05, 2.2), (3.4, 4.8, .9, 2.15), (6.4, 8.3, .9, 2.15)): box(x0 - .08, x1 + .08, Y - .05, Y + .02, z0 - .08, z1 + .08, wh, .006); add("w", [(x0, Y - .056, z0), (x1, Y - .056, z0), (x1, Y - .056, z1), (x0, Y - .056, z1)], [(0, 1, 2, 3)], g); box((x0 + x1) / 2 - .03, (x0 + x1) / 2 + .03, Y - .075, Y - .05, z0, z1, wh, 0)
    box(-3.4, 3.2, 20.6, Y, -.08, .02, mat("slab", (.8, .78, .74), .8, tex="concrete_floor_02", ts=.4), .01); fc = mat("fencewood", (.80, .66, .50), .8, tex="wood_planks", ts=.7, tint=.85)
    for s in (-1, 1):
        for i in range(210): y = -9 + i * .152; box(s * 11 - .012, s * 11 + .012, y, y + .143, 0, 1.78 + R.uniform(-.012, .012), fc, 0)
    ts = scan("outdoor_table_chair_set_01", .85); ts and inst(ts, (-1.9, 22.2, .02), .4)
    pp = scan("planter_pot_clay", .5); pp and inst(pp, (2.7, 21.2, .02))
    blade = [o for o in bpy.data.objects if o.name.startswith("g") and o.name[1:2].isdigit() and len(o.name) == 2]
    for iy in range(-8, 24):
        for ix in range(-11, 11):
            if not (iy >= 20 and -4 <= ix < 3) and blade: inst(blade[R.randrange(len(blade))], (ix + .5, iy + .5, -.085), R.randrange(4) * pi / 2, (1, 1, R.uniform(.7, 1.05)))
    add("lawn2", [(-11, -9, -.088), (11, -9, -.088), (11, 24, -.088), (-11, 24, -.088)], [(0, 1, 2, 3)], M["lawn"]); bed(-10.7, -10.0, -6, 22, 70); bed(9.9, 10.7, -6, 22, 70, True)
def build2(q):
    global GROUND
    w, t = q["cam"][:-2], q["time"]; k = q["shape"]
    if BASE.get("w") != w:
        reset(); KIND.clear(); GROUND = []; BASE["w"] = w; lawn()
        if w == "oak": ranch(False); trees([("a", -7.6, 13.2, 1.12, .4), ("a", 14.6, 16.2, 1.05, 2.5), ("b", 19.5, 24, 1.05, 1.), ("a", -17, 25, 1.15, 3.8), ("c", 10.8, 21, .9, .2), ("b", -24, 40, 1.3, 2), ("b", 4, 47, 1.2, 4), ("a", 16, 45, 1.35, 2.2)]); bed(-9.4, -5.9, 10.6, 16.2, 150, z=0.); bed(-9.4, -8.2, -2, 10, 90, z=0.); bed(8.2, 9.4, 2, 23, 170, z=0.); bed(9.5, 11.5, 0, 24, 110, True)
        if w == "hill": pergola(True); trees([("a", -13.8, 15.5, 1.0, .4), ("a", 13.6, 17.2, 1.1, 2.5), ("e", -9.9, 24, .8, 1), ("e", 9.6, 25.4, .8, 3)], 190); bed(-10.8, -8.6, -2, 24, 260, z=0.); bed(8.6, 11, 0, 24, 230, z=0.); bed(-9, 9, 24.5, 26.4, 170, True); [spot((x, y, .1), (x, y + .6, 5), 200, (1, .68, .4), 62, 0, .06) for x, y in ((-12.8, 14.7), (12.6, 16.4))]
        if w == "kids": stucco(False); trees([("a", -13.6, 16, 1.05, 1.4), ("b", 15.5, 19, .95, 2.5), ("b", -18, 34, 1.2, 1.), ("a", 20, 38, 1.2, 3.8), ("b", 4, 47, 1.2, 4), ("b", -9, 49, 1.25, 5.2)]); bed(-10.6, -9.2, 0, 24, 200, True); bed(9.2, 10.8, 0, 24, 200, True)
        if w == "sample": plainyard(); trees([("a", -15.6, 14, 1.0, 1.4), ("b", 16, 21, .95, 2.5), ("b", -8, 40, 1.1, 1.), ("a", 10, 39, 1.2, 3.8)], 60)
        if w in ("hill", "kids"): lounge(None)
        light(t); BASE["keep"] = set(o.name for o in sc.objects)
    else: [bpy.data.objects.remove(o) for o in [o for o in sc.objects if o.name not in BASE["keep"]]]; [M.pop(x, 0) for x in ("paving", "coping", "joint")]
    if w != "sample": shell(k); [bpy.data.objects.remove(o) for o in list(sc.objects) if o.name.startswith("turn") and o.data.materials and o.data.materials[0].name.startswith("fit")]; deck(k, q["stone"])
    if q.get("pano"): c = camera((0, 10.5, .3), (0, 20, .3), 60); c.data.type = "PANO"; c.data.panorama_type = "EQUIRECTANGULAR"
    else: loc, aim, fov, v = CAMS[q["cam"]]; camera(loc, aim, fov, v)
    q.setdefault("ev", .86 if t == "day" else 1.5); shoot(q); depthfile(q)
run(build2)
