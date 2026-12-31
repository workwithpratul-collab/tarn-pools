// The checks a linter can't do: the kit is complete, the demo is labelled,
// media fits a phone on mobile data, and no key was pasted into a file.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const problems = [];
const required = ["README.md", "DECISIONS.md", "docs/DESIGN.md", "docs/HANDOVER.md"];
for (const f of required) if (!existsSync(f)) problems.push(`Missing ${f}`);

/** @param {string} dir @returns {string[]} */
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    [
      "node_modules",
      ".git",
      "dist",
      "open",
      "media-raw",
      "test-results",
      "playwright-report",
    ].includes(e.name)
      ? []
      : e.isDirectory()
        ? walk(join(dir, e.name))
        : [join(dir, e.name)],
  );
const files = walk(".");

const secret =
  /(sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|AIza[0-9A-Za-z_-]{35}|-----BEGIN [A-Z ]*PRIVATE KEY)/;
for (const f of files)
  if (
    /\.(js|mjs|json|html|css|md|yml|txt)$/.test(f) &&
    statSync(f).size < 1e6 &&
    secret.test(readFileSync(f, "utf8"))
  )
    problems.push(`Possible key or password in ${f}`);

const MB = 1024 * 1024;
const budgets = [
  // what a phone needs before the pool can be filled
  ["public/yard/arrive-long-cream-p.webp", 0.3 * MB],
  ["public/yard/z-arrive-p.webp", 0.06 * MB],
  ["public/yard/env-day.webp", 0.15 * MB],
  ["src/fonts", 0.08 * MB],
  ["public", 20 * MB],
];
for (const [dir, max] of budgets) {
  if (!existsSync(dir)) continue;
  const all = statSync(dir).isDirectory() ? walk(dir) : [dir];
  const total = all.reduce((sum, f) => sum + statSync(f).size, 0);
  if (total > max) problems.push(`${dir} is ${(total / MB).toFixed(1)} MB, limit ${max / MB} MB`);
}


for (const kind of ["d", "p"])
  for (const stop of ["arrive", "stone", "water", "yours", "night"]) {
    const need = [`yard/z-${stop}-${kind}`, `still/${stop}-${kind}`];
    for (const shape of ["long", "spa", "free"]) for (const stone of ["cream", "grey"]) need.push(`yard/${stop}-${shape}-${stone}-${kind}`);
    for (const f of need) if (!existsSync(`public/${f}.webp`)) problems.push(`Missing picture ${f}`);
  }
for (const f of ["pages/parts/end.html", "pages/home.html"]) if (!readFileSync(f, "utf8").includes("This is a concept")) problems.push("The concept label is gone");
for (const f of readdirSync("pages").filter((f) => f.endsWith(".html") && f !== "home.html")) if (!readFileSync(`pages/${f}`, "utf8").includes("<!-- part end -->")) problems.push(`${f} has no concept label`);

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join("\n"));
  process.exit(1);
}
console.log(
  `✓ Project complete: ${required.length} required files, no keys found, media within limits`,
);
