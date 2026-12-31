"""Paints the wet footprints out of the finished pictures. The prints lie in the same place in every picture of one view,
so they are found on the straight pool, and only painted out of another shape where its paving is the same."""
import os
import cv2, numpy as np
# view: the paving to look at, as shares of width and height, and how much darker than the stone a print is
AREA = {
    "arrive-d": ([(.02, .735), (.16, .72), (.30, .78), (.42, .80), (.42, .85), (.02, .85)], 17),
    "stone-d": ([(0, .80), (.17, .80), (.245, .85), (.245, .93), (0, .93)], 20),
    "yours-d": ([(.07, .60), (.20, .59), (.21, .625), (.15, .645), (.128, .674), (.07, .678)], 11),
    "night-d": ([(0, .90), (.20, .90), (.20, 1), (0, 1)], 8),
    "arrive-p": ([(0, .60), (.06, .60), (.06, .645), (0, .645)], 16),
}
def found(im, poly, dark):
    h, w = im.shape[:2]; g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY); b = cv2.medianBlur(g, 61).astype(int); g = g.astype(int)
    zone = np.zeros((h, w), np.uint8); cv2.fillPoly(zone, [np.array([(x * w, y * h) for x, y in poly], np.int32)], 1)
    core = cv2.morphologyEx((((b - g) > dark) & (zone > 0)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((2 if dark < 12 else 3, 4), np.uint8))
    near = cv2.dilate(core, np.ones((9, 25), np.uint8)) & (((b - g) > dark * .35) & (zone > 0)).astype(np.uint8)
    return cv2.dilate(near, np.ones((7, 7), np.uint8))
def paint(f, m, im):
    out = cv2.inpaint(im, m * 255, 4, cv2.INPAINT_TELEA)
    grain = np.random.default_rng(1).normal(0, 1.6, im.shape[:2] + (1,)); out = np.where(m[..., None] > 0, np.clip(out + grain, 0, 255), im).astype(np.uint8)
    cv2.imwrite(f, out, [cv2.IMWRITE_WEBP_QUALITY, 88]); print(int(m.sum()), f)
for k, (poly, dark) in AREA.items():
    stop, view = k.split("-"); ims = {(s, c): cv2.imread(f"yard/{stop}-{s}-{c}-{view}.webp") for s in ("long", "spa", "free") for c in ("cream", "grey")}
    m = found(ims["long", "cream"], poly, dark) | found(ims["long", "grey"], poly, dark * .8)
    for (s, c), im in ims.items():
        own = m
        if s == "free":
            d = cv2.blur(np.abs(im.astype(np.float32) - ims["long", c]).max(2), (9, 9)); own = m & (cv2.dilate((d > 24).astype(np.uint8), np.ones((5, 5), np.uint8)) == 0)
        paint(f"yard/{stop}-{s}-{c}-{view}.webp", own, im)
    f = f"still/{k}.webp"
    if os.path.exists(f): im = cv2.imread(f); paint(f, cv2.resize(m, (im.shape[1], im.shape[0]), interpolation=cv2.INTER_NEAREST) if m.any() else m, im)
# the finished pools, each from its own place
DONE = {
    "dawn": ([(0, .935), (.20, .935), (.20, 1), (0, 1)], 8), "dry": ([(0, .825), (.22, .825), (.22, .92), (0, .92)], 20),
    "fence": ([(.05, .61), (.18, .60), (.18, .635), (.10, .684), (.05, .692)], 12), "hill": ([(0, .83), (.13, .83), (.13, .94), (0, .94)], 6),
    "kids": ([(0, .66), (.18, .66), (.18, .79), (0, .79)], 14), "oak": ([(0, .665), (.14, .655), (.14, .69), (.045, .743), (0, .757)], 10),
}
for n, (poly, dark) in DONE.items(): f = f"done/{n}.webp"; im = cv2.imread(f); paint(f, found(im, poly, dark), im)
