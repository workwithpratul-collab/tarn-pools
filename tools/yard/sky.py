"""Takes finished renders into the site. The render's sky leans violet; a real Texas sky does not.
python3 tools/yard/sky.py <folder of renders>   (needs: pip install pillow numpy)"""
import os, sys
import numpy as np
from PIL import Image
src = sys.argv[1]; out = "public/yard"; os.makedirs(out, exist_ok=True)
for f in sorted(os.listdir(src)):
    if not any(f.endswith(f"-{t}-{k}.webp") for t in ("day", "dusk") for k in "dp") or f.startswith(("x-", "y-")): continue
    a = np.asarray(Image.open(f"{src}/{f}").convert("RGB")).astype(np.float32) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; w = np.clip((b - np.maximum(r, g)) * 7, 0, 1)
    if "day" in f: a = np.stack([r * (1 - .30 * w), g * (1 + .13 * w), b * (1 + .10 * w)], -1)
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f"{out}/{f}", quality=82, method=6); print(f, os.path.getsize(f"{out}/{f}") // 1024, "KB")
