import { $, $$ } from "./dom.js";
/** The menu and the call sheet, the same on every page. */
export function menu() {
  const b = $(".open-menu"), n = $("#menu"), rest = $$("main, footer, .name, .ring");
  if (!b || !n) return;
  const on = () => b.getAttribute("aria-expanded") === "true";
  const set = (/** @type {boolean} */ open) => {
    b.setAttribute("aria-expanded", String(open));
    const word = $(".word", b);
    if (word) word.textContent = open ? "Close" : "Menu";
    b.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    n.inert = !open;
    rest.forEach((e) => (e.inert = open));
    document.documentElement.classList.toggle("menu-on", open);
    if (open) $("a", n)?.focus({ preventScroll: true });
    else b.focus();
  };
  b.setAttribute("aria-label", "Open menu");
  b.addEventListener("click", () => set(!on()));
  addEventListener("keydown", (e) => {
    if (!on()) return;
    if (e.key === "Escape") set(false);
    if (e.key !== "Tab") return;
    const all = [b, ...$$("a", n)], i = all.indexOf(/** @type {HTMLElement} */ (document.activeElement));
    e.preventDefault();
    all[(i + (e.shiftKey ? all.length - 1 : 1)) % all.length].focus();
  });
  n.addEventListener("click", (e) => { if (e.target instanceof Element && e.target.closest("a")) set(false); });
  const d = /** @type {HTMLDialogElement|null} */ ($("#call"));
  $("#ring")?.addEventListener("click", () => d?.showModal());
  d?.addEventListener("click", (e) => { if (e.target === d || (e.target instanceof Element && e.target.closest("[data-close]"))) d.close(); });
}
