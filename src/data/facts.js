// Samples. A real builder replaces all of this. See docs/HANDOVER.md.
/** @type {{id:string, name:string, text:string, alt:string, pool:import("../domain/pool.js").Pool}[]} */
export const DONE = [
  { id: "long-white", name: "The first swim of the day", text: "A straight 40 feet for somebody who swims before work. The steps are at the house end, so nobody walks round the pool dripping.", alt: "A long straight pool with pale blue water in front of a limestone house", pool: { shape: "long", stone: "cream", finish: "white", extras: ["fence"] } },
  { id: "free-sand", name: "Round the old oak", text: "The curve keeps the digging clear of the tree roots. The sand finish gives soft green water that suits the garden.", alt: "A curved pool with soft green water and cream stone", pool: { shape: "free", stone: "cream", finish: "sand", extras: ["fence", "heat"] } },
  { id: "spa-dark", name: "Built for October", text: "A warm shelf beside a dark pool. Dark pebble takes in more sun, and the heater does the rest when evenings cool.", alt: "A dark pool with a raised warm shelf, lit in the evening", pool: { shape: "spa", stone: "grey", finish: "dark", extras: ["fence", "heat", "cover"] } },
  { id: "long-blue", name: "Four children and a cover", text: "Straight sides, so an automatic cover can close over the water with one key when nobody is watching it.", alt: "A long pool with strong blue water and gray stone", pool: { shape: "long", stone: "grey", finish: "blue", extras: ["fence", "cover"] } },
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
export const TOWNS = [["Dripping Springs", 6], ["Wimberley", 14], ["Austin, west side", 22], ["Blanco", 26], ["New Braunfels", 38], ["Marble Falls", 40], ["Boerne", 52], ["Fredericksburg", 55]].map(([name, miles]) => ({ name, miles }));
