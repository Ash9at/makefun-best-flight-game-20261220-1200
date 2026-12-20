// Buoyancy is the whole game: heat lifts, weight sinks, and letting go of a
// bag is the fastest climb there is. Wind belongs to the altitude layer, so
// climbing and sinking are also steering.
import { WIND_LAYERS, BALLOON } from "./config.js";

export function windLayerAt(alt) {
  for (const layer of WIND_LAYERS) if (alt >= layer.altMin && alt < layer.altMax) return layer;
  return WIND_LAYERS[WIND_LAYERS.length - 1];
}

export function newFlight() {
  return {
    x: -140, z: 1500, alt: 310, vx: 2, vz: -6, vy: 0,
    heat: 55, fuel: BALLOON.startFuel, bags: BALLOON.maxBags,
    lean: 0, contract: 4, delivered: 0, score: 0,
    falling: [], landed: [], message: "", grade: "",
    time: 0, over: false,
  };
}

// One physics step. input: {burn, vent, lean, drop}
export function stepFlight(s, input, dt) {
  s.time += dt;
  if (input.burn && s.fuel > 0) { s.heat = Math.min(BALLOON.maxHeat, s.heat + 26 * dt); s.fuel -= 7 * dt; }
  if (input.vent) s.heat = Math.max(0, s.heat - 34 * dt);
  s.heat = Math.max(0, s.heat - 1.6 * dt); // the envelope always cools

  if (input.drop && s.bags > 0) {
    s.bags -= 1;
    s.falling.push({ x: s.x, z: s.z, alt: s.alt - 14, vx: s.vx, vz: s.vz, vy: s.vy - 1, spin: 0 });
    s.message = "BAG AWAY — SHE CLIMBS";
  }

  // Lift budget: hot air minus the weight still aboard.
  const weightSink = s.bags * BALLOON.bagLift;
  const heatLift = (s.heat - 42) * 0.16;
  const targetVy = heatLift - weightSink + BALLOON.maxBags * BALLOON.bagLift * 0.55;
  s.vy += (targetVy - s.vy) * Math.min(1, dt * 0.9);
  s.alt += s.vy * dt;

  // The layer you are in decides where the valley takes you.
  const layer = windLayerAt(s.alt);
  s.lean += ((input.lean || 0) - s.lean) * Math.min(1, dt * 3);
  const targetVx = layer.wind + s.lean * 4;
  s.vx += (targetVx - s.vx) * Math.min(1, dt * 0.35);
  s.x += s.vx * dt;
  s.z += s.vz * dt;
  s.vz += (-6 - s.vz) * Math.min(1, dt * 0.2); // the valley draught runs south

  if (s.alt >= BALLOON.ceiling) { s.alt = BALLOON.ceiling; s.vy = Math.min(s.vy, 0); }
  if (s.alt <= 0) { s.alt = 0; s.vy = 0; s.over = true; s.grade = gradeLanding(s); }

  for (const bag of s.falling) {
    bag.vy -= 9.8 * dt; bag.alt += bag.vy * dt;
    bag.x += bag.vx * dt; bag.z += bag.vz * dt; bag.spin += dt * 4;
  }
  const stillFalling = [];
  for (const bag of s.falling) {
    if (bag.alt <= 0) { bag.alt = 0; s.landed.push(bag); }
    else stillFalling.push(bag);
  }
  s.falling = stillFalling;
  return layer;
}

// Where a dropped bag will land if you let go now — the aiming shadow the
// pilot actually flies by.
export function dropPrediction(s) {
  let { x, z, alt, vx, vz } = s, vy = s.vy - 1;
  const dt = 0.05;
  while (alt > 0) { vy -= 9.8 * dt; alt += vy * dt; x += vx * dt; z += vz * dt; }
  return { x, z };
}

export function gradeDelivery(distance) {
  if (distance < 26) return { grade: "S", label: "IN THE RING — PERFECT", points: 300 };
  if (distance < 60) return { grade: "A", label: "ON THE GREEN", points: 200 };
  if (distance < 120) return { grade: "B", label: "VILLAGE EDGE", points: 110 };
  if (distance < 220) return { grade: "C", label: "A LONG WALK HOME", points: 40 };
  return { grade: "—", label: "LOST TO THE VALLEY", points: 0 };
}

export function gradeLanding(s) {
  if (s.delivered >= 12) return "S — VALLEY LEGEND";
  if (s.delivered >= 8) return "A — TRUSTED COURIER";
  if (s.delivered >= 4) return "B — STEADY HANDS";
  return "C — THE VALLEY FORGIVES";
}

export function headingDeg(s) {
  const deg = Math.atan2(s.vx, -s.vz) * 180 / Math.PI;
  return ((Math.round(deg) % 360) + 360) % 360;
}
export function speedKmh(s) { return Math.round(Math.hypot(s.vx, s.vz) * 3.6); }
