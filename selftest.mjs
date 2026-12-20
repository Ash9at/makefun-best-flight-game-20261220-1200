// Self-test: declared numbers must match the data, and the physics must do
// what the title promises — dropping a bag climbs, altitude steers.
import { VILLAGES, CONTRACTS, WIND_LAYERS, BALLOON } from "./game/src/config.js";
import { newFlight, stepFlight, windLayerAt, dropPrediction, gradeDelivery } from "./game/src/physics.js";

let pass = 0, fail = 0;
const check = (name, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${name}`); };

check("12 villages", VILLAGES.length === 12);
check("18 contracts", CONTRACTS.length === 18);
check("3 wind layers", WIND_LAYERS.length === 3);
check("8 bags on the rack", BALLOON.maxBags === 8);
check("every contract names a real village", CONTRACTS.every(c => VILLAGES[c.village]));
check("finale is the vaccine run", CONTRACTS[17].finale && CONTRACTS[17].cargo.includes("VACCINE"));
check("low road blows east, high road west", WIND_LAYERS[0].wind > 0 && WIND_LAYERS[2].wind < 0);
check("layers tile the sky without gaps", WIND_LAYERS[0].altMax === WIND_LAYERS[1].altMin && WIND_LAYERS[1].altMax === WIND_LAYERS[2].altMin);

// Dropping a bag must buy climb: same balloon, one lets go.
function climbAfter(drop) {
  const s = newFlight(); s.alt = 400; s.heat = 55;
  stepFlight(s, { burn: false, vent: false, lean: 0, drop }, 0.016);
  for (let i = 0; i < 900; i++) stepFlight(s, { burn: false, vent: false, lean: 0, drop: false }, 0.016);
  return s;
}
const kept = climbAfter(false), letGo = climbAfter(true);
check("letting go climbs higher", letGo.alt > kept.alt + 4);
check("dropped bag leaves the rack", letGo.bags === BALLOON.maxBags - 1);
check("dropped bag lands", letGo.landed.length === 1);

// Altitude is steering: low drifts east, high drifts west.
function driftAt(alt) {
  const s = newFlight(); s.alt = alt; s.vx = 0; s.heat = alt > 480 ? 95 : 20;
  for (let i = 0; i < 240; i++) { s.alt = alt; stepFlight(s, { burn: false, vent: false, lean: 0, drop: false }, 0.016); }
  return s.vx;
}
check("low road carries you east", driftAt(120) > 4);
check("high road carries you west", driftAt(640) < -5);
check("layer lookup", windLayerAt(100).name === "LOW ROAD" && windLayerAt(700).name === "HIGH ROAD");

// Burner and vent move heat the right way; fuel is spent.
const s2 = newFlight(); const fuel0 = s2.fuel, heat0 = s2.heat;
for (let i = 0; i < 60; i++) stepFlight(s2, { burn: true, vent: false, lean: 0, drop: false }, 0.016);
check("burner raises heat and spends fuel", s2.heat > heat0 && s2.fuel < fuel0);
const heat1 = s2.heat;
for (let i = 0; i < 60; i++) stepFlight(s2, { burn: false, vent: true, lean: 0, drop: false }, 0.016);
check("vent dumps heat", s2.heat < heat1 - 10);

// Aim shadow: a bag dropped from rest lands near the prediction.
const s3 = newFlight(); Object.assign(s3, { x: 0, z: 0, alt: 300, vx: 5, vz: -6, vy: 0 });
const pred = dropPrediction(s3);
stepFlight(s3, { burn: false, vent: false, lean: 0, drop: true }, 0.001);
for (let i = 0; i < 2000 && !s3.landed.length; i++) stepFlight(s3, { burn: false, vent: false, lean: 0, drop: false }, 0.016);
check("aim shadow predicts the landing", s3.landed.length === 1 && Math.hypot(s3.landed[0].x - pred.x, s3.landed[0].z - pred.z) < 14);

check("grading bands", gradeDelivery(10).grade === "S" && gradeDelivery(50).grade === "A" && gradeDelivery(500).points === 0);
check("village names unique", new Set(VILLAGES.map(v => v.name)).size === 12);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
