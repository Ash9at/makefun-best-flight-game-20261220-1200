// BALLAST — the only way up is to let go.
// Fly the valley's balloon courier: burn to rise, vent to sink, drop a
// sandbag for the climb nothing else can buy, and put each contract's cargo
// inside the village ring. Altitude chooses your wind road; weight is money.
import { CONTRACTS, VILLAGES } from "./config.js";
import { newFlight, stepFlight, gradeDelivery } from "./physics.js";
import { drawFlight, drawMap, drawBasket } from "./render.js";
import { makeInput } from "./input.js";
import { ensureAudio, setBurner, thud } from "./audio.js";

const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const s = newFlight();
let view = "flight";
let banner = "", bannerSub = "", bannerUntil = 0;
let burning = false;

function showBanner(text, sub, seconds = 3.2) {
  banner = text; bannerSub = sub; bannerUntil = s.time + seconds;
}

function onDrop() { ensureAudio(); }
const input = makeInput(canvas, onDrop, (v) => { view = v; });
addEventListener("keydown", ensureAudio);

function checkDeliveries(before) {
  for (const bag of s.landed.slice(before)) {
    const contract = CONTRACTS[s.contract];
    const target = VILLAGES[contract.village];
    const dist = Math.hypot(bag.x - target.x, bag.z - target.z);
    const result = gradeDelivery(dist);
    s.score += result.points + (result.points ? contract.pay : 0);
    if (result.points > 0) {
      s.delivered += 1;
      showBanner(`${result.grade} — ${result.label}`, `${contract.cargo} delivered to ${target.name} · +${result.points + contract.pay}`);
      thud(true);
      if (s.contract < CONTRACTS.length - 1) s.contract += 1;
    } else {
      showBanner("LOST TO THE VALLEY", `${Math.round(dist)}m from ${target.name} — the ring was right there`);
      thud(false);
    }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const landedBefore = s.landed.length;
  const act = input.poll();
  burning = act.burn && s.fuel > 0;
  setBurner(burning);
  if (!s.over && view !== "map") stepFlight(s, act, dt);
  checkDeliveries(landedBefore);
  if (s.over && !banner) showBanner("TOUCHDOWN", `${s.grade} · ${s.delivered}/18 delivered · score ${s.score}`, 999);
  const opts = { burning, banner: s.time < bannerUntil ? banner : "", sub: bannerSub };
  if (view === "map") drawMap(ctx, s);
  else if (view === "basket") drawBasket(ctx, s);
  else drawFlight(ctx, s, opts);
  requestAnimationFrame(frame);
}

// Staged moments for the screenshots — real renders of the game's own code,
// posed at the instants that tell the story.
function stageShot(name) {
  if (name === "cover") {
    // Mid-drop over Brinewick: one bag falling toward the ring, seven left
    // on the rack, the low road's ribbons streaming east.
    Object.assign(s, { x: -780, z: 1200, alt: 205, vx: 8, vz: -6, vy: 2.4, heat: 71, fuel: 78, bags: 7, contract: 4, delivered: 4, score: 1240, time: 12.4 });
    s.falling = [{ x: -648, z: 945, alt: 108, vx: 8, vz: -6, vy: -17, spin: 2.1 }];
    s.message = "BAG AWAY — SHE CLIMBS";
    drawFlight(ctx, s, { burning: true });
  } else if (name === "map") {
    Object.assign(s, { x: -300, z: 900, alt: 540, contract: 7, delivered: 7, score: 2310, time: 40 });
    drawMap(ctx, s);
  } else if (name === "basket") {
    Object.assign(s, { x: 330, z: 640, alt: 356, vx: 1, vz: -6, vy: 1.2, heat: 82, fuel: 63, bags: 5, contract: 7, delivered: 7, score: 2310, time: 55.2 });
    drawBasket(ctx, s);
  } else if (name === "finale") {
    // Dusk over Last Light: the vaccine bag falling, the balloon already
    // leaping for the canyon rim on the weight she just let go.
    Object.assign(s, { x: -190, z: -540, alt: 262, vx: -4, vz: -6, vy: 5.8, heat: 88, fuel: 31, bags: 2, contract: 17, delivered: 16, score: 4180, time: 96.7 });
    s.falling = [{ x: 52, z: -838, alt: 132, vx: -4, vz: -6, vy: -21, spin: 3.4 }];
    s.landed = [{ x: -60, z: -780, alt: 0, vx: 0, vz: 0, vy: 0, spin: 0 }];
    drawFlight(ctx, s, { burning: true, dusk: true, banner: "THE VACCINE RUN", sub: "one bag for Last Light — then climb, or the canyon keeps you" });
  }
}

if (shot) stageShot(shot);
else requestAnimationFrame(frame);
