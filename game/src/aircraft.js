// The Emberwing herself: a cream-and-ember mailplane drawn from behind
// and above, banking with the pilot, prop blurred, nav lights lit. The
// cockpit view swaps her for the panel, gauges glowing amber and teal.
import { headingDegrees } from "./flight.js";

export function drawAircraft(ctx, view, plane, time) {
  const cx = view.cx;
  const cy = view.h - 238 + Math.sin(time / 480) * 4 - plane.pitch * 60;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank * 0.82);
  ctx.scale(1.6, 1.14);

  // Soft shadow of the wings on the air below.
  ctx.fillStyle = "rgba(20,30,40,0.16)";
  ctx.beginPath(); ctx.ellipse(0, 66, 150, 17, 0, 0, Math.PI * 2); ctx.fill();

  // Tailplane and fin, ember red with a cream stripe.
  ctx.fillStyle = "#b3402e";
  wing(ctx, -46, 46, 46, 46, 12);
  ctx.beginPath();
  ctx.moveTo(-4, 46); ctx.lineTo(0, 2); ctx.lineTo(13, 14); ctx.lineTo(10, 46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f6e7c8";
  ctx.fillRect(-2, 22, 12, 5);

  // Main wing: long, slightly tapered, ailerons deflect with bank.
  const aileron = plane.bank * 9;
  ctx.fillStyle = "#e8d9b8";
  ctx.beginPath();
  ctx.moveTo(-168, -6 + aileron); ctx.lineTo(-30, -20);
  ctx.lineTo(30, -20); ctx.lineTo(168, -6 - aileron);
  ctx.lineTo(172, 8 - aileron); ctx.lineTo(34, 16);
  ctx.lineTo(-34, 16); ctx.lineTo(-172, 8 + aileron);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#b3402e";
  ctx.fillRect(-172, 2 + aileron, 34, 7);
  ctx.fillRect(138, 2 - aileron, 34, 7);
  ctx.strokeStyle = "rgba(120,90,50,0.45)";
  ctx.lineWidth = 1;
  for (let x = -150; x <= 150; x += 30) {
    ctx.beginPath(); ctx.moveTo(x, -14); ctx.lineTo(x, 12); ctx.stroke();
  }
  // Struts down to the fuselage.
  ctx.strokeStyle = "#7a5a3a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-72, 8); ctx.lineTo(-14, 34);
  ctx.moveTo(72, 8); ctx.lineTo(14, 34);
  ctx.stroke();

  // Fuselage, cream with an ember cheatline and the mail satchel hatch.
  const body = ctx.createLinearGradient(-26, 0, 26, 0);
  body.addColorStop(0, "#c9b184");
  body.addColorStop(0.5, "#f8eed2");
  body.addColorStop(1, "#c9b184");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-17, -58);
  ctx.quadraticCurveTo(-24, 0, -13, 50);
  ctx.quadraticCurveTo(0, 60, 13, 50);
  ctx.quadraticCurveTo(24, 0, 17, -58);
  ctx.quadraticCurveTo(0, -70, -17, -58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#b3402e";
  ctx.fillRect(-18, -34, 36, 7);
  ctx.strokeStyle = "rgba(110,80,45,0.6)";
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-10, 18, 20, 17);
  ctx.fillStyle = "#7a5a3a";
  ctx.font = "bold 8px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("MAIL", 0, 30);

  // Canopy glass with the pilot's silhouette inside.
  const glass = ctx.createLinearGradient(0, -46, 0, -6);
  glass.addColorStop(0, "#bfe6f2");
  glass.addColorStop(1, "#4d7d99");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(0, -26, 14, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(40,34,40,0.85)";
  ctx.beginPath(); ctx.arc(0, -30, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-7, -24, 14, 12);
  ctx.fillStyle = "#8a4b2e";
  ctx.fillRect(-8, -37, 16, 4);
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(-4, -32, 8, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();

  // Engine cowling, exhausts and the blurred propeller disc.
  ctx.fillStyle = "#8c3a2b";
  ctx.beginPath(); ctx.ellipse(0, -60, 16, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(240,240,235,0.20)";
  ctx.beginPath(); ctx.ellipse(0, -66, 52, 9, 0, 0, Math.PI * 2); ctx.fill();
  const blade = Math.sin(plane.propAngle);
  ctx.strokeStyle = "rgba(60,45,35,0.75)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-52 * blade, -66 - 6 * Math.cos(plane.propAngle));
  ctx.lineTo(52 * blade, -66 + 6 * Math.cos(plane.propAngle));
  ctx.stroke();
  ctx.fillStyle = "#3a3230";
  ctx.beginPath(); ctx.arc(0, -66, 5, 0, Math.PI * 2); ctx.fill();

  // Fixed gear with spats, and lit navigation lights.
  ctx.strokeStyle = "#5a4632";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-12, 26); ctx.lineTo(-30, 56);
  ctx.moveTo(12, 26); ctx.lineTo(30, 56);
  ctx.stroke();
  ctx.fillStyle = "#b3402e";
  ctx.beginPath(); ctx.ellipse(-32, 58, 7, 11, 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(32, 58, 7, 11, -0.25, 0, Math.PI * 2); ctx.fill();
  const blink = Math.sin(time / 300) > 0.55;
  glowDot(ctx, -170, 4 + aileron, "#ff4d4d", blink ? 7 : 4);
  glowDot(ctx, 170, 4 - aileron, "#3ddc84", blink ? 7 : 4);
  glowDot(ctx, 0, 54, "#ffffff", blink ? 6 : 3);
  ctx.restore();
}

function wing(ctx, x0, y0, x1, y1, chord) {
  ctx.beginPath();
  ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
  ctx.lineTo(x1 - 8, y1 + chord); ctx.lineTo(x0 + 8, y0 + chord);
  ctx.closePath(); ctx.fill();
}

function glowDot(ctx, x, y, colour, r) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
  g.addColorStop(0, colour);
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, Math.PI * 2); ctx.fill();
}

export function drawCockpit(ctx, view, plane) {
  const top = view.h - 222;
  ctx.save();
  // Coaming and panel, dark leather with brass screws.
  ctx.fillStyle = "#241d20";
  ctx.beginPath();
  ctx.moveTo(0, view.h);
  ctx.lineTo(0, top + 52);
  ctx.quadraticCurveTo(view.cx, top - 34, view.w, top + 52);
  ctx.lineTo(view.w, view.h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#33272b";
  ctx.fillRect(120, top + 34, view.w - 240, 150);
  ctx.strokeStyle = "#8a6a3f";
  ctx.lineWidth = 2;
  ctx.strokeRect(120, top + 34, view.w - 240, 150);
  for (const [x, y] of [[132, top + 46], [view.w - 132, top + 46], [132, top + 172], [view.w - 132, top + 172]]) {
    ctx.fillStyle = "#c9a45c";
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Windscreen posts.
  ctx.strokeStyle = "#241d20";
  ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(96, view.h); ctx.lineTo(196, top - 190);
  ctx.moveTo(view.w - 96, view.h); ctx.lineTo(view.w - 196, top - 190);
  ctx.stroke();

  const cy = top + 108;
  gauge(ctx, 300, cy, 56, plane.speed / 120, "SPEED", `${Math.round(plane.speed * 1.94)} kt`);
  gauge(ctx, 452, cy, 56, (plane.y % 300) / 300, "ALTITUDE", `${Math.round(plane.y * 3.28)} ft`);
  attitude(ctx, view.cx, cy, 62, plane);
  gauge(ctx, view.w - 452, cy, 56, headingDegrees(plane) / 360, "HEADING", `${String(headingDegrees(plane)).padStart(3, "0")}°`);
  gauge(ctx, view.w - 300, cy, 56, plane.fuel / 100, "FUEL", `${Math.round(plane.fuel)}%`);
  // Throttle quadrant with a wooden knob.
  ctx.fillStyle = "#191214";
  ctx.fillRect(view.cx - 128, cy + 44, 256, 14);
  ctx.fillStyle = "#ffb703";
  ctx.fillRect(view.cx - 128, cy + 44, 256 * plane.throttle, 14);
  ctx.fillStyle = "#8a4b2e";
  ctx.beginPath();
  ctx.arc(view.cx - 128 + 256 * plane.throttle, cy + 51, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f3e5c3";
  ctx.font = "bold 13px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("THROTTLE", view.cx, cy + 82);
  // Stall lamp.
  if (plane.stall > 0) {
    ctx.fillStyle = "#ff4d4d";
    ctx.beginPath(); ctx.arc(view.cx + 96, cy - 52, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 11px Georgia, serif";
    ctx.fillText("STALL", view.cx + 96, cy - 48);
  }
  ctx.restore();
}

function gauge(ctx, x, y, r, frac, label, value) {
  ctx.save();
  ctx.fillStyle = "#14181f";
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#c9a45c";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,214,150,0.85)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
    ctx.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3));
    ctx.stroke();
  }
  const needle = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = "#ffb703";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(needle) * (r - 13), y + Math.sin(needle) * (r - 13));
  ctx.stroke();
  ctx.fillStyle = "#f3e5c3";
  ctx.font = "bold 12px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(label, x, y + r * 0.52);
  ctx.font = "bold 15px Georgia, serif";
  ctx.fillText(value, x, y + r * 0.78);
  ctx.restore();
}

function attitude(ctx, x, y, r, plane) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(-plane.bank);
  ctx.translate(0, plane.pitch * 90);
  ctx.fillStyle = "#6fa8c9";
  ctx.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 1.6);
  ctx.fillStyle = "#8a6a45";
  ctx.fillRect(-r * 1.6, 0, r * 3.2, r * 1.6);
  ctx.fillStyle = "#fff";
  ctx.fillRect(-r * 1.6, -1.5, r * 3.2, 3);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = "#c9a45c";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#ffb703";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 34, y); ctx.lineTo(x - 10, y); ctx.lineTo(x, y + 8);
  ctx.lineTo(x + 10, y); ctx.lineTo(x + 34, y);
  ctx.stroke();
  ctx.restore();
}
