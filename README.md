# Tarn Pools (concept)

A concept website, pool designer and job board for a fictional pool builder in the Texas Hill Country. Every picture is a 3D render made for this project.

**Live:** https://workwithpratul-collab.github.io/tarn-pools/

You stand in front of an empty pool and fill it. Then you pick a shape, scroll down through the water to choose the finish and see the cost of each part, look at the five layers under the floor, and come up on a warm evening with your own pool in front of you.

## Run it

1. Open this folder in VS Code.
2. Open the terminal inside VS Code and run `npm install`, then `npm run dev`.
3. Open the address it prints.

| Command | What it does |
|---|---|
| `npm run check` | Lint, types, unit tests, build, project checks, security |
| `npm run test:browser` | Walks the whole site on a phone and a desktop |

Pushing to `main` runs every check and then publishes.

## Where things are

| Folder | What is in it |
|---|---|
| `src/domain/` | Shapes, prices, dates and leads. No page access, always tested |
| `src/water/` | The water: bent light, shade, reflections, the cutaway |
| `src/home.js` | The first page: filling, choosing, going down, sending |
| `src/data/facts.js` | Sample pools, build stages, towns |
| `pages/` | Page templates |
| `public/yard/` | The backyard, once for every shape, stone, time and screen |
| `tools/yard/` | The Blender scripts that made the pictures |

Read [DECISIONS.md](DECISIONS.md) for why it is built this way and [docs/HANDOVER.md](docs/HANDOVER.md) for what a real builder has to supply.
