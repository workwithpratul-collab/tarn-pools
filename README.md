# Tarn Pools (concept)

A concept website, pool designer and job board for a fictional pool builder in the Texas Hill Country. Every picture is a 3D render made for this project.

**Live:** https://workwithpratul-collab.github.io/tarn-pools/

You arrive in a backyard with an empty pool and fill it. Then the camera walks you through the yard: pick a shape and stone, go into the water to choose its color and look under the floor, add a fence, heater or cover, put the pool into a photo of your own backyard, and end on a warm evening with your pool, its price and one short form.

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
| `src/scene/` | The walk between pictures, the water, fence, cover and steam |
| `src/home.js` | The first page: walking, choosing, the photo tool, sending |
| `src/data/facts.js` | Sample pools, build stages, towns |
| `pages/` | Page templates |
| `public/yard/` | The yard from five places, for every shape, stone and screen, with depth |
| `tools/yard/` | The Blender scripts that made the pictures |

Read [DECISIONS.md](DECISIONS.md) for why it is built this way and [docs/HANDOVER.md](docs/HANDOVER.md) for what a real builder has to supply.
