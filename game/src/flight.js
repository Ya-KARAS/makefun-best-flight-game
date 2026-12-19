// Flight model: throttle, bank and pitch trade against speed, fuel and
// the ground. Forgiving at cruise, honest at the stall and on landing.
import { RUNWAY, groundHeightAt } from "./world.js";

export function makePlane(sortie) {
  return {
    x: 0, y: 26, z: -1500,
    heading: 0, pitch: 0.04, bank: 0,
    speed: 52, throttle: 0.72,
    fuel: sortie.fuel, hull: 100, crates: sortie.crates,
    airborne: true, landed: false, crashed: false,
    stall: 0, verticalSpeed: 0, propAngle: 0,
    message: "", messageUntil: 0,
  };
}

export function stepFlight(plane, input, dt, now) {
  if (plane.crashed || plane.landed) return;
  const authority = Math.min(1, plane.speed / 42);

  // Controls answer at every speed, but mush near the stall.
  const targetBank = input.bank * 0.95;
  plane.bank += (targetBank - plane.bank) * Math.min(1, dt * 3.2);
  const targetPitch = input.pitch * 0.42;
  plane.pitch += (targetPitch - plane.pitch) * Math.min(1, dt * 2.4);
  plane.throttle = clamp(plane.throttle + input.throttle * dt * 0.55, 0, 1);
  if (plane.fuel <= 0) plane.throttle = 0;

  // Energy: throttle adds, climbing and hard bank bleed, drag squares.
  const thrust = plane.throttle * 26;
  const climbCost = Math.sin(plane.pitch) * 30;
  const bankCost = Math.abs(plane.bank) * 3.2;
  const drag = 0.0038 * plane.speed * plane.speed * 0.28;
  plane.speed += (thrust - climbCost - bankCost - drag) * dt;
  plane.speed = clamp(plane.speed, 0, 118);

  plane.stall = plane.speed < 34 && plane.pitch > 0.08 ? 1 : Math.max(0, plane.stall - dt * 2);
  const lift = authority * (plane.stall ? 0.35 : 1);
  plane.verticalSpeed = Math.sin(plane.pitch) * plane.speed * lift
    - (plane.speed < 30 ? (30 - plane.speed) * 0.55 : 0)
    - (plane.throttle === 0 ? 2.2 : 0);

  // Coordinated turn: bank is what turns the aeroplane.
  plane.heading += Math.tan(plane.bank) * (plane.speed / 260) * dt * 2.1;
  plane.x += Math.sin(plane.heading) * plane.speed * dt;
  plane.z += Math.cos(plane.heading) * plane.speed * dt;
  plane.y += plane.verticalSpeed * dt;
  plane.propAngle += dt * (6 + plane.throttle * 46);
  plane.fuel = Math.max(0, plane.fuel - dt * (0.22 + plane.throttle * plane.throttle * 1.15));

  const ground = groundHeightAt(plane.x, plane.z);
  if (plane.y <= ground + 2) touchDown(plane, ground, now);
  if (plane.y > 1150) { plane.y = 1150; plane.pitch = Math.min(plane.pitch, 0); }
  plane.x = clamp(plane.x, -5200, 5200);
  plane.z = clamp(plane.z, -2600, 10800);
}

function touchDown(plane, ground, now) {
  const onStrip = Math.abs(plane.x - RUNWAY.x) < RUNWAY.width
    && Math.abs(plane.z - RUNWAY.z) < RUNWAY.length / 2 + 60;
  const aligned = Math.abs(wrapAngle(plane.heading)) < 0.22
    || Math.abs(Math.abs(wrapAngle(plane.heading)) - Math.PI) < 0.22;
  const gentle = plane.verticalSpeed > -6.5 && Math.abs(plane.bank) < 0.28;
  plane.y = ground + 2;
  if (onStrip && aligned && gentle && plane.speed < 72) {
    plane.landed = true;
    plane.message = plane.speed > 58 ? "Firm arrival — but home." : "Greased it. The strip crew cheers.";
  } else if (gentle && plane.speed < 46 && ground < 30) {
    plane.hull -= 34;
    plane.landed = true;
    plane.message = "Forced landing in a field. The parcels survived; the paint did not.";
  } else {
    plane.crashed = true;
    plane.hull = Math.max(0, plane.hull - 100);
    plane.message = onStrip && !aligned
      ? "Sideways on the strip is still a crash."
      : "The valley wins this one. Press R to fly again.";
  }
  plane.messageUntil = now + 9000;
}

export function dropCrate(plane) {
  if (plane.crates <= 0 || plane.y < 30) return null;
  plane.crates -= 1;
  return {
    x: plane.x, y: plane.y - 4, z: plane.z,
    vx: Math.sin(plane.heading) * plane.speed * 0.92,
    vz: Math.cos(plane.heading) * plane.speed * 0.92,
    vy: plane.verticalSpeed * 0.6,
    landed: false, chute: 0,
  };
}

export function stepCrate(crate, dt) {
  if (crate.landed) return;
  crate.chute = Math.min(1, crate.chute + dt * 1.4);
  const drag = 1 - crate.chute * 0.55;
  crate.vx *= Math.pow(drag, dt * 2);
  crate.vz *= Math.pow(drag, dt * 2);
  crate.vy = Math.max(crate.vy - 16 * dt, -7 - (1 - crate.chute) * 22);
  crate.x += crate.vx * dt;
  crate.y += crate.vy * dt;
  crate.z += crate.vz * dt;
  if (crate.y <= groundHeightAt(crate.x, crate.z) + 1) {
    crate.y = groundHeightAt(crate.x, crate.z) + 1;
    crate.landed = true;
  }
}

export function ringCrossing(plane, prev, ring) {
  // Rings face the course direction; a pass is crossing their plane
  // within the hoop, judged against the previous position.
  const before = (prev.z - ring.z) * Math.cos(prev.heading)
    + (prev.x - ring.x) * Math.sin(prev.heading);
  const after = (plane.z - ring.z) * Math.cos(plane.heading)
    + (plane.x - ring.x) * Math.sin(plane.heading);
  if (before === 0 || Math.sign(before) === Math.sign(after)) return null;
  const lateral = Math.hypot(plane.x - ring.x, plane.y - ring.y);
  if (lateral > ring.r) return "miss";
  return lateral < ring.r * 0.45 ? "clean" : "edge";
}

export function headingDegrees(plane) {
  const deg = Math.round(((plane.heading * 180) / Math.PI) % 360);
  return (deg + 360) % 360;
}

export function wrapAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
