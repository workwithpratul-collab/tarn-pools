import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** @typedef {import("@playwright/test").Page} Page */
const PAGES = ["", "pools/", "calendar/", "safety/", "area/", "plain/", "office/"];
const STOPS = ["arrive", "stone", "water", "yours", "yard", "night"];
/** @param {Page} page */
const watch = (page) => {
  /** @type {string[]} */
  const bad = [];
  page.on("pageerror", (e) => bad.push(String(e)));
  page.on("console", (m) => m.type() === "error" && bad.push(m.text()));
  page.on("response", (r) => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));
  return bad;
};
const walk = async (/** @type {Page} */ page, /** @type {string} */ to) => {
  for (let i = 0; i < 6 && (await page.locator(`[data-panel="${to}"]`).isHidden()); i++) {
    const b = page.locator(`#stops [data-go="${to}"]`);
    if (await b.isVisible()) await b.click();
    else await page.locator("#next").click();
    await page.waitForTimeout(600);
    await expect.poll(() => page.evaluate(() => !(/** @type {any} */ (window).tarn?.stage) || /** @type {any} */ (window).tarn.stage.still), { timeout: 20000 }).toBe(true);
    await page.waitForTimeout(150);
  }
  await expect(page.locator(`[data-panel="${to}"]`)).toBeVisible();
};
/** The page with little motion, so a test does not wait for the camera. @param {Page} page */
const quick = async (page, path = "./?probe") => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(path);
  await expect(page.locator(".scene.live, html.flat").first()).toBeAttached({ timeout: 25000 });
};
const axe = async (/** @type {Page} */ page) => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`);

for (const p of PAGES)
  test(`/${p} loads clean, fits and is accessible`, async ({ page }) => {
    const bad = watch(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`./${p}${p ? "" : "?probe"}`);
    await page.waitForLoadState("load");
    await page.waitForTimeout(1200);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("body")).toContainText("This is a concept");
    expect(await axe(page)).toEqual([]);
    expect(bad).toEqual([]);
  });
test("the pool fills when it is asked to", async ({ page }) => {
  await quick(page);
  await page.locator("#tap").click();
  await expect(page.locator("#begin")).toBeVisible();
  await expect(page.locator("#tap")).toBeHidden();
});
test("every place opens, is accessible and keeps its buttons free", async ({ page }) => {
  test.setTimeout(150000);
  const bad = watch(page);
  await quick(page);
  for (const s of STOPS) {
    await walk(page, s);
    expect(await axe(page), s).toEqual([]);
    const hidden = await page.evaluate((s) => {
      const out = [], bar = /** @type {Element} */ (document.querySelector(".top")).getBoundingClientRect().bottom;
      for (const b of document.querySelectorAll(`[data-panel="${s}"] button, [data-panel="${s}"] .go, .dock button, .top button`)) {
        const r = b.getBoundingClientRect();
        if (!r.width || b.closest("[hidden]")) continue;
        b.scrollIntoView({ block: "nearest" });
        const q = b.getBoundingClientRect(), at = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
        if (!(at && (b.contains(at) || at.contains(b))) || q.left < 0 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1 || (!b.closest(".top") && q.top < bar - 1)) out.push(b.textContent?.trim() || b.id);
      }
      return out;
    }, s);
    expect(hidden, s).toEqual([]);
  }
  expect(bad).toEqual([]);
});
for (const [w, h] of [[1366, 600], [1024, 768], [820, 1180], [844, 390], [360, 640], [1920, 1080]])
  test(`the headline and its button fit on ${w} by ${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await quick(page);
    for (const s of ["#h1", "#tap", "#price", ".open-menu"]) {
      const b = await page.locator(s).boundingBox();
      expect(b && b.x >= 0 && b.y >= 0 && b.x + b.width <= w + 1 && b.y + b.height <= h + 1, s).toBeTruthy();
    }
  });
test("a new shape changes the picture, the words and the price", async ({ page }) => {
  await quick(page);
  await walk(page, "stone");
  const before = await page.locator("#pcost").textContent(), flat = await page.locator("html.flat").count();
  await page.waitForTimeout(800);
  const shot = flat ? null : await page.locator(".glass canvas").screenshot();
  await page.locator('[data-shape="spa"]').click();
  await expect(page.locator("#say")).toContainText("spa 7");
  await expect(page.locator("#pcost")).not.toHaveText(before ?? "");
  if (!shot) return;
  await page.waitForTimeout(3500);
  expect(Buffer.compare(shot, await page.locator(".glass canvas").screenshot())).not.toBe(0);
});
test("the finish and the extras change the bill", async ({ page }) => {
  await quick(page);
  await walk(page, "water");
  await page.locator('[data-finish="dark"]').click();
  await walk(page, "yours");
  await page.locator('[value="heat"]').check({ force: true });
  await page.locator("#price").click();
  await expect(page.locator('#parts [data-id="finish"]')).toContainText("Dark pebble$12,000 to $15,000");
  await expect(page.locator('#parts [data-id="heat"]')).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#bill")).toBeHidden();
  await expect(page.locator("#price")).toBeFocused();
});
test("a curved pool explains why it has no automatic cover", async ({ page }) => {
  await quick(page, "./?probe&shape=free");
  await walk(page, "yours");
  await expect(page.locator('[value="cover"]')).toBeDisabled();
  await expect(page.locator("#xsay")).toContainText("straight sides");
});
test("each layer under the floor can be reached with a tap", async ({ page }) => {
  await quick(page);
  await walk(page, "water");
  await page.locator("#dig").click();
  for (const [i, name] of [[2, "The steel"], [4, "The gravel bed"], [0, "The finish"]]) {
    await page.locator(`[data-layer="${i}"]`).click();
    await expect(page.locator("#layer h3")).toHaveText(String(name));
  }
  await page.locator("#undig").click();
  await expect(page.locator("#dig")).toBeFocused();
});
test("the sample yard gets a pool, and four taps move it", async ({ page }) => {
  await quick(page);
  await walk(page, "yard");
  await page.locator("#sample").click();
  if (await page.locator("html.flat").count()) return;
  await expect(page.locator(".scene.placed")).toBeVisible();
  await page.locator("#again").click();
  await expect(page.locator("#ysay")).toContainText("four corners");
  const f = await page.evaluate(() => { const b = /** @type {Element} */ (document.querySelector("#tap4")).getBoundingClientRect(), r = 16 / 9, w = Math.min(b.width, b.height * r), h = w / r; return { x: b.left + (b.width - w) / 2, y: b.top + (b.height - h) / 2, w, h }; });
  const covered = await page.evaluate(({ x, y, w, h }) => Boolean(document.elementFromPoint(x + w * 0.62, y + h * 0.9)?.closest(".panel")), f);
  if (covered) return;
  for (const [x, y] of [[0.58, 0.9], [0.9, 0.9], [0.8, 0.66], [0.62, 0.66]]) await page.mouse.click(f.x + f.w * x, f.y + f.h * y);
  await expect(page.locator("#ysay")).toContainText("in your yard");
});
test("an enquiry carries the whole pool to the board", async ({ page }) => {
  await quick(page, "./?probe&shape=spa");
  await walk(page, "night");
  await page.locator("#ask .go").click();
  await expect(page.locator("#en")).toContainText("name");
  await expect(page.locator("#n")).toBeFocused();
  await page.locator("#n").fill("Test Person");
  await page.locator("#p").fill("512 555 0101");
  await page.locator('[value="Evening"]').check({ force: true });
  await page.locator("#ask .go").click();
  await expect(page.locator("#sent")).toContainText("nobody will call");
  await page.locator("#sent a").click();
  const job = page.locator(".job", { hasText: "Test Person" });
  await expect(job).toContainText("The Long One with a spa");
  await expect(job).toContainText("Best time: evening");
  await job.locator("select").selectOption("called");
  await page.reload();
  await expect(page.locator(".job", { hasText: "Test Person" }).locator("select")).toHaveValue("called");
  await page.locator("#clear").click();
  await expect(page.locator(".job", { hasText: "Test Person" })).toHaveCount(0);
});
test("the calendar gives every stage a date", async ({ page }) => {
  await page.goto("./calendar/");
  await page.locator("#from").fill("2027-03-01");
  await expect(page.locator("#swim")).toHaveText("You could swim on May 17");
  await expect(page.locator(".when").first()).toHaveText("March 1 to March 15");
});
test("the page still works as pictures when the browser cannot draw water", async ({ page }) => {
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = /** @type {any} */ (function (/** @type {string} */ k, /** @type {any[]} */ ...a) { return k === "webgl2" ? null : /** @type {any} */ (g).call(this, k, ...a); }); });
  const bad = watch(page);
  await page.goto("./");
  await page.locator("#tap").click();
  await page.locator("#begin").click();
  await page.locator('[data-shape="spa"]').click();
  await expect(page.locator("#pname")).toContainText("with a spa");
  await expect(page.locator("#still")).toHaveAttribute("src", /still\/stone-d/);
  expect(bad).toEqual([]);
});
test("the menu opens, closes and gives focus back, and the call sheet opens", async ({ page }) => {
  await page.goto("./calendar/");
  const b = page.locator(".open-menu");
  await b.click();
  await expect(page.locator("#menu a").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#menu a").first()).toBeHidden();
  await expect(b).toBeFocused();
  await page.locator("#ring").click();
  await expect(page.locator("#call")).toContainText("(512) 555-0100");
  await page.locator("#call [data-close]").click();
  await expect(page.locator("#call")).toBeHidden();
});
test("the plates step aside on the way down and come back on the way up", async ({ page }) => {
  await page.goto("./safety/");
  const up = () => page.locator(".top").evaluate((e) => e.getBoundingClientRect().bottom > 0);
  for (const y of [300, 520]) { await page.evaluate((y) => scrollTo(0, y), y); await page.waitForTimeout(150); }
  await expect.poll(up).toBe(false);
  await page.evaluate(() => scrollTo(0, 400));
  await expect.poll(up).toBe(true);
});
test("nothing in the bottom bar touches anything else", async ({ page }) => {
  await quick(page);
  for (const w of [360, 720, 800, 900, 1024, 1140, 1280, 1419, 1420, 1500, 1600, 1920]) {
    await page.setViewportSize({ width: w, height: 760 });
    await page.waitForTimeout(150);
    const gap = await page.evaluate(() => { const nav = [...document.querySelectorAll(".dock nav button")].map((b) => b.getBoundingClientRect()).filter((r) => r.width), p = /** @type {Element} */ (document.querySelector("#price")).getBoundingClientRect(), d = /** @type {Element} */ (document.querySelector(".dock")).getBoundingClientRect(), s = /** @type {Element} */ (document.querySelector("#panels")).getBoundingClientRect(); return { price: Math.min(...nav.map((r) => r.left)) - p.right, end: d.right - Math.max(...nav.map((r) => r.right)), panel: s.right <= d.left + 1 || s.bottom <= d.top + 1 }; });
    expect(gap.price, `price at ${w}`).toBeGreaterThan(3);
    expect(gap.end, `end at ${w}`).toBeGreaterThan(3);
    expect(gap.panel, `panel at ${w}`).toBe(true);
  }
});
