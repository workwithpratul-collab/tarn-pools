import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = ["", "pools/", "calendar/", "safety/", "area/", "plain/", "office/"];
const D = "document.querySelector";
/** @param {import("@playwright/test").Page} page */
const watch = (page) => {
  /** @type {string[]} */
  const bad = [];
  page.on("pageerror", (e) => bad.push(String(e)));
  page.on("console", (m) => m.type() === "error" && bad.push(m.text()));
  page.on("response", (r) => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));
  return bad;
};
const full = async (/** @type {import("@playwright/test").Page} */ page) => {
  await page.goto("./?probe&shape=long");
  await expect(page.locator("#dock")).toBeVisible({ timeout: 20000 });
};
for (const p of PAGES)
  test(`/${p} loads clean, fits and is accessible`, async ({ page }) => {
    const bad = watch(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`./${p}`);
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("body")).toContainText("concept");
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
    expect(bad).toEqual([]);
  });
test("the pool fills when it is asked to, and only then the shapes appear", async ({ page }) => {
  await page.goto("./?probe");
  await expect(page.locator(".yard.live")).toBeVisible({ timeout: 20000 });
  await expect(page.locator("#dock")).toBeHidden();
  await page.locator("#tap").click();
  await expect(page.locator("#dock")).toBeVisible({ timeout: 20000 });
  await expect(page.locator("#tap")).toBeHidden();
});
test("a new shape changes the picture, the words and the price", async ({ page }) => {
  await full(page);
  const before = await page.locator("#sum").textContent();
  const shot = (await page.locator("html.flat").count()) ? Buffer.alloc(0) : await page.locator("#hero canvas").screenshot();
  await page.locator('[data-shape="spa"]').click();
  await expect(page.locator("#say")).toContainText("spa 7");
  await expect(page.locator("#sum")).not.toHaveText(before ?? "");
  if (await page.locator("html.flat").count()) return; // no graphics here, so there is no moving picture to compare
  await page.waitForTimeout(4000);
  expect(Buffer.compare(shot, await page.locator("#hero canvas").screenshot())).not.toBe(0);
});
test("nothing covers the buttons on the first screen", async ({ page }) => {
  await full(page);
  for (const s of ["long", "spa", "free"])
    expect(await page.evaluate((s) => { const b = document.querySelector(`[data-shape="${s}"]`), r = /** @type {Element} */ (b).getBoundingClientRect(); return [0.1, 0.5, 0.9].every((k) => b?.contains(document.elementFromPoint(r.left + r.width * k, r.top + r.height / 2))) && r.bottom <= innerHeight; }, s)).toBe(true);
});
test("the finish changes the bill", async ({ page }) => {
  await full(page);
  await page.evaluate(`${D}("#d3").scrollIntoView({block:"center",behavior:"instant"})`);
  await page.locator('[data-finish="dark"]').click();
  await expect(page.locator('#parts [data-id="finish"]')).toContainText("Dark pebble$12,000 to $15,000");
  await page.evaluate(`${D}("#d5").scrollIntoView({block:"center",behavior:"instant"})`);
  await page.getByText("Heater").click();
  await expect(page.locator('#parts [data-id="heat"]')).toBeVisible();
});
test("a curved pool explains why it has no automatic cover", async ({ page }) => {
  await full(page);
  await page.locator('[data-shape="free"]').click();
  await expect(page.locator('[value="cover"]')).toBeDisabled();
  await expect(page.locator("#xsay")).toContainText("straight sides");
});
test("each layer can be reached with a tap", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await full(page);
  await page.evaluate(`${D}("#d8").scrollIntoView({behavior:"instant"})`);
  await expect(page.locator(".floor.here")).toBeVisible();
  for (const [i, name] of [[2, "The steel"], [4, "The gravel bed"], [0, "The finish"]]) {
    await page.locator(`[data-layer="${i}"]`).click();
    await expect(page.locator("#tell h3")).toHaveText(String(name));
  }
});
test("an enquiry carries the whole pool to the board", async ({ page }) => {
  await full(page);
  await page.locator('[data-shape="spa"]').click();
  await page.locator("#night").scrollIntoViewIfNeeded();
  await page.locator("#ask button").click();
  await expect(page.locator("#en")).toContainText("name");
  await expect(page.locator("#n")).toBeFocused();
  await page.locator("#n").fill("Test Person");
  await page.locator("#p").fill("512 555 0101");
  await page.locator("#ask button").click();
  await expect(page.locator("#sent")).toContainText("nobody will call");
  await page.locator("#sent a").click();
  const job = page.locator(".job", { hasText: "Test Person" });
  await expect(job).toContainText("The Long One with a spa");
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
  await page.goto("./");
  await page.locator("#tap").click();
  await expect(page.locator("#dock")).toBeVisible({ timeout: 9000 });
  await page.locator('[data-shape="spa"]').click();
  await expect(page.locator("#mine")).toContainText("with a spa");
  await expect(page.locator("#hl")).toBeVisible();
});
test("the menu on a phone opens, closes and gives focus back", async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto("./");
  const b = page.locator(".open-menu");
  await b.click();
  await expect(page.locator("#menu a").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#menu a").first()).toBeHidden();
  await expect(b).toBeFocused();
});
