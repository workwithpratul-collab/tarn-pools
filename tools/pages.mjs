// Writes every page from the templates in pages/. Facts come from src/domain, so a page can never disagree with the designer.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { EXTRAS, FINISHES, LAYERS, SHAPES, STONES, money, parts, toLink, total, weeks } from "../src/domain/pool.js";
import { DONE, STAGES, TOWNS } from "../src/data/facts.js";

const read = (/** @type {string} */ p) => readFileSync(p, "utf8");
export const NAMES = readdirSync("pages")
  .filter((f) => f.endsWith(".html"))
  .map((f) => f.slice(0, -5));
const range = (/** @type {{low:number, high:number}} */ r) => `${money(r.low)} to ${money(r.high)}`;
const pair = (/** @type {number[]} */ c) => range({ low: c[0] * 1000, high: c[1] * 1000 });

/** @type {Record<string, (up:string) => string>} */
const lists = {
  shapes: () => Object.entries(SHAPES).map(([k, s]) => `<button type="button" class="tile" data-shape="${k}" aria-pressed="false"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="${{ long: "M14 3h12v34H14z", spa: "M10 3h20v11h-8v23H10z", free: "M20 3c9 0 11 7 8 13-2 4-1 7 0 10 2 7-3 11-9 11-7 0-9-6-7-12 1-4 0-6-1-9C9 9 12 3 20 3z" }[k]}"/></svg><span>${s.name}</span></button>`).join("\n"),
  finishes: () => Object.entries(FINISHES).map(([k, f]) => `<button type="button" class="tile water ${k}" data-finish="${k}" aria-pressed="false"><i aria-hidden="true"></i><span><b>${f.name}</b> ${f.water}</span></button>`).join("\n"),
  stones: () => Object.entries(STONES).map(([k, s]) => `<button type="button" class="tile ${k}" data-stone="${k}" aria-pressed="false"><i aria-hidden="true"></i><span>${s.name}</span></button>`).join("\n"),
  extras: () => Object.entries(EXTRAS).map(([k, e]) => `<label class="extra"><input type="checkbox" name="extra" value="${k}"><span>${e.name}</span></label>`).join("\n"),
  layers: () => LAYERS.map((l, i) => `<button type="button" class="layer" data-layer="${i}" aria-pressed="false">${l.name}</button>`).join("\n"),
  done: (up) =>
    DONE.map((d) => {
      const t = total(d.pool), s = SHAPES[d.pool.shape];
      return `<li><img src="${up}done/${d.id}.webp" width="1600" height="900" alt="${d.alt}" loading="lazy"><div><h2>${d.name}</h2><p>${d.text}</p><dl><div><dt>Shape</dt><dd>${s.name}, ${s.size}</dd></div><div><dt>Finish</dt><dd>${FINISHES[d.pool.finish].name}</dd></div><div><dt>Building time</dt><dd>${weeks(d.pool)} weeks</dd></div><div><dt>Cost like this</dt><dd>${range(t)}</dd></div></dl><a class="go" href="${up || "./"}?${toLink(d.pool).replaceAll("&", "&amp;")}">Start from this pool</a></div></li>`;
    }).join("\n"),
  stages: () => STAGES.map((s) => `<li data-weeks="${s.weeks}"><h2>${s.name}</h2><p class="when"></p><p>${s.what}</p><p class="you">${s.you}</p></li>`).join("\n"),
  towns: () => TOWNS.map((t) => `<li><h3>${t.name}</h3><p>${t.miles} miles from our yard</p></li>`).join("\n"),
  zshapes: () => `<table><thead><tr><th>Pool</th><th>Size</th><th>Depth</th><th>Building time</th></tr></thead><tbody>${Object.values(SHAPES).map((s) => `<tr><th scope="row">${s.name}</th><td>${s.size}</td><td>${s.deep}</td><td>${s.weeks} weeks</td></tr>`).join("")}</tbody></table>`,
  zparts: () => { const p = /** @type {import("../src/domain/pool.js").Pool} */ ({ shape: "long", stone: "cream", finish: "white", extras: ["fence"] }); return `<table><thead><tr><th>Part of The Long One</th><th>Cost</th></tr></thead><tbody>${parts(p).map((x) => `<tr><th scope="row">${x.name}</th><td>${range(x)}</td></tr>`).join("")}<tr><th scope="row">Total</th><td>${range(total(p))}</td></tr></tbody></table>`; },
  zchoices: () => `<ul>${Object.values(FINISHES).map((f) => `<li>${f.name}: ${f.water.toLowerCase()} water, ${pair(f.cost)}</li>`).join("")}${Object.values(STONES).map((s) => `<li>${s.name} terrace, ${pair(s.cost)}</li>`).join("")}${Object.values(EXTRAS).map((e) => `<li>${e.name}, ${pair(e.cost)}</li>`).join("")}</ul>`,
  zlayers: () => `<ol>${LAYERS.map((l) => `<li><b>${l.name}</b>: ${l.spec}. ${l.why}</li>`).join("")}</ol>`,
};
/** @param {string} name */
function page(name) {
  const home = name === "home", up = home ? "" : "../";
  let html = read(`pages/${name}.html`);
  for (let i = 0; i < 2; i++) html = html.replace(/<!-- part (\w+) -->/g, (_, n) => read(`pages/parts/${n}.html`));
  return html
    .replace(/<!-- list (\w+) -->/g, (_, n) => lists[n](up))
    .replaceAll("%up%", up || "./")
    .replace(new RegExp(` data-me="${name}"`, "g"), ' aria-current="page"')
    .replace(/ data-me="\w+"/g, "");
}
/** @returns {string[]} the files written */
export function makePages() {
  return NAMES.map((name) => {
    const file = name === "home" ? "index.html" : `${name}/index.html`;
    if (file.includes("/")) mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, page(name));
    return file;
  });
}
if (process.argv[1]?.endsWith("pages.mjs")) console.log(makePages().join("\n"));
