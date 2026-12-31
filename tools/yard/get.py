# Fetches free CC0 scans from Poly Haven. args: model/texture/hdri ids as kind:id:res
import json, os, urllib.request, sys, time
from concurrent.futures import ThreadPoolExecutor
S = os.path.join(D, "..", "scans"); UA = {"User-Agent": "saanjh-concept/1.0"}
def grab(u, p):
    if os.path.exists(p) and os.path.getsize(p) > 100: return
    os.makedirs(os.path.dirname(p), exist_ok=True)
    for k in range(4):
        try:
            b = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=120).read(); open(p + ".t", "wb").write(b); os.replace(p + ".t", p); return
        except Exception as e: err = e; time.sleep(2)
    print("FAIL", u, err, flush=True)
def one(x):
    kind, i, res = (x + ":").split(":")[:3]
    if kind == "l": grab(f"https://cdn.polyhaven.com/asset_img/primary/{i}.png?height=360", os.path.join(S, "look", i + ".png")); return
    try: f = json.load(urllib.request.urlopen(urllib.request.Request("https://api.polyhaven.com/files/" + i, headers=UA), timeout=60))
    except Exception as e: print("FAIL files", i, e, flush=True); return
    if kind == "h": grab(f["hdri"][res]["hdr"]["url"], os.path.join(S, "hdri", f"{i}_{res}.hdr"))
    if kind == "m":
        grab(f"https://cdn.polyhaven.com/asset_img/primary/{i}.png?height=360", os.path.join(S, "look", i + ".png"))
        r = res if res in f["gltf"] else sorted(f["gltf"])[0]; g = f["gltf"][r]["gltf"]; d = os.path.join(S, "m", i)
        grab(g["url"], os.path.join(d, i + ".gltf"))
        for n, q in g.get("include", {}).items(): grab(q["url"], os.path.join(d, n))
    if kind == "t":
        for a, b in (("Diffuse", "diff"), ("nor_gl", "nor"), ("Rough", "rough"), ("Displacement", "disp")):
            if a in f: grab(f[a][res]["jpg"]["url"], os.path.join(S, "tex", f"{i}_{b}.jpg"))
    if kind == "l":
        grab(f"https://cdn.polyhaven.com/asset_img/primary/{i}.png?height=360", os.path.join(S, "look", i + ".png"))
    print("ok", x, flush=True)
def safe(x):
    try: one(x)
    except Exception as e: print("FAIL", x, repr(e), flush=True)
with ThreadPoolExecutor(6) as ex: list(ex.map(safe, sys.argv[sys.argv.index("--") + 1:]))
print("all done", flush=True)
