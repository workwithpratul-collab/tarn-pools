"""Photographs of single pools for the other pages. Start `npx vite --port 4174` first."""
from playwright.sync_api import sync_playwright
from PIL import Image
S = [("long-white", "s=long&st=cream&f=white", -.1), ("free-sand", "s=free&st=cream&f=sand", -.1), ("spa-dark", "s=spa&st=grey&f=dark&t=dusk", -.1), ("long-blue", "s=long&st=grey&f=blue", -.1), ("dry", "s=long&st=cream&f=white", -2.6)]
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]); g = b.new_page(viewport={"width": 1600, "height": 900})
    for n, q, h in S:
        g.goto(f"http://localhost:4174/tools/yard/still.html?probe&{q}"); g.wait_for_function("window.ok"); g.evaluate(f"P.L.h={h}"); g.wait_for_timeout(2500); g.screenshot(path="/tmp/s.png"); Image.open("/tmp/s.png").convert("RGB").save(f"public/done/{n}.webp", quality=80, method=6); print(n)
