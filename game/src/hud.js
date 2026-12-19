// Heads-up display: altitude, speed and heading big enough to read at a
// glance, the mission banner, a compass ribbon, fuel and hull bars, and
// an arrow that always knows where the next objective lives.
import { headingDegrees, wrapAngle } from "./flight.js";
import { currentObjective, objectiveTarget } from "./missions.js";

export function drawHud(ctx, view, state, time) {
  const { plane, mission } = state;
  ctx.save();
  drawTopBar(ctx, view, state);
  drawCompass(ctx, view, plane);
  drawObjectiveArrow(ctx, view, state);
  if (state.camera !== "cockpit") drawBars(ctx, view, plane);
  if (plane.stall > 0 && Math.sin(time / 130) > -0.2) {
    banner(ctx, view, "STALL — nose down, add throttle", "#ff5d5d", 150);
  } else if (plane.fuel < 18 && plane.fuel > 0) {
    banner(ctx, view, "Fuel low — the strip is home", "#ffb703", 150);
  } else if (plane.fuel <= 0) {
    banner(ctx, view, "Engine dry — glide her in", "#ff5d5d", 150);
  }
  if (plane.message && time < plane.messageUntil) {
    banner(ctx, view, plane.message, "#f3e5c3", 196);
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(14,18,30,0.62)";
  ctx.strokeStyle = "rgba(255,209,102,0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill(); ctx.stroke();
}

function drawTopBar(ctx, view, state) {
  const { plane, mission } = state;
  panel(ctx, 18, 16, 430, 86);
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 21px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("EMBERWING COURIER", 36, 46);
  ctx.fillStyle = "#f3e5c3";
  ctx.font = "16px Georgia, serif";
  const obj = currentObjective(mission);
  const target = objectiveTarget(mission, state.rings, state.dropZones);
  const progress = obj?.kind === "rings"
    ? `${mission.ringsDone}/${obj.count ?? 8}`
    : obj?.kind === "drops"
      ? `${mission.dropsDone}/${obj.count ?? 3}` : "";
  ctx.fillText(obj ? `${obj.label} ${progress}` : "Sortie complete", 36, 72);
  ctx.fillStyle = "#bfe6f2";
  ctx.font = "italic 15px Georgia, serif";
  ctx.fillText(target ? `Next: ${target.name}` : "", 36, 94);

  // The three numbers a pilot lives by, large on the right.
  panel(ctx, view.w - 448, 16, 430, 86);
  const cells = [
    ["ALTITUDE", `${Math.max(0, Math.round(plane.y * 3.28))} ft`],
    ["SPEED", `${Math.round(plane.speed * 1.94)} kt`],
    ["HEADING", `${String(headingDegrees(plane)).padStart(3, "0")}°`],
  ];
  cells.forEach(([label, value], i) => {
    const x = view.w - 420 + i * 142;
    ctx.fillStyle = "#9fb6c9";
    ctx.font = "bold 13px Georgia, serif";
    ctx.fillText(label, x, 42);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 30px Georgia, serif";
    ctx.fillText(value, x, 78);
  });
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 15px Georgia, serif";
  ctx.textAlign = "right";
  ctx.fillText(`SCORE ${mission.score}`, view.w - 36, 96);
  ctx.textAlign = "left";
}

function drawCompass(ctx, view, plane) {
  const w = 420;
  const x0 = view.cx - w / 2;
  panel(ctx, x0, 16, w, 44);
  const heading = headingDegrees(plane);
  ctx.save();
  ctx.beginPath(); ctx.rect(x0 + 6, 18, w - 12, 40); ctx.clip();
  ctx.textAlign = "center";
  const base = Math.round(heading / 30) * 30;
  for (let mark = base - 90; mark <= base + 90; mark += 30) {
    const shown = ((mark % 360) + 360) % 360;
    const x = view.cx + (mark - heading) * 2.2;
    const label = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" }[shown]
      ?? String(shown / 10);
    ctx.fillStyle = shown % 90 === 0 ? "#ffd166" : "#cfe3ee";
    ctx.font = shown % 90 === 0 ? "bold 19px Georgia, serif" : "14px Georgia, serif";
    ctx.fillText(label, x, 45);
    ctx.fillRect(x - 1, 50, 2, 7);
  }
  ctx.restore();
  ctx.fillStyle = "#ff5d5d";
  ctx.beginPath();
  ctx.moveTo(view.cx - 7, 16); ctx.lineTo(view.cx + 7, 16); ctx.lineTo(view.cx, 27);
  ctx.closePath(); ctx.fill();
}

function drawObjectiveArrow(ctx, view, state) {
  const target = objectiveTarget(state.mission, state.rings, state.dropZones);
  if (!target) return;
  const { plane } = state;
  const bearing = Math.atan2(target.x - plane.x, target.z - plane.z);
  const relative = wrapAngle(bearing - plane.heading);
  const distance = Math.hypot(target.x - plane.x, target.z - plane.z);
  const x = view.cx + Math.sin(relative) * 300;
  const y = 118 + Math.abs(Math.sin(relative)) * 26;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(relative);
  ctx.fillStyle = "#ffb703";
  ctx.shadowColor = "rgba(255,183,3,0.8)";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(0, -17); ctx.lineTo(11, 10); ctx.lineTo(0, 3); ctx.lineTo(-11, 10);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 15px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(`${(distance / 1000).toFixed(1)} km`, x, y + 34);
  ctx.textAlign = "left";
}

function drawBars(ctx, view, plane) {
  panel(ctx, 18, view.h - 128, 252, 104);
  bar(ctx, 36, view.h - 102, 216, plane.throttle, "#ffb703", "THROTTLE");
  bar(ctx, 36, view.h - 70, 216, plane.fuel / 100,
    plane.fuel < 18 ? "#ff5d5d" : "#3ddc84", `FUEL ${Math.round(plane.fuel)}%`);
  bar(ctx, 36, view.h - 38, 216, plane.hull / 100,
    plane.hull < 45 ? "#ff5d5d" : "#7fc4d8", `AIRFRAME ${Math.round(plane.hull)}%`);
  if (plane.crates > 0) {
    ctx.fillStyle = "#f3e5c3";
    ctx.font = "bold 15px Georgia, serif";
    ctx.fillText(`Crates aboard: ${plane.crates}  (Space to drop)`, 36, view.h - 140);
  }
  // Vertical speed, right side, as a rising or sinking ribbon.
  panel(ctx, view.w - 150, view.h - 128, 132, 104);
  ctx.fillStyle = "#9fb6c9";
  ctx.font = "bold 12px Georgia, serif";
  ctx.fillText("CLIMB", view.w - 132, view.h - 102);
  ctx.fillStyle = plane.verticalSpeed >= 0 ? "#3ddc84" : "#ffb703";
  ctx.font = "bold 25px Georgia, serif";
  const fpm = Math.round(plane.verticalSpeed * 197);
  ctx.fillText(`${fpm >= 0 ? "+" : ""}${fpm}`, view.w - 132, view.h - 70);
  ctx.fillStyle = "#cfe3ee";
  ctx.font = "13px Georgia, serif";
  ctx.fillText("ft / min", view.w - 132, view.h - 48);
}

function bar(ctx, x, y, w, frac, colour, label) {
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath(); ctx.roundRect(x, y - 13, w, 15, 7); ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y - 13, Math.max(8, w * Math.max(0, Math.min(1, frac))), 15, 7);
  ctx.fill();
  ctx.fillStyle = "#f3e5c3";
  ctx.font = "bold 12px Georgia, serif";
  ctx.fillText(label, x + 8, y - 1);
}

function banner(ctx, view, text, colour, y) {
  ctx.save();
  ctx.font = "bold 24px Georgia, serif";
  const w = ctx.measureText(text).width + 44;
  panel(ctx, view.cx - w / 2, y - 30, w, 44);
  ctx.fillStyle = colour;
  ctx.textAlign = "center";
  ctx.fillText(text, view.cx, y);
  ctx.restore();
}

export function drawMenu(ctx, view, sorties, chosen, time) {
  ctx.save();
  ctx.fillStyle = "rgba(10,14,26,0.42)";
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 74px Georgia, serif";
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 18;
  ctx.fillText("EMBERWING COURIER", view.cx, 138);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#f3e5c3";
  ctx.font = "italic 23px Georgia, serif";
  ctx.fillText("One mailplane, one river valley, three sorties against the light.", view.cx, 176);

  sorties.forEach((sortie, i) => {
    const x = view.cx - 510 + i * 348;
    const y = 226;
    const selected = i === chosen;
    ctx.fillStyle = selected ? "rgba(255,183,3,0.92)" : "rgba(14,18,30,0.78)";
    ctx.strokeStyle = selected ? "#fff3c4" : "rgba(255,209,102,0.6)";
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.beginPath(); ctx.roundRect(x, y, 324, 196, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = selected ? "#2b1d10" : "#ffd166";
    ctx.font = "bold 24px Georgia, serif";
    ctx.fillText(sortie.title, x + 162, y + 44);
    ctx.fillStyle = selected ? "#43301c" : "#e9e2cf";
    ctx.font = "17px Georgia, serif";
    wrapText(ctx, sortie.brief, x + 162, y + 82, 282, 23);
    ctx.font = "bold 16px Georgia, serif";
    ctx.fillText(`Press ${i + 1}`, x + 162, y + 172);
  });

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px Georgia, serif";
  const pulse = 0.72 + Math.sin(time / 380) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.fillText("Click or press Enter to take off", view.cx, 486);
  ctx.globalAlpha = 1;
  ctx.font = "18px Georgia, serif";
  ctx.fillStyle = "#d9e8f2";
  ctx.fillText("Mouse steers · W/S pitch · A/D bank · Shift/Ctrl or wheel throttle · Space drops a crate · C camera · P pause", view.cx, 528);
  ctx.fillText("Thread rings clean, drop low and slow, mind the fuel — and bring her home to the strip.", view.cx, 558);
  ctx.restore();
}

export function drawEndCard(ctx, view, state) {
  const { mission, plane } = state;
  ctx.save();
  ctx.fillStyle = "rgba(10,14,26,0.5)";
  ctx.fillRect(0, 0, view.w, view.h);
  panel(ctx, view.cx - 330, 168, 660, 360);
  ctx.textAlign = "center";
  ctx.fillStyle = plane.crashed ? "#ff5d5d" : "#ffd166";
  ctx.font = "bold 46px Georgia, serif";
  ctx.fillText(plane.crashed ? "DOWN IN THE VALLEY" : "SORTIE COMPLETE", view.cx, 238);
  ctx.fillStyle = "#f3e5c3";
  ctx.font = "20px Georgia, serif";
  wrapText(ctx, mission.verdict || plane.message, view.cx, 284, 560, 28);
  ctx.font = "bold 34px Georgia, serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(`Score ${mission.score}`, view.cx, 392);
  ctx.font = "17px Georgia, serif";
  ctx.fillStyle = "#cfe3ee";
  mission.log.slice(-4).forEach((line, i) => {
    ctx.fillText(line, view.cx, 428 + i * 24);
  });
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 20px Georgia, serif";
  ctx.fillText("Press R to fly again · 1/2/3 for another sortie", view.cx, 512);
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, cy);
}
