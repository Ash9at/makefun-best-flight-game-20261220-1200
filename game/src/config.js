// BALLAST — the only way up is to let go.
// A balloon courier over one long valley. Weight is altitude: every bag you
// drop makes her climb, every stone you take aboard makes her sink. The wind
// runs one way low, rests in the middle, and runs back high — so choosing a
// height is choosing a direction. 12 villages wait below for 18 contracts.

export const TITLE = "BALLAST";
export const TAGLINE = "the only way up is to let go";

// Three wind layers. alt is metres above the valley floor; wind is m/s,
// positive blows east, negative blows west. Ribbon colour matches the layer.
export const WIND_LAYERS = [
  { name: "LOW ROAD",  altMin: 0,   altMax: 220, wind: 9,  ribbon: "#ffd166" },
  { name: "STILL AIR", altMin: 220, altMax: 480, wind: 1,  ribbon: "#f4f1de" },
  { name: "HIGH ROAD", altMin: 480, altMax: 900, wind: -11, ribbon: "#8ecae6" },
];

// Twelve villages strung along the river, north to south. x/z are metres in
// valley space; need is what the village is short of this week.
export const VILLAGES = [
  { name: "KETTLEFORD", x: -420, z: 2600, need: "lamp oil",  houses: 14 },
  { name: "MILLRACE",   x:  380, z: 2150, need: "flour",     houses: 11 },
  { name: "LOW FERRY",  x: -260, z: 1780, need: "rope",      houses: 9 },
  { name: "ASHGROVE",   x:  520, z: 1420, need: "seed grain",houses: 16 },
  { name: "TOLLHOUSE",  x:  -80, z: 1080, need: "salt",      houses: 8 },
  { name: "BRINEWICK",  x: -560, z: 760,  need: "medicine",  houses: 12 },
  { name: "COPPERYARD", x:  460, z: 430,  need: "nails",     houses: 15 },
  { name: "NINE ELMS",  x: -340, z: 90,   need: "blankets",  houses: 10 },
  { name: "GLOAMING",   x:  240, z: -260, need: "candles",   houses: 13 },
  { name: "STONYARD",   x: -480, z: -600, need: "ballast stone", houses: 7 },
  { name: "LAST LIGHT", x:  120, z: -940, need: "the vaccine", houses: 18 },
  { name: "CANYON GATE",x: -140, z: -1320,need: "bridge timber", houses: 9 },
];

// Eighteen contracts: drop the named cargo inside the village ring. The last
// one is the mountain everyone talks about — one bag, the canyon floor, and
// a balloon that will leap skyward the moment you let it go.
export const CONTRACTS = [
  { village: 2,  cargo: "rope coils",   bags: 1, pay: 40 },
  { village: 4,  cargo: "salt sacks",   bags: 1, pay: 45 },
  { village: 1,  cargo: "flour",        bags: 2, pay: 70 },
  { village: 7,  cargo: "blankets",     bags: 1, pay: 55 },
  { village: 5,  cargo: "medicine",     bags: 1, pay: 90 },
  { village: 3,  cargo: "seed grain",   bags: 2, pay: 80 },
  { village: 8,  cargo: "candles",      bags: 1, pay: 60 },
  { village: 6,  cargo: "nails",        bags: 2, pay: 75 },
  { village: 0,  cargo: "lamp oil",     bags: 1, pay: 85 },
  { village: 9,  cargo: "quarry stone", bags: 2, pay: 65 },
  { village: 2,  cargo: "ferry chain",  bags: 1, pay: 95 },
  { village: 5,  cargo: "quinine",      bags: 1, pay: 110 },
  { village: 3,  cargo: "ploughshares", bags: 2, pay: 100 },
  { village: 8,  cargo: "winter coal",  bags: 2, pay: 105 },
  { village: 0,  cargo: "signal flares",bags: 1, pay: 120 },
  { village: 6,  cargo: "copper sheet", bags: 2, pay: 130 },
  { village: 11, cargo: "bridge timber",bags: 2, pay: 150 },
  { village: 10, cargo: "THE VACCINE RUN", bags: 1, pay: 300, finale: true },
];

export const BALLOON = {
  maxBags: 8,          // sandbags on the rack — countable in every screenshot
  bagLift: 1.9,        // m/s of climb each dropped bag buys you
  startFuel: 100,      // burner fuel; heat is lift you can spend
  maxHeat: 100,
  ceiling: 880,
};
