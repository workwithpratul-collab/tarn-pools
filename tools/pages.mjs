// Writes every page from the templates in pages/. Facts come from src/domain, so a page can never disagree with the designer.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { EXTRAS, FINISHES, LAYERS, SHAPES, STONES, STOPS, money, parts, toLink, total, weeks } from "../src/domain/pool.js";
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
  finishes: () => Object.entries(FINISHES).map(([k, f]) => `<button type="button" class="tile water ${k}" data-finish="${k}" aria-pressed="false"><i aria-hidden="true"></i><span>${f.name} <small>${f.water}</small></span></button>`).join("\n"),
  stones: () => Object.entries(STONES).map(([k, s]) => `<button type="button" class="tile ${k}" data-stone="${k}" aria-pressed="false"><i aria-hidden="true"></i><span>${s.name}</span></button>`).join("\n"),
  extras: () => Object.entries(EXTRAS).map(([k, e]) => `<label class="extra"><input type="checkbox" role="switch" name="extra" value="${k}"><span class="sw" aria-hidden="true"></span><span>${e.name}<small>${pair(e.cost)}</small></span></label>`).join("\n"),
  stops: () => STOPS.map((s) => `<li><button type="button" data-go="${s.id}">${s.name}</button></li>`).join("\n"),
  layers: () => LAYERS.map((l, i) => `<button type="button" class="layer" data-layer="${i}" aria-pressed="false">${l.name}</button>`).join("\n"),
  done: (up) =>
    DONE.map((d, i) => {
      const s = SHAPES[d.pool.shape];
      return `<li><img src="${up}done/${d.id}.webp" width="1600" height="900" alt="${d.alt}"${i ? ' loading="lazy"' : ""}><div><div><h2>${d.name}</h2><p>${d.text}</p><a class="go" href="${up || "./"}?${toLink(d.pool).replaceAll("&", "&amp;")}">Start from this pool</a></div><dl class="facts"><div><dt>Shape</dt><dd>${s.name}, ${s.size}</dd></div><div><dt>Finish</dt><dd>${FINISHES[d.pool.finish].name}</dd></div><div><dt>Building time</dt><dd>${weeks(d.pool)} weeks</dd></div><div><dt>Cost like this</dt><dd>${range(total(d.pool))}</dd></div></dl></div></li>`;
    }).join("\n"),
  map: () => {
    const at = TOWNS.map((t) => { const a = (t.bearing * Math.PI) / 180, k = t.miles * 0.82; return { ...t, x: Math.sin(a) * k, y: -Math.cos(a) * k }; });
    return `<svg viewBox="-56 -52 112 104" role="img" aria-label="Eight towns around our yard, all within 60 miles"><circle class="d" r="49.200"/>${[15, 30, 45, 60].map((r) => `<circle class="r" r="${r * 0.82}"/><text class="m" x="${(r * 0.82 * 0.72 - 1.2).toFixed(1)}" y="${(r * 0.82 * 0.7).toFixed(1)}" text-anchor="end">${r} mi</text>`).join("")}<circle class="h" r="1.700"/><text x="3" y="1.200">Our yard</text>${at.map((t) => `<circle class="t" cx="${t.x.toFixed(1)}" cy="${t.y.toFixed(1)}" r="1.200"/><text x="${(t.x + (t.left ? -2.2 : 2.2)).toFixed(1)}" y="${(t.y + 1.2 + (t.dy ?? 0)).toFixed(1)}"${t.left ? ' text-anchor="end"' : ""}>${t.name}</text>`).join("")}</svg>`;
  },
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
