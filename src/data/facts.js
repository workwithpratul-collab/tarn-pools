// Samples. A real builder replaces all of this. See docs/HANDOVER.md.
/** @type {{id:string, name:string, text:string, alt:string, pool:import("../domain/pool.js").Pool}[]} */
export const DONE = [
  { id: "oak", name: "Around the old oak", text: "The curve keeps the digging clear of the tree roots. The sand finish gives soft green water that suits the garden.", alt: "A curved pool with soft green water beside an oak and a stone house with a metal roof", pool: { shape: "free", stone: "cream", finish: "sand", extras: ["fence", "heat"] } },
  { id: "hill", name: "Built for October", text: "A warm shelf beside a dark pool, a fire, and a pergola with string lights. The heater does the rest when evenings cool.", alt: "A dark pool at dusk with a cedar pergola, string lights and hills behind", pool: { shape: "spa", stone: "grey", finish: "dark", extras: ["fence", "heat", "cover"] } },
  { id: "kids", name: "Four children and a cover", text: "Straight sides, so an automatic cover can close over the water with one key when nobody is watching it.", alt: "A long blue pool with gray stone in front of a white two story house", pool: { shape: "long", stone: "grey", finish: "blue", extras: ["fence", "cover"] } },
  { id: "dawn", name: "The first swim of the day", text: "A straight 40 feet for somebody who swims before work. The steps are at the house end, so nobody walks around the pool dripping.", alt: "A long pale pool in the evening in front of a low glass house with its lights on", pool: { shape: "long", stone: "cream", finish: "white", extras: ["fence"] } },
];
/** Weeks add up to the building time of The Long One. */
export const STAGES = [
  { name: "Plans and permit", weeks: 2, what: "We draw your pool on your real yard and take the drawings to your city.", you: "You sign off the drawing. You pay the first tenth." },
  { name: "Digging", weeks: 1, what: "Two or three loud days. Limestone near the surface can add up to a week, and we tell you after the test dig, before you sign.", you: "You move the cars and keep the dog in." },
  { name: "Steel and pipes", weeks: 1, what: "The cage is tied and the pipes are laid, then filled with air to find any leak.", you: "You get a photo of the pressure gauge." },
  { name: "Concrete", weeks: 1, what: "The shell is sprayed in one day. Then it needs water every day for a week, and nothing else.", you: "You can water it yourself. Most people enjoy it." },
  { name: "Tile and stone", weeks: 3, what: "The waterline tile, the edge and the terrace. This is when it starts to look like your pool.", you: "You choose the exact slabs at the stone yard." },
  { name: "Fence, equipment and inspection", weeks: 2, what: "Pump, filter and lights go in. The fence goes up before any water does.", you: "The city inspector visits. We are there, you do not have to be." },
  { name: "Finish and fill", weeks: 1, what: "The finish is troweled on in one day and the water goes in the next morning. It cannot wait and it cannot stop halfway.", you: "You turn on the tap." },
];
/** Bearing in degrees from north. @type {{name:string, miles:number, bearing:number, left?:boolean, dy?:number}[]} */
export const TOWNS = [
  { name: "Dripping Springs", miles: 6, bearing: 330, left: true, dy: -1 },
  { name: "Wimberley", miles: 14, bearing: 200, left: true },
  { name: "Austin, west side", miles: 22, bearing: 72 },
  { name: "Blanco", miles: 26, bearing: 250, left: true },
  { name: "New Braunfels", miles: 38, bearing: 187 },
  { name: "Marble Falls", miles: 40, bearing: 334, left: true },
  { name: "Boerne", miles: 52, bearing: 231 },
  { name: "Fredericksburg", miles: 55, bearing: 281, dy: -3 },
];
