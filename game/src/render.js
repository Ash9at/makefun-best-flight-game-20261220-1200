// The valley at dawn: a chase view over patchwork fields and a river, the
// balloon big in frame with her sandbags hanging where you can count them,
// wind ribbons streaming the way your altitude layer blows, and the target
// ring waiting on the village green ahead.
import { VILLAGES, CONTRACTS, WIND_LAYERS, BALLOON, TITLE, TAGLINE } from "./config.js";
import { windLayerAt, dropPrediction, headingDeg, speedKmh } from "./physics.js";

const W = 1280, H = 800, HORIZON = 330;

function hash(n) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }

// Project valley space (x east, z north, alt up) to screen, camera behind
// and above the balloon looking south down the valley.
function projector(s) {
  const camAlt = s.alt + 90, f = 620;
  return (x, z, alt = 0) => {
    const dz = (s.z - z) + 260;              // distance ahead (south is -z)
    if (dz < 30) return null;
    const scale = f / dz;
    return {
      x: W / 2 + (x - s.x) * scale,
      y: HORIZON + (camAlt - alt) * scale * 0.92,
      scale, dz,
    };
  };
}

export function drawFlight(ctx, s, opts = {}) {
  const dusk = opts.dusk;
  sky(ctx, dusk);
  mountains(ctx, s, dusk);
  const project = projector(s);
  fields(ctx, s, project, dusk);
  river(ctx, s, project);
  const contract = CONTRACTS[s.contract];
  const target = VILLAGES[contract.village];
  for (const v of VILLAGES) village(ctx, project, v, v === target);
  targetRing(ctx, project, target, s);
  aimShadow(ctx, project, s, target);
  for (const bag of s.landed) drawBag(ctx, project, bag, true);
  for (const bag of s.falling) drawBag(ctx, project, bag, false);
  windRibbons(ctx, s);
  balloon(ctx, s, opts);
  hud(ctx, s, contract, target);
  if (opts.banner) banner(ctx, opts.banner, opts.sub);
}

function sky(ctx, dusk) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
  if (dusk) { g.addColorStop(0, "#2b2140"); g.addColorStop(0.55, "#7a3b5e"); g.addColorStop(1, "#e88a4e"); }
  else { g.addColorStop(0, "#7fb2d9"); g.addColorStop(0.55, "#cfe3ee"); g.addColorStop(1, "#f7d9a8"); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, HORIZON + 60);
  // sun low over the valley mouth
  const sx = 1010, sy = dusk ? 300 : 120;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 190);
  glow.addColorStop(0, dusk ? "rgba(255,170,90,.95)" : "rgba(255,240,200,.95)");
  glow.addColorStop(1, "rgba(255,220,160,0)");
  ctx.fillStyle = glow; ctx.fillRect(sx - 200, sy - 200, 400, 400);
  ctx.fillStyle = dusk ? "#ffb066" : "#fff3cf";
  ctx.beginPath(); ctx.arc(sx, sy, dusk ? 34 : 26, 0, 7); ctx.fill();
  // drifting cloud banks
  ctx.fillStyle = dusk ? "rgba(70,45,80,.55)" : "rgba(255,255,255,.75)";
  for (let i = 0; i < 9; i++) {
    const cx = (hash(i * 3) * 1500 + i * 40) % 1400 - 60, cy = 40 + hash(i * 7) * 170;
    for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.ellipse(cx + j * 46 - 70, cy + hash(i + j) * 12, 62 - j * 8, 15, 0, 0, 7); ctx.fill(); }
  }
}

function mountains(ctx, s, dusk) {
  for (const [base, amp, col] of [[HORIZON - 6, 120, dusk ? "#4a3358" : "#8aa7bd"], [HORIZON + 4, 74, dusk ? "#38264a" : "#6d8fa8"]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, base);
    for (let x = 0; x <= W; x += 32) {
      const n = hash(Math.floor((x + s.x * 0.4) / 32) + base);
      ctx.lineTo(x, base - amp * (0.35 + n * 0.75));
    }
    ctx.lineTo(W, base + 30); ctx.lineTo(0, base + 30); ctx.closePath(); ctx.fill();
    // snow caps on the far ridge
    if (amp > 100) {
      ctx.fillStyle = dusk ? "rgba(255,190,150,.8)" : "rgba(255,255,255,.9)";
      for (let x = 16; x < W; x += 96) {
        const n = hash(Math.floor((x + s.x * 0.4) / 32) + base);
        const y = base - amp * (0.35 + n * 0.75);
        ctx.beginPath(); ctx.moveTo(x - 13, y + 15); ctx.lineTo(x, y); ctx.lineTo(x + 13, y + 15); ctx.lineTo(x + 4, y + 10); ctx.lineTo(x - 4, y + 13); ctx.closePath(); ctx.fill();
      }
    }
  }
}

const FIELD_COLOURS = ["#7fae56", "#93bc5e", "#c9b458", "#6f9e4f", "#a8c46a", "#d9c06a", "#86b364"];
function fields(ctx, s, project, dusk) {
  ctx.fillStyle = dusk ? "#3d4a35" : "#79a856"; ctx.fillRect(0, HORIZON, W, H - HORIZON);
  const cell = 260;
  const z0 = Math.floor((s.z - 3200) / cell), z1 = Math.floor((s.z + 200) / cell);
  const x0 = Math.floor((s.x - 2600) / cell), x1 = Math.floor((s.x + 2600) / cell);
  for (let gz = z0; gz <= z1; gz++) for (let gx = x0; gx <= x1; gx++) {
    const corners = [[gx * cell, gz * cell], [(gx + 1) * cell, gz * cell], [(gx + 1) * cell, (gz + 1) * cell], [gx * cell, (gz + 1) * cell]]
      .map(([x, z]) => project(x, z));
    if (corners.some(c => !c)) continue;
    ctx.fillStyle = FIELD_COLOURS[Math.floor(hash(gx * 31 + gz * 57) * FIELD_COLOURS.length)];
    if (dusk) ctx.globalAlpha = 0.55;
    ctx.beginPath();
    corners.forEach((c, i) => i ? ctx.lineTo(c.x, c.y) : ctx.moveTo(c.x, c.y));
    ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    // hedgerow trees on some corners
    if (hash(gx * 13 + gz * 91) > 0.72 && corners[0].scale < 0.85) {
      const c = corners[0], r = Math.max(2, 26 * c.scale);
      ctx.fillStyle = dusk ? "#2c3a2a" : "#4a7a3a";
      ctx.beginPath(); ctx.arc(c.x, c.y - r * 0.7, r, 0, 7); ctx.fill();
      ctx.fillStyle = "#5a4632"; ctx.fillRect(c.x - r * 0.12, c.y - r * 0.7, r * 0.24, r * 0.7);
    }
  }
}

function river(ctx, s, project) {
  ctx.strokeStyle = "rgba(140,200,230,.9)"; ctx.lineCap = "round";
  for (let z = s.z + 100; z > s.z - 3200; z -= 130) {
    const a = project(Math.sin(z / 620) * 340, z), b = project(Math.sin((z - 130) / 620) * 340, z - 130);
    if (!a || !b) continue;
    ctx.lineWidth = Math.max(1, 46 * a.scale);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(230,248,255,.75)";
  for (let z = s.z + 100; z > s.z - 3200; z -= 260) {
    const a = project(Math.sin(z / 620) * 340 - 14, z), b = project(Math.sin((z - 130) / 620) * 340 - 14, z - 130);
    if (!a || !b) continue;
    ctx.lineWidth = Math.max(1, 9 * a.scale);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
}

function village(ctx, project, v, isTarget) {
  const p = project(v.x, v.z);
  if (!p || p.x < -160 || p.x > W + 160) return;
  const u = p.scale;
  for (let i = 0; i < v.houses; i++) {
    const hx = v.x + (hash(v.z + i * 17) - 0.5) * 300, hz = v.z + (hash(v.x + i * 23) - 0.5) * 200;
    const hp = project(hx, hz); if (!hp) continue;
    const w = Math.min(52, Math.max(2, 34 * hp.scale)), h = Math.min(40, Math.max(2, 26 * hp.scale));
    ctx.fillStyle = ["#e8dcc4", "#dfc9a8", "#efe3cc"][i % 3];
    ctx.fillRect(hp.x - w / 2, hp.y - h, w, h);
    ctx.fillStyle = ["#a84a3a", "#8c4a34", "#b85c40"][i % 3];
    ctx.beginPath(); ctx.moveTo(hp.x - w * 0.62, hp.y - h); ctx.lineTo(hp.x, hp.y - h * 1.75); ctx.lineTo(hp.x + w * 0.62, hp.y - h); ctx.closePath(); ctx.fill();
    if (u > 0.12) { ctx.fillStyle = "#ffd97a"; ctx.fillRect(hp.x - w * 0.14, hp.y - h * 0.62, w * 0.28, h * 0.34); }
  }
  // church spire — how you spot a village from the high road
  const sp = project(v.x + 40, v.z - 30);
  if (sp) {
    const w = Math.max(2, 20 * sp.scale), h = Math.max(3, 95 * sp.scale);
    ctx.fillStyle = "#e3d7bd"; ctx.fillRect(sp.x - w / 2, sp.y - h * 0.62, w, h * 0.62);
    ctx.fillStyle = "#5a6a7a";
    ctx.beginPath(); ctx.moveTo(sp.x - w * 0.7, sp.y - h * 0.62); ctx.lineTo(sp.x, sp.y - h); ctx.lineTo(sp.x + w * 0.7, sp.y - h * 0.62); ctx.closePath(); ctx.fill();
  }
  if (u > 0.17 && p.dz < 1500) {
    ctx.font = `700 ${Math.min(24, Math.max(11, 30 * u))}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(20,16,32,.55)";
    const label = v.name;
    const tw = ctx.measureText(label).width;
    ctx.fillRect(p.x - tw / 2 - 8, p.y + 8, tw + 16, Math.max(16, 36 * u));
    ctx.fillStyle = isTarget ? "#ffd166" : "#f4f1de";
    ctx.fillText(label, p.x, p.y + 8 + Math.max(13, 27 * u));
  }
}

function targetRing(ctx, project, target, s) {
  const p = project(target.x, target.z);
  if (!p) return;
  const r = 60 * p.scale, pulse = 1 + Math.sin(s.time * 3) * 0.05;
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = Math.max(2, 7 * p.scale);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r * pulse, r * 0.34 * pulse, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = "rgba(255,209,102,.55)"; ctx.lineWidth = Math.max(1, 3 * p.scale);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 2.1, r * 0.72, 0, 0, 7); ctx.stroke();
  // beacon of light so the ring reads from any height
  const grad = ctx.createLinearGradient(0, p.y - 260 * p.scale, 0, p.y);
  grad.addColorStop(0, "rgba(255,209,102,0)"); grad.addColorStop(1, "rgba(255,209,102,.35)");
  ctx.fillStyle = grad;
  ctx.fillRect(p.x - r * 0.5, p.y - 260 * p.scale, r, 260 * p.scale);
}

function aimShadow(ctx, project, s, target) {
  const land = dropPrediction(s);
  const p = project(land.x, land.z);
  if (!p) return;
  const dist = Math.hypot(land.x - target.x, land.z - target.z);
  const hot = dist < 60;
  ctx.strokeStyle = hot ? "#7be495" : "#ffffff";
  ctx.lineWidth = hot ? 4.5 : 3; ctx.setLineDash([8, 5]);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(10, 40 * p.scale), Math.max(4, 14 * p.scale), 0, 0, 7); ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = 2.5;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    ctx.beginPath();
    ctx.moveTo(p.x + dx * Math.max(14, 48 * p.scale), p.y + dy * Math.max(6, 18 * p.scale));
    ctx.lineTo(p.x + dx * Math.max(22, 66 * p.scale), p.y + dy * Math.max(9, 26 * p.scale));
    ctx.stroke();
  }
  ctx.fillStyle = hot ? "#7be495" : "#ffffff";
  ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, 7); ctx.fill();
  ctx.font = "700 13px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillStyle = dist < 60 ? "#7be495" : "#ffffff";
  ctx.fillText(dist < 60 ? "DROP NOW" : `${Math.round(dist)}m`, p.x, p.y - Math.max(10, 30 * p.scale));
}

function drawBag(ctx, project, bag, landed) {
  const p = project(bag.x, bag.z, bag.alt);
  if (!p) return;
  const w = Math.max(3, 30 * p.scale), h = w * 1.25;
  if (!landed) { // sand trail streaming from the neck
    ctx.strokeStyle = "rgba(240,220,170,.8)"; ctx.lineWidth = Math.max(1, w * 0.16);
    ctx.beginPath(); ctx.moveTo(p.x, p.y - h * 0.6);
    ctx.quadraticCurveTo(p.x + Math.sin(bag.spin) * w, p.y - h * 1.7, p.x + Math.sin(bag.spin * 1.3) * w * 1.6, p.y - h * 2.6);
    ctx.stroke();
  }
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(landed ? 0.4 : Math.sin(bag.spin) * 0.35);
  ctx.fillStyle = "#b08954";
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.52, h * 0.55, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#8a6a3e"; ctx.fillRect(-w * 0.16, -h * 0.72, w * 0.32, h * 0.24);
  ctx.strokeStyle = "#6e5330"; ctx.lineWidth = Math.max(1, w * 0.07);
  ctx.beginPath(); ctx.moveTo(-w * 0.5, -h * 0.1); ctx.quadraticCurveTo(0, h * 0.12, w * 0.5, -h * 0.1); ctx.stroke();
  ctx.restore();
}

function windRibbons(ctx, s) {
  const layer = windLayerAt(s.alt);
  const dir = Math.sign(layer.wind) || 1;
  ctx.strokeStyle = layer.ribbon; ctx.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const speed = 60 + Math.abs(layer.wind) * 16;
    const x = ((hash(i * 41) * 1600 + s.time * speed * dir) % 1600 + 1600) % 1600 - 160;
    const y = 90 + hash(i * 53) * 560;
    const len = 34 + Math.abs(layer.wind) * 7;
    ctx.globalAlpha = 0.28 + hash(i * 61) * 0.4;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + dir * len * 0.5, y - 7, x + dir * len, y + Math.sin(s.time * 2 + i) * 5);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function balloon(ctx, s, opts) {
  const cx = W / 2 - 235 + s.lean * 26, cy = 322 + Math.sin(s.time * 0.8) * 7 - s.vy * 3;
  const R = 116;
  // rigging lines
  ctx.strokeStyle = "rgba(60,44,30,.85)"; ctx.lineWidth = 2;
  for (const t of [-0.72, -0.4, 0, 0.4, 0.72]) {
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(t) * R * 0.92, cy + Math.cos(t) * R * 0.86);
    ctx.lineTo(cx + t * 52, cy + R + 76);
    ctx.stroke();
  }
  // envelope: striped gores, lit from the sun side
  const stripes = ["#c0392b", "#f4f1de", "#e67e22", "#f4f1de", "#c0392b", "#f4f1de", "#e67e22", "#f4f1de"];
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, cy, R * 0.94, R * 1.04, 0, 0, 7); ctx.clip();
  stripes.forEach((col, i) => {
    ctx.fillStyle = col;
    const x0 = cx - R + (2 * R * i) / stripes.length;
    ctx.beginPath();
    ctx.moveTo(x0, cy - R * 1.1);
    ctx.quadraticCurveTo(x0 + (x0 - cx) * 0.24, cy, x0, cy + R * 1.1);
    ctx.lineTo(x0 + (2 * R) / stripes.length, cy + R * 1.1);
    ctx.quadraticCurveTo(x0 + (2 * R) / stripes.length + (x0 - cx) * 0.24, cy, x0 + (2 * R) / stripes.length, cy - R * 1.1);
    ctx.closePath(); ctx.fill();
  });
  const shade = ctx.createLinearGradient(cx - R, 0, cx + R, 0);
  shade.addColorStop(0, "rgba(30,20,60,.38)"); shade.addColorStop(0.45, "rgba(255,255,255,.10)"); shade.addColorStop(1, "rgba(255,190,120,.28)");
  ctx.fillStyle = shade; ctx.fillRect(cx - R, cy - R * 1.1, 2 * R, 2.2 * R);
  // patches — she has been flown hard and mended often
  ctx.fillStyle = "rgba(90,110,140,.85)";
  ctx.save(); ctx.translate(cx - 62, cy + 44); ctx.rotate(-0.2); ctx.fillRect(-17, -13, 34, 26); ctx.restore();
  ctx.fillStyle = "rgba(70,130,90,.85)";
  ctx.save(); ctx.translate(cx + 74, cy - 30); ctx.rotate(0.25); ctx.fillRect(-14, -11, 28, 22); ctx.restore();
  ctx.restore();
  ctx.strokeStyle = "rgba(80,40,30,.5)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(cx, cy, R * 0.94, R * 1.04, 0, 0, 7); ctx.stroke();
  // throat and burner flame
  const throatY = cy + R * 1.02;
  ctx.fillStyle = "#7a4a34";
  ctx.beginPath(); ctx.moveTo(cx - 30, throatY - 8); ctx.lineTo(cx + 30, throatY - 8); ctx.lineTo(cx + 16, throatY + 30); ctx.lineTo(cx - 16, throatY + 30); ctx.closePath(); ctx.fill();
  if (opts.burning || s.heat > 68) {
    const fl = 44 + Math.sin(s.time * 31) * 9;
    const fg = ctx.createLinearGradient(0, throatY + 34, 0, throatY - fl);
    fg.addColorStop(0, "rgba(255,120,30,.95)"); fg.addColorStop(0.6, "rgba(255,190,60,.9)"); fg.addColorStop(1, "rgba(255,240,180,0)");
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(cx - 13, throatY + 34); ctx.quadraticCurveTo(cx, throatY - fl, cx + 13, throatY + 34); ctx.closePath(); ctx.fill();
  }
  // basket with the pilot and the countable sandbag rack
  const by = cy + R + 76;
  ctx.fillStyle = "#8a6238";
  ctx.beginPath(); ctx.moveTo(cx - 62, by); ctx.lineTo(cx + 62, by); ctx.lineTo(cx + 50, by + 58); ctx.lineTo(cx - 50, by + 58); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(70,48,24,.8)"; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(cx - 60 + i * 3, by + 12 + i * 13); ctx.lineTo(cx + 60 - i * 3, by + 12 + i * 13); ctx.stroke(); }
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 17, by); ctx.lineTo(cx + i * 14, by + 58); ctx.stroke(); }
  // pilot: cap, scarf streaming with the layer wind
  const layer = windLayerAt(s.alt), dir = Math.sign(layer.wind) || 1;
  ctx.fillStyle = "#33506e"; ctx.fillRect(cx - 11, by - 34, 22, 36);
  ctx.fillStyle = "#e8b88a"; ctx.beginPath(); ctx.arc(cx, by - 44, 12, 0, 7); ctx.fill();
  ctx.fillStyle = "#7a3b2e"; ctx.beginPath(); ctx.arc(cx, by - 49, 12.5, Math.PI, 0); ctx.fill();
  ctx.fillRect(cx - 13, by - 51, 26, 4);
  ctx.strokeStyle = "#e8c84a"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(cx - dir * 6, by - 36);
  ctx.quadraticCurveTo(cx - dir * 40, by - 44 + Math.sin(s.time * 6) * 5, cx - dir * 68, by - 34 + Math.sin(s.time * 6 + 1) * 8);
  ctx.stroke();
  // sandbags hanging on the rack — count them: that is your altitude budget
  for (let i = 0; i < BALLOON.maxBags; i++) {
    const bx = cx - 84 + (i % 4) * 16 + (i >= 4 ? 118 : 0);
    const byy = by + 16 + Math.floor(i / 4) * 4 + (i % 2) * 22;
    if (i < s.bags) {
      ctx.strokeStyle = "rgba(60,44,30,.9)"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(bx, by + 2); ctx.lineTo(bx, byy - 8); ctx.stroke();
      ctx.fillStyle = "#b08954";
      ctx.beginPath(); ctx.ellipse(bx, byy + 4, 9, 12, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#8a6a3e"; ctx.fillRect(bx - 3, byy - 11, 6, 6);
    } else {
      ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.setLineDash([3, 4]); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(bx, byy + 4, 9, 12, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  // shadow on the fields far below
  ctx.fillStyle = "rgba(20,30,20,.28)";
  ctx.beginPath(); ctx.ellipse(cx + 60, H - 66, 92, 17, 0, 0, 7); ctx.fill();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(18,14,34,.78)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,.5)"; ctx.lineWidth = 1.5; ctx.stroke();
}

function hud(ctx, s, contract, target) {
  const layer = windLayerAt(s.alt);
  panel(ctx, 18, 16, 430, 104);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd166"; ctx.font = "700 30px Georgia, serif";
  ctx.fillText(TITLE, 36, 54);
  ctx.fillStyle = "#f4f1de"; ctx.font = "italic 16px Georgia, serif";
  ctx.fillText(TAGLINE, 36, 80);
  ctx.font = "700 14px Georgia, serif"; ctx.fillStyle = "#b8c7dd";
  ctx.fillText(`CONTRACT ${s.contract + 1}/18 · ${contract.cargo.toUpperCase()} → ${target.name} · ${contract.pay}¢`, 36, 104);

  panel(ctx, 862, 16, 400, 104);
  ctx.font = "700 15px Georgia, serif"; ctx.fillStyle = "#8ecae6";
  ctx.fillText("ALT", 884, 46); ctx.fillText("SPD", 1004, 46); ctx.fillText("HDG", 1124, 46);
  ctx.fillStyle = "#ffffff"; ctx.font = "700 34px Georgia, serif";
  ctx.fillText(`${Math.round(s.alt)}m`, 882, 84);
  ctx.fillText(`${speedKmh(s)}`, 1002, 84);
  ctx.fillText(`${String(headingDeg(s)).padStart(3, "0")}°`, 1122, 84);
  ctx.font = "700 13px Georgia, serif"; ctx.fillStyle = layer.ribbon;
  const arrow = layer.wind > 2 ? "→→" : layer.wind < -2 ? "←←" : "·";
  ctx.fillText(`${layer.name} ${arrow} ${Math.abs(layer.wind)} m/s`, 884, 108);
  ctx.fillStyle = s.vy > 0.4 ? "#7be495" : s.vy < -0.4 ? "#ff9a8a" : "#f4f1de";
  ctx.fillText(`${s.vy >= 0 ? "▲" : "▼"} ${Math.abs(s.vy).toFixed(1)} m/s`, 1080, 108);

  // bottom-left: the two budgets — bags and burner
  panel(ctx, 18, H - 108, 430, 90);
  ctx.fillStyle = "#ffd166"; ctx.font = "700 14px Georgia, serif";
  ctx.fillText(`BALLAST  ${s.bags}/${BALLOON.maxBags} BAGS — SPACE TO LET GO`, 36, H - 78);
  for (let i = 0; i < BALLOON.maxBags; i++) {
    ctx.fillStyle = i < s.bags ? "#d9a45b" : "rgba(255,255,255,.16)";
    ctx.beginPath(); ctx.ellipse(48 + i * 30, H - 52, 11, 14, 0, 0, 7); ctx.fill();
    if (i < s.bags) { ctx.fillStyle = "#8a6a3e"; ctx.fillRect(45 + i * 30, H - 70, 6, 7); }
  }
  ctx.fillStyle = "#f4f1de"; ctx.font = "700 13px Georgia, serif";
  ctx.fillText("HEAT", 316, H - 58); ctx.fillText("FUEL", 316, H - 34);
  gauge(ctx, 362, H - 68, 68, s.heat / 100, "#ff9a3d");
  gauge(ctx, 362, H - 44, 68, Math.max(0, s.fuel) / 100, "#8ecae6");

  panel(ctx, 902, H - 108, 360, 90);
  ctx.fillStyle = "#f4f1de"; ctx.font = "700 15px Georgia, serif";
  ctx.fillText(`DELIVERED ${s.delivered}/18   SCORE ${s.score}`, 922, H - 74);
  ctx.font = "14px Georgia, serif"; ctx.fillStyle = "#b8c7dd";
  ctx.fillText("W burn · S vent · A/D lean · SPACE drop", 922, H - 48);
  ctx.fillText("M valley chart — climb to change roads", 922, H - 26);
  if (s.message) {
    ctx.textAlign = "center"; ctx.fillStyle = "#ffd166"; ctx.font = "700 24px Georgia, serif";
    ctx.fillText(s.message, W / 2, 158);
  }
}

function gauge(ctx, x, y, w, frac, col) {
  ctx.fillStyle = "rgba(255,255,255,.16)"; ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = col; ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), 10);
}

function banner(ctx, text, sub) {
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(18,14,34,.72)";
  ctx.beginPath(); ctx.roundRect(W / 2 - 340, 176, 680, sub ? 104 : 72, 14); ctx.fill();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#ffd166"; ctx.font = "700 34px Georgia, serif";
  ctx.fillText(text, W / 2, 224);
  if (sub) { ctx.fillStyle = "#f4f1de"; ctx.font = "italic 18px Georgia, serif"; ctx.fillText(sub, W / 2, 256); }
}

// ---- valley chart: all 12 villages, the 3 wind roads, the 18 contracts ----
export function drawMap(ctx, s) {
  ctx.fillStyle = "#e9dcbc"; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#dcc794"; for (let i = 0; i < 300; i++) ctx.fillRect(hash(i) * W, hash(i * 3) * H, 3, 3);
  ctx.strokeStyle = "#8a6a3e"; ctx.lineWidth = 3; ctx.strokeRect(26, 26, W - 52, H - 52);
  ctx.lineWidth = 1; ctx.strokeRect(38, 38, W - 76, H - 76);
  ctx.textAlign = "center"; ctx.fillStyle = "#4a3421";
  ctx.font = "700 40px Georgia, serif"; ctx.fillText("THE VALLEY CHART", 440, 92);
  ctx.font = "italic 18px Georgia, serif";
  ctx.fillText("12 villages · 3 wind roads · 18 contracts — weight is altitude", 440, 122);
  // river
  const mx = (x) => 450 + x * 0.32, mz = (z) => 445 - z * 0.108;
  ctx.strokeStyle = "#7ab3cc"; ctx.lineWidth = 13; ctx.lineCap = "round"; ctx.beginPath();
  for (let z = 3000; z >= -1700; z -= 120) { const x = mx(Math.sin(z / 620) * 340), y = mz(z); z === 3000 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.stroke();
  // canyon walls at the south end
  ctx.fillStyle = "#b0794f";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) { const y = 560 + i * 24, x = 470 + side * (150 + hash(i + side) * 46); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.lineTo(470 + side * 330, 760); ctx.lineTo(470 + side * 330, 560); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#6e4a2a"; ctx.font = "700 15px Georgia, serif";
  ctx.fillText("THE CANYON", 470, 742);
  VILLAGES.forEach((v, i) => {
    const x = mx(v.x), y = mz(v.z), isTarget = CONTRACTS[s.contract].village === i;
    ctx.fillStyle = isTarget ? "#c0392b" : "#8a6238";
    ctx.beginPath(); ctx.arc(x, y, isTarget ? 11 : 8, 0, 7); ctx.fill();
    ctx.fillStyle = "#f7efda"; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill();
    ctx.textAlign = v.x < 0 ? "right" : "left";
    ctx.fillStyle = "#4a3421"; ctx.font = "700 16px Georgia, serif";
    ctx.fillText(v.name, x + (v.x < 0 ? -16 : 16), y + 2);
    ctx.font = "italic 13px Georgia, serif"; ctx.fillStyle = "#7a5c38";
    ctx.fillText(`needs ${v.need}`, x + (v.x < 0 ? -16 : 16), y + 20);
  });
  // balloon marker
  const bx = mx(s.x), by = mz(s.z);
  ctx.fillStyle = "#c0392b"; ctx.beginPath(); ctx.ellipse(bx, by - 16, 13, 16, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#f4f1de"; ctx.fillRect(bx - 4, by - 32, 8, 32);
  ctx.fillStyle = "#8a6238"; ctx.fillRect(bx - 6, by + 2, 12, 9);
  ctx.textAlign = "center"; ctx.fillStyle = "#c0392b"; ctx.font = "700 14px Georgia, serif";
  ctx.fillText(`YOU · ${Math.round(s.alt)}m`, bx, by - 44);
  // compass rose
  ctx.save(); ctx.translate(112, 470);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i % 2 ? "#b08954" : "#6e4a2a";
    ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(8, 0); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = "#4a3421"; ctx.font = "700 22px Georgia, serif"; ctx.fillText("N", 112, 396);
  // wind roads panel
  panel(ctx, 880, 70, 352, 300);
  ctx.textAlign = "left"; ctx.fillStyle = "#ffd166"; ctx.font = "700 21px Georgia, serif";
  ctx.fillText("THE THREE ROADS", 904, 108);
  WIND_LAYERS.slice().reverse().forEach((layer, i) => {
    const y = 140 + i * 74;
    ctx.fillStyle = layer.ribbon; ctx.font = "700 18px Georgia, serif";
    const arrow = layer.wind > 2 ? "→→→ east" : layer.wind < -2 ? "←←← west" : "— still —";
    ctx.fillText(layer.name, 904, y);
    ctx.fillStyle = "#f4f1de"; ctx.font = "15px Georgia, serif";
    ctx.fillText(`${layer.altMin}–${layer.altMax}m · ${arrow} ${Math.abs(layer.wind)} m/s`, 904, y + 24);
    ctx.strokeStyle = layer.ribbon; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(904, y + 38); ctx.lineTo(1208, y + 38); ctx.stroke();
  });
  ctx.fillStyle = "#b8c7dd"; ctx.font = "italic 14px Georgia, serif";
  ctx.fillText("Drop a bag to climb onto the high road.", 904, 352);
  // contract ledger
  panel(ctx, 880, 392, 352, 336);
  ctx.fillStyle = "#ffd166"; ctx.font = "700 21px Georgia, serif";
  ctx.fillText("CONTRACT LEDGER", 904, 430);
  ctx.font = "14px Georgia, serif";
  CONTRACTS.forEach((c, i) => {
    const y = 456 + i * 15.2;
    ctx.fillStyle = i === s.contract ? "#ffd166" : i < s.contract ? "#7be495" : "#d8e2ef";
    ctx.fillText(`${i < s.contract ? "✓" : i === s.contract ? "►" : "·"} ${c.cargo} → ${VILLAGES[c.village].name}`, 904, y);
    ctx.textAlign = "right"; ctx.fillText(`${c.pay}¢`, 1208, y); ctx.textAlign = "left";
  });
}

// ---- basket view: instruments lit, rack countable, burner roaring ----
export function drawBasket(ctx, s) {
  const dusk = false;
  sky(ctx, dusk);
  const project = projector(s);
  fields(ctx, s, project, dusk);
  river(ctx, s, project);
  const contract = CONTRACTS[s.contract], target = VILLAGES[contract.village];
  village(ctx, project, target, true);
  targetRing(ctx, project, target, s);
  aimShadow(ctx, project, s, target);
  windRibbons(ctx, s);
  // envelope looming overhead
  ctx.save(); ctx.beginPath(); ctx.ellipse(W / 2, -330, 560, 470, 0, 0, 7); ctx.clip();
  const stripes = ["#c0392b", "#f4f1de", "#e67e22", "#f4f1de", "#c0392b", "#f4f1de", "#e67e22", "#f4f1de", "#c0392b"];
  stripes.forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(W / 2 - 560 + i * 125, -820, 125, 980); });
  const shade = ctx.createLinearGradient(0, -800, 0, 140);
  shade.addColorStop(0, "rgba(30,20,60,.45)"); shade.addColorStop(1, "rgba(255,190,120,.15)");
  ctx.fillStyle = shade; ctx.fillRect(0, -820, W, 980);
  ctx.restore();
  ctx.strokeStyle = "rgba(60,44,30,.9)"; ctx.lineWidth = 3;
  for (const t of [-0.85, -0.55, -0.25, 0.25, 0.55, 0.85]) {
    ctx.beginPath(); ctx.moveTo(W / 2 + t * 430, 60); ctx.lineTo(W / 2 + t * 330, 560); ctx.stroke();
  }
  // burner block + flame
  ctx.fillStyle = "#3c3f4a"; ctx.fillRect(W / 2 - 46, 300, 92, 54);
  ctx.fillStyle = "#565b6a"; ctx.fillRect(W / 2 - 46, 300, 92, 12);
  const fl = 150 + Math.sin(s.time * 29) * 26;
  const fg = ctx.createLinearGradient(0, 300, 0, 300 - fl);
  fg.addColorStop(0, "rgba(255,110,25,.98)"); fg.addColorStop(0.55, "rgba(255,185,55,.92)"); fg.addColorStop(1, "rgba(255,242,190,0)");
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.moveTo(W / 2 - 30, 302); ctx.quadraticCurveTo(W / 2, 300 - fl, W / 2 + 30, 302); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffd166"; ctx.font = "700 15px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("BURNER — HOLD W", W / 2, 382);
  // basket rim across the bottom
  const rim = ctx.createLinearGradient(0, 540, 0, H);
  rim.addColorStop(0, "#9a6f3e"); rim.addColorStop(1, "#6e4a26");
  ctx.fillStyle = rim; ctx.fillRect(0, 552, W, H - 552);
  ctx.strokeStyle = "rgba(60,40,18,.75)"; ctx.lineWidth = 3;
  for (let y = 584; y < H; y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  for (let x = 20; x < W; x += 44) { ctx.beginPath(); ctx.moveTo(x, 552); ctx.lineTo(x - 14, H); ctx.stroke(); }
  ctx.fillStyle = "#7a5630"; ctx.fillRect(0, 540, W, 20);
  // instrument board
  panel(ctx, 70, 560, 520, 196);
  dial(ctx, 168, 638, 54, (s.alt / BALLOON.ceiling), `${Math.round(s.alt)}m`, "ALTITUDE");
  dial(ctx, 330, 638, 54, speedKmh(s) / 60, `${speedKmh(s)} km/h`, "SPEED");
  dial(ctx, 492, 638, 54, headingDeg(s) / 360, `${String(headingDeg(s)).padStart(3, "0")}°`, "HEADING");
  ctx.fillStyle = "#f4f1de"; ctx.font = "700 14px Georgia, serif"; ctx.textAlign = "left";
  ctx.fillText("HEAT", 96, 742); gauge(ctx, 146, 732, 150, s.heat / 100, "#ff9a3d");
  ctx.fillText("FUEL", 330, 742); gauge(ctx, 380, 732, 150, Math.max(0, s.fuel) / 100, "#8ecae6");
  // the rack: eight hooks, bags you can count
  panel(ctx, 660, 560, 550, 196);
  ctx.fillStyle = "#ffd166"; ctx.font = "700 20px Georgia, serif";
  ctx.fillText(`THE RACK — ${s.bags} OF ${BALLOON.maxBags} BAGS ABOARD`, 688, 600);
  ctx.font = "italic 15px Georgia, serif"; ctx.fillStyle = "#d8e2ef";
  ctx.fillText("Each bag you let go buys +1.9 m/s of climb. Spend them like money.", 688, 628);
  for (let i = 0; i < BALLOON.maxBags; i++) {
    const bx = 716 + i * 62, by = 688;
    ctx.strokeStyle = "#c9a86a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bx, 646); ctx.lineTo(bx, by - 26); ctx.stroke();
    if (i < s.bags) {
      ctx.fillStyle = "#b08954";
      ctx.beginPath(); ctx.ellipse(bx, by + 8, 24, 33, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#8a6a3e"; ctx.fillRect(bx - 8, by - 34, 16, 14);
      ctx.strokeStyle = "#6e5330"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(bx - 23, by - 2); ctx.quadraticCurveTo(bx, by + 10, bx + 23, by - 2); ctx.stroke();
      ctx.fillStyle = "#f7efda"; ctx.font = "700 15px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText(String(i + 1), bx, by + 22); ctx.textAlign = "left";
    } else {
      ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.setLineDash([5, 6]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(bx, by + 8, 24, 33, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.font = "700 13px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText("GONE", bx, by + 14); ctx.textAlign = "left";
    }
  }
  hudTopOnly(ctx, s, contract, target);
}

function dial(ctx, cx, cy, r, frac, value, label) {
  ctx.fillStyle = "#f7efda"; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.strokeStyle = "#8a6a3e"; ctx.lineWidth = 5; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 10;
    ctx.strokeStyle = "#4a3421"; ctx.lineWidth = i % 5 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12));
    ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = "#c0392b"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 16), cy + Math.sin(a) * (r - 16)); ctx.stroke();
  ctx.fillStyle = "#4a3421"; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.fill();
  ctx.textAlign = "center"; ctx.fillStyle = "#4a3421"; ctx.font = "700 19px Georgia, serif";
  ctx.fillText(value, cx, cy + r - 14);
  ctx.fillStyle = "#ffd166"; ctx.font = "700 13px Georgia, serif";
  ctx.fillText(label, cx, cy + r + 20);
  ctx.textAlign = "left";
}

function hudTopOnly(ctx, s, contract, target) {
  panel(ctx, 18, 16, 430, 104);
  ctx.textAlign = "left"; ctx.fillStyle = "#ffd166"; ctx.font = "700 30px Georgia, serif";
  ctx.fillText(TITLE, 36, 54);
  ctx.fillStyle = "#f4f1de"; ctx.font = "italic 16px Georgia, serif";
  ctx.fillText(TAGLINE, 36, 80);
  ctx.font = "700 14px Georgia, serif"; ctx.fillStyle = "#b8c7dd";
  ctx.fillText(`CONTRACT ${s.contract + 1}/18 · ${contract.cargo.toUpperCase()} → ${target.name}`, 36, 104);
  const layer = windLayerAt(s.alt);
  panel(ctx, 902, 16, 360, 104);
  ctx.fillStyle = layer.ribbon; ctx.font = "700 22px Georgia, serif";
  ctx.fillText(layer.name, 926, 56);
  ctx.fillStyle = "#f4f1de"; ctx.font = "16px Georgia, serif";
  ctx.fillText(`wind ${layer.wind > 0 ? "east" : layer.wind < 0 ? "west" : "still"} ${Math.abs(layer.wind)} m/s · ${s.vy >= 0 ? "climbing" : "sinking"} ${Math.abs(s.vy).toFixed(1)} m/s`, 926, 86);
  ctx.fillText("SPACE — let a bag go and climb", 926, 108);
}
