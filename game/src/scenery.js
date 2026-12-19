// Painting the valley: sky and ridges first, then the patchwork ground
// in perspective, the river, the strip, villages and the sky rings.
import { RUNWAY, project, riverX } from "./world.js";

export function drawSky(ctx, view, palette, plane, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, view.horizon + 160);
  grad.addColorStop(0, palette.skyTop);
  grad.addColorStop(0.55, palette.skyMid);
  grad.addColorStop(1, palette.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);

  // Sun sits north-east; it slides across the canopy as you turn.
  const sunAngle = wrap(0.65 - plane.heading);
  if (Math.abs(sunAngle) < 1.5) {
    const sx = view.cx + Math.tan(sunAngle) * view.focal;
    const sy = view.horizon - 150 + plane.pitch * 120;
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 240);
    glow.addColorStop(0, palette.sunGlow);
    glow.addColorStop(1, "rgba(255,200,120,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 240, sy - 240, 480, 480);
    ctx.fillStyle = palette.sun;
    ctx.beginPath(); ctx.arc(sx, sy, 25, 0, Math.PI * 2); ctx.fill();
  }

  drawRidge(ctx, view, plane, palette.farRidge, 0.35, 118, 11);
  drawRidge(ctx, view, plane, palette.nearRidge, 0.6, 66, 23, false);
  void time;
}

function drawRidge(ctx, view, plane, colour, parallax, height, seed, snow = true) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, view.horizon + 4);
  for (let x = 0; x <= view.w; x += 32) {
    const a = plane.heading * parallax + x / view.w * 2.4;
    const peak = Math.abs(Math.sin(a * 3.1 + seed)) * height
      + Math.abs(Math.sin(a * 7.7 + seed * 2)) * height * 0.35;
    ctx.lineTo(x, view.horizon - peak + plane.pitch * 90);
  }
  ctx.lineTo(view.w, view.horizon + 4);
  ctx.closePath();
  ctx.fill();
  if (!snow) return;
  // Snow flecks on the far ridge line.
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  for (let x = 24; x < view.w; x += 128) {
    const a = plane.heading * parallax + x / view.w * 2.4;
    const peak = Math.abs(Math.sin(a * 3.1 + seed)) * height;
    if (peak > height * 0.72) {
      ctx.beginPath();
      ctx.moveTo(x - 13, view.horizon - peak + 15 + plane.pitch * 90);
      ctx.lineTo(x, view.horizon - peak + plane.pitch * 90);
      ctx.lineTo(x + 13, view.horizon - peak + 15 + plane.pitch * 90);
      ctx.closePath(); ctx.fill();
    }
  }
}

export function drawGround(ctx, view, palette, plane) {
  ctx.fillStyle = palette.fieldA;
  ctx.fillRect(0, view.horizon, view.w, view.h - view.horizon);
  // Patchwork fields: a local grid of ground quads, far ones first.
  const cell = 420;
  const baseX = Math.round(plane.x / cell);
  const baseZ = Math.round(plane.z / cell);
  const quads = [];
  for (let i = -14; i <= 14; i++) {
    for (let j = -3; j <= 26; j++) {
      const gx = (baseX + i) * cell;
      const gz = (baseZ + j) * cell;
      const corners = [
        project(plane, gx, 0, gz, view),
        project(plane, gx + cell, 0, gz, view),
        project(plane, gx + cell, 0, gz + cell, view),
        project(plane, gx, 0, gz + cell, view),
      ];
      if (corners.some((c) => !c)) continue;
      const depth = Math.min(...corners.map((c) => c.forward));
      quads.push({ corners, depth, i: baseX + i, j: baseZ + j });
    }
  }
  quads.sort((a, b) => b.depth - a.depth);
  const tones = [palette.fieldA, palette.fieldB, palette.fieldC, palette.fieldA];
  for (const q of quads) {
    const pick = Math.abs((q.i * 31 + q.j * 17) % 4);
    ctx.fillStyle = tones[pick];
    ctx.beginPath();
    q.corners.forEach((c, k) => k === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(46,74,40,0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  drawRiver(ctx, view, palette, plane);
  drawRoads(ctx, view, plane);
}

function ribbon(ctx, view, plane, points, width, colour) {
  const left = [];
  const right = [];
  for (const p of points) {
    const l = project(plane, p.x - width / 2, 0, p.z, view);
    const r = project(plane, p.x + width / 2, 0, p.z, view);
    if (l && r && l.forward > 140) { left.push(l); right.push(r); }
  }
  if (left.length < 2) return;
  ctx.fillStyle = colour;
  ctx.beginPath();
  left.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  right.reverse().forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.closePath(); ctx.fill();
}

function drawRiver(ctx, view, palette, plane) {
  const points = [];
  for (let z = plane.z - 600; z < plane.z + 7600; z += 300) {
    points.push({ x: riverX(z), z });
  }
  ribbon(ctx, view, plane, points, 150, palette.river);
  ribbon(ctx, view, plane, points, 60, "rgba(255,255,255,0.35)");
}

function drawRoads(ctx, view, plane) {
  const coast = [];
  for (let z = plane.z - 600; z < plane.z + 7600; z += 400) {
    coast.push({ x: 560 + Math.sin(z / 2100) * 160, z });
  }
  ribbon(ctx, view, plane, coast, 17, "#c9b18a");
}

export function drawRunway(ctx, view, plane, time) {
  const hw = RUNWAY.width / 2;
  const hl = RUNWAY.length / 2;
  const corners = [
    project(plane, -hw, 0, -hl, view), project(plane, hw, 0, -hl, view),
    project(plane, hw, 0, hl, view), project(plane, -hw, 0, hl, view),
  ];
  if (corners.some((c) => !c)) return;
  ctx.fillStyle = "#3c4148";
  quad(ctx, corners);
  // Threshold piano keys and centreline dashes.
  ctx.fillStyle = "#f4f1e4";
  for (let i = -3; i <= 3; i++) {
    const a = project(plane, i * 6 - 2, 0, -hl + 8, view);
    const b = project(plane, i * 6 + 2, 0, -hl + 8, view);
    const c = project(plane, i * 6 + 2, 0, -hl + 74, view);
    const d = project(plane, i * 6 - 2, 0, -hl + 74, view);
    if (a && b && c && d) quad(ctx, [a, b, c, d]);
  }
  for (let z = -hl + 130; z < hl - 60; z += 110) {
    const a = project(plane, -2.4, 0, z, view);
    const b = project(plane, 2.4, 0, z, view);
    const c = project(plane, 2.4, 0, z + 52, view);
    const d = project(plane, -2.4, 0, z + 52, view);
    if (a && b && c && d) quad(ctx, [a, b, c, d]);
  }
  // Edge lights, amber and lit.
  for (let z = -hl; z <= hl; z += 98) {
    for (const side of [-1, 1]) {
      const p = project(plane, side * (hw + 7), 2, z, view);
      if (!p) continue;
      const r = Math.max(1.6, 3.2 * p.scale);
      ctx.fillStyle = Math.sin(time / 240 + z) > 0 ? "#ffd166" : "#ff9f43";
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Windsock and the little hangar beside the strip.
  drawHangar(ctx, view, plane);
}

function drawHangar(ctx, view, plane) {
  const base = project(plane, 150, 0, -260, view);
  const top = project(plane, 150, 34, -260, view);
  const right = project(plane, 240, 0, -260, view);
  if (!base || !top || !right) return;
  const w = Math.abs(right.x - base.x);
  const h = Math.abs(base.y - top.y);
  ctx.fillStyle = "#8a4b3a";
  ctx.fillRect(base.x, base.y - h * 0.62, w, h * 0.62);
  ctx.fillStyle = "#5d3a34";
  ctx.beginPath();
  ctx.moveTo(base.x - w * 0.06, base.y - h * 0.62);
  ctx.lineTo(base.x + w / 2, base.y - h);
  ctx.lineTo(base.x + w * 1.06, base.y - h * 0.62);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#2e2a33";
  ctx.fillRect(base.x + w * 0.22, base.y - h * 0.5, w * 0.56, h * 0.5);
}

function quad(ctx, pts) {
  ctx.beginPath();
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.closePath(); ctx.fill();
}

export function drawObjects(ctx, view, plane, valley, time) {
  const items = [];
  for (const t of valley.trees) items.push({ kind: "tree", ...t });
  for (const h of valley.houses) items.push({ kind: "house", ...h });
  for (const t of valley.turbines) items.push({ kind: "turbine", ...t });
  const projected = [];
  for (const item of items) {
    const p = project(plane, item.x, 0, item.z, view);
    if (p && p.forward < 5200 && p.x > -160 && p.x < view.w + 160) {
      projected.push({ item, p });
    }
  }
  projected.sort((a, b) => b.p.forward - a.p.forward);
  for (const { item, p } of projected) {
    if (item.kind === "tree") drawTree(ctx, p, item);
    else if (item.kind === "house") drawHouse(ctx, p, item);
    else drawTurbine(ctx, p, item, time);
  }
  drawLighthouse(ctx, view, plane, time);
}

function drawTree(ctx, p, tree) {
  const h = tree.h * p.scale;
  if (h < 2) return;
  ctx.fillStyle = "#5a4030";
  ctx.fillRect(p.x - h * 0.04, p.y - h * 0.3, h * 0.08, h * 0.3);
  ctx.fillStyle = tree.tone < 0.5 ? "#2f5d3a" : "#3c7048";
  for (let tier = 0; tier < 3; tier++) {
    const w = h * (0.62 - tier * 0.16);
    const yBase = p.y - h * (0.22 + tier * 0.26);
    ctx.beginPath();
    ctx.moveTo(p.x - w / 2, yBase);
    ctx.lineTo(p.x, yBase - h * 0.42);
    ctx.lineTo(p.x + w / 2, yBase);
    ctx.closePath(); ctx.fill();
  }
}

function drawHouse(ctx, p, house) {
  const w = house.w * p.scale;
  const h = house.h * p.scale;
  if (w < 2) return;
  ctx.fillStyle = "#e8dcc4";
  ctx.fillRect(p.x - w / 2, p.y - h, w, h);
  ctx.fillStyle = house.roof < 0.5 ? "#9c4a38" : "#6e4a3a";
  ctx.beginPath();
  ctx.moveTo(p.x - w * 0.62, p.y - h);
  ctx.lineTo(p.x, p.y - h * 1.55);
  ctx.lineTo(p.x + w * 0.62, p.y - h);
  ctx.closePath(); ctx.fill();
  if (house.lit && w > 7) {
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(p.x - w * 0.28, p.y - h * 0.68, w * 0.16, h * 0.24);
    ctx.fillRect(p.x + w * 0.12, p.y - h * 0.68, w * 0.16, h * 0.24);
  }
}

function drawTurbine(ctx, p, turbine, time) {
  const h = turbine.h * p.scale;
  if (h < 4) return;
  ctx.strokeStyle = "#eef2f2";
  ctx.lineWidth = Math.max(1, h * 0.035);
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - h); ctx.stroke();
  const cy = p.y - h;
  for (let blade = 0; blade < 3; blade++) {
    const a = turbine.phase + time / 620 + blade * (Math.PI * 2 / 3);
    ctx.beginPath();
    ctx.moveTo(p.x, cy);
    ctx.lineTo(p.x + Math.cos(a) * h * 0.34, cy + Math.sin(a) * h * 0.34);
    ctx.stroke();
  }
}

function drawLighthouse(ctx, view, plane, time) {
  const base = project(plane, 760, 0, 7600, view);
  const top = project(plane, 760, 150, 7600, view);
  if (!base || !top) return;
  const h = base.y - top.y;
  const w = Math.max(3, h * 0.16);
  for (let band = 0; band < 5; band++) {
    ctx.fillStyle = band % 2 ? "#c94f42" : "#f2ead8";
    const y0 = base.y - (h / 5) * (band + 1);
    ctx.fillRect(base.x - w / 2, y0, w, h / 5 + 1);
  }
  ctx.fillStyle = "#2e2a33";
  ctx.fillRect(base.x - w * 0.42, top.y - h * 0.09, w * 0.84, h * 0.09);
  const sweep = Math.sin(time / 900);
  ctx.fillStyle = "rgba(255,240,170,0.35)";
  ctx.beginPath();
  ctx.moveTo(base.x, top.y - h * 0.04);
  ctx.lineTo(base.x + sweep * h * 2.6, top.y + h * 0.16);
  ctx.lineTo(base.x + sweep * h * 2.6, top.y + h * 0.42);
  ctx.closePath(); ctx.fill();
}

export function drawClouds(ctx, view, palette, plane, valley) {
  const sorted = valley.clouds
    .map((c) => ({ c, p: project(plane, c.x, c.y, c.z, view) }))
    .filter((e) => e.p && e.p.forward > 800 && e.p.forward < 9000)
    .sort((a, b) => b.p.forward - a.p.forward);
  ctx.fillStyle = palette.cloud;
  for (const { c, p } of sorted) {
    const w = Math.min(215, c.w * p.scale);
    if (w < 14) continue;
    for (const [ox, oy, r] of [[-0.3, 0.05, 0.3], [0, -0.08, 0.42], [0.32, 0.04, 0.28]]) {
      ctx.beginPath();
      ctx.ellipse(p.x + ox * w, p.y + oy * w, r * w, r * w * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawRings(ctx, view, plane, rings, nextIndex, time) {
  rings.forEach((ring, i) => {
    if (i < nextIndex || i > nextIndex + 1) return;
    const p = project(plane, ring.x, ring.y, ring.z, view);
    if (!p) return;
    const r = ring.r * p.scale;
    if (r < 3) return;
    const isNext = i === nextIndex;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(plane.bank * -0.35);
    ctx.lineWidth = Math.max(2, r * 0.09);
    ctx.strokeStyle = isNext ? "#ffb703" : "rgba(255,209,102,0.45)";
    ctx.shadowColor = isNext ? "rgba(255,183,3,0.9)" : "transparent";
    ctx.shadowBlur = isNext ? 18 : 0;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = isNext ? "#fff3c4" : "rgba(255,243,196,0.4)";
    ctx.lineWidth = Math.max(1, r * 0.03);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2); ctx.stroke();
    // Guide chevrons pulse toward the hoop centre.
    if (isNext) {
      const pulse = 0.55 + Math.sin(time / 260) * 0.2;
      ctx.fillStyle = `rgba(255,183,3,${pulse})`;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * r * 1.25, -r * 0.16);
        ctx.lineTo(dir * r * 1.02, 0);
        ctx.lineTo(dir * r * 1.25, r * 0.16);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  });
}

export function drawDropZones(ctx, view, plane, zones, nextIndex, time) {
  zones.forEach((zone, i) => {
    if (i < nextIndex) return;
    const centre = project(plane, zone.x, 0, zone.z, view);
    if (!centre) return;
    const isNext = i === nextIndex;
    ctx.strokeStyle = isNext ? "#ff5d5d" : "rgba(255,120,120,0.4)";
    ctx.lineWidth = 3;
    for (const frac of [1, 0.62, 0.28]) {
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.35) {
        const p = project(plane,
          zone.x + Math.cos(a) * zone.r * frac, 0,
          zone.z + Math.sin(a) * zone.r * frac, view);
        if (!p) continue;
        a === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
    // A column of light so the green reads from altitude.
    const top = project(plane, zone.x, 190 + Math.sin(time / 500) * 14, zone.z, view);
    if (top && isNext) {
      const grad = ctx.createLinearGradient(0, top.y, 0, centre.y);
      grad.addColorStop(0, "rgba(255,93,93,0)");
      grad.addColorStop(1, "rgba(255,93,93,0.4)");
      ctx.fillStyle = grad;
      const w = Math.max(6, zone.r * centre.scale * 0.5);
      ctx.fillRect(centre.x - w / 2, top.y, w, centre.y - top.y);
    }
  });
}

export function drawCrates(ctx, view, plane, crates) {
  for (const crate of crates) {
    const p = project(plane, crate.x, crate.y, crate.z, view);
    if (!p) continue;
    const s = Math.max(3, 7 * p.scale);
    if (!crate.landed) {
      ctx.fillStyle = "#ff8c42";
      ctx.beginPath();
      ctx.arc(p.x, p.y - s * 1.7, s * 1.5, Math.PI, 0);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(60,40,20,0.7)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x - s * 1.5, p.y - s * 1.7); ctx.lineTo(p.x, p.y);
      ctx.moveTo(p.x + s * 1.5, p.y - s * 1.7); ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    ctx.fillStyle = "#a9713f";
    ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    ctx.strokeStyle = "#6e4a26";
    ctx.strokeRect(p.x - s / 2, p.y - s / 2, s, s);
  }
}

function wrap(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
