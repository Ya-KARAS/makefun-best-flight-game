// Emberwing Courier — game loop and state. A dawn mailplane, a river
// valley, sky rings to thread, parcels to drop and a strip to come
// home to. Keyboard and mouse, no network, everything drawn in code.
import { PALETTES, RINGS, DROP_ZONES, buildValley } from "./world.js";
import { SORTIES, makeMission, currentObjective, noteRing, noteDrop, finishMission } from "./missions.js";
import { makePlane, stepFlight, dropCrate, stepCrate, ringCrossing } from "./flight.js";
import { makeInput } from "./input.js";
import { makeAudio } from "./audio.js";
import {
  drawSky, drawGround, drawRunway, drawObjects, drawClouds,
  drawRings, drawDropZones, drawCrates,
} from "./scenery.js";
import { drawAircraft, drawCockpit } from "./aircraft.js";
import { drawHud, drawMenu, drawEndCard } from "./hud.js";

const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
const view = { w: 1280, h: 720, cx: 640, horizon: 318, focal: 760 };
const valley = buildValley();
const audio = makeAudio();

const state = {
  mode: "menu",
  sortieIndex: 0,
  plane: makePlane(SORTIES[0]),
  mission: makeMission(SORTIES[0]),
  rings: RINGS,
  dropZones: DROP_ZONES,
  crates: [],
  camera: "chase",
  startedAt: 0,
  elapsed: 0,
  shot: 0,
};

function reset(sortieIndex, flying) {
  state.sortieIndex = sortieIndex;
  state.plane = makePlane(SORTIES[sortieIndex]);
  state.mission = makeMission(SORTIES[sortieIndex]);
  state.crates = [];
  state.camera = "chase";
  state.elapsed = 0;
  state.mode = flying ? "flying" : "menu";
  state.startedAt = performance.now();
}

const input = makeInput(canvas, {
  onDrop: () => {
    if (state.mode !== "flying") return;
    const crate = dropCrate(state.plane);
    if (crate) {
      state.crates.push(crate);
      say("Crate away — watch the chute drift.");
    } else if (state.plane.crates <= 0) {
      say("No crates aboard.");
    }
  },
  onCamera: () => {
    state.camera = state.camera === "chase" ? "cockpit" : "chase";
    say(state.camera === "cockpit" ? "Cockpit view — gauges lit." : "Chase view.");
  },
  onPause: () => {
    if (state.mode === "flying") state.mode = "paused";
    else if (state.mode === "paused") state.mode = "flying";
  },
  onRestart: () => { audio.start(); reset(state.sortieIndex, true); },
  onConfirm: () => {
    audio.start();
    if (state.mode === "menu") reset(state.sortieIndex, true);
    else if (state.mode === "ended") reset(state.sortieIndex, true);
  },
  onSortie: (index) => {
    audio.start();
    reset(index, state.mode !== "menu");
  },
});

function say(text) {
  state.plane.message = text;
  state.plane.messageUntil = performance.now() + 3600;
}

function update(dt, now) {
  const plane = state.plane;
  const prev = { x: plane.x, y: plane.y, z: plane.z, heading: plane.heading };
  stepFlight(plane, input.read(), dt, now);
  state.elapsed += dt;

  const objective = currentObjective(state.mission);
  if (objective?.kind === "rings") {
    const ring = RINGS[state.mission.ringsDone];
    if (ring) {
      const result = ringCrossing(plane, prev, ring);
      if (result === "clean" || result === "edge") {
        const advanced = noteRing(state.mission, ring, result === "clean");
        audio.ring();
        say(result === "clean"
          ? `${ring.name} — clean through the middle.`
          : `${ring.name} — clipped the hoop, still counts.`);
        if (advanced) say("Rings done. Now bring her home to the strip.");
      } else if (result === "miss") {
        say(`Missed ${ring.name} — circle back and thread it.`);
      }
    }
  }

  for (const crate of state.crates) {
    const wasFlying = !crate.landed;
    stepCrate(crate, dt);
    if (wasFlying && crate.landed) scoreCrate(crate);
  }

  if ((plane.landed || plane.crashed) && state.mode === "flying") {
    state.mode = "ended";
    if (plane.crashed) {
      audio.thud();
      state.mission.verdict = plane.message;
    } else if (currentObjective(state.mission)?.kind === "land") {
      finishMission(state.mission, plane, state.elapsed);
      audio.drop();
    } else {
      state.mission.verdict =
        "Down safely, but the sortie was unfinished. The valley keeps the parcels tonight.";
    }
  }
  audio.update(plane, state.mode === "flying");
}

function scoreCrate(crate) {
  const objective = currentObjective(state.mission);
  if (objective?.kind !== "drops") {
    say("Crate down — no delivery was due there.");
    return;
  }
  const zone = DROP_ZONES[state.mission.dropsDone];
  const distance = Math.hypot(crate.x - zone.x, crate.z - zone.z);
  if (distance <= zone.r) {
    const accuracy = 1 - distance / (zone.r * 1.6);
    noteDrop(state.mission, zone, accuracy);
    audio.drop();
    say(distance < zone.r * 0.35
      ? `Bullseye on ${zone.name}.`
      : `Delivered to ${zone.name}, ${Math.round(distance)} m from the flag.`);
  } else {
    say(`Crate landed ${Math.round(distance)} m from ${zone.name} — low and slow drops truer.`);
  }
}

function render(now) {
  const palette = PALETTES[SORTIES[state.sortieIndex].palette];
  const plane = state.plane;
  view.horizon = 318 + plane.pitch * 130;
  drawSky(ctx, view, palette, plane, now);
  drawClouds(ctx, view, palette, plane, valley);
  drawGround(ctx, view, palette, plane);
  drawRunway(ctx, view, plane, now);
  drawObjects(ctx, view, plane, valley, now);
  const objective = currentObjective(state.mission);
  drawRings(ctx, view, plane, RINGS,
    objective?.kind === "rings" ? state.mission.ringsDone : RINGS.length, now);
  drawDropZones(ctx, view, plane, DROP_ZONES,
    objective?.kind === "drops" ? state.mission.dropsDone : DROP_ZONES.length, now);
  drawCrates(ctx, view, plane, state.crates);
  if (state.camera === "cockpit") drawCockpit(ctx, view, plane);
  else drawAircraft(ctx, view, plane, now);
  if (state.mode === "menu") {
    drawHud(ctx, view, state, now);
    drawMenu(ctx, view, SORTIES, state.sortieIndex, now);
  } else {
    drawHud(ctx, view, state, now);
    if (state.mode === "paused") {
      ctx.fillStyle = "rgba(10,14,26,0.45)";
      ctx.fillRect(0, 0, view.w, view.h);
      ctx.fillStyle = "#f3e5c3";
      ctx.font = "bold 44px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("PAUSED — press P to fly on", view.cx, 360);
      ctx.textAlign = "left";
    }
    if (state.mode === "ended") drawEndCard(ctx, view, state);
  }
}

// Deterministic scenes for the maker's screenshots: the game's own
// renderer, parked at four honest moments of a sortie.
function stageShot(shot) {
  state.shot = shot;
  if (shot === 1) {
    reset(0, true);
    Object.assign(state.plane, {
      x: -175, y: 132, z: -1180, heading: 0.07, pitch: 0.05,
      bank: -0.14, speed: 64, throttle: 0.78, fuel: 96,
    });
    state.mission.score = 0;
  } else if (shot === 2) {
    reset(1, true);
    Object.assign(state.plane, {
      x: -1720, y: 205, z: 3380, heading: 0.34, pitch: -0.04,
      bank: -0.3, speed: 47, throttle: 0.46, fuel: 81, crates: 4,
    });
    state.crates = [{
      x: -1560, y: 128, z: 3920, vx: 8, vz: 20, vy: -7,
      landed: false, chute: 1,
    }];
    state.mission.score = 150;
    say("Crate away over Ferry Village — low and slow drops true.");
  } else if (shot === 3) {
    reset(2, true);
    Object.assign(state.plane, {
      x: 42, y: 74, z: -1620, heading: 0.03, pitch: -0.07,
      bank: 0.08, speed: 49, throttle: 0.34, fuel: 21, crates: 0,
    });
    state.mission.step = 2;
    state.mission.ringsDone = 4;
    state.mission.dropsDone = 1;
    state.mission.score = 1180;
    say("Final approach — strip lights lit, fuel enough and no more.");
  } else if (shot === 4) {
    reset(0, true);
    state.camera = "cockpit";
    Object.assign(state.plane, {
      x: -430, y: 252, z: 2280, heading: -0.24, pitch: 0.03,
      bank: 0.38, speed: 71, throttle: 0.84, fuel: 88,
    });
    state.mission.ringsDone = 1;
    state.mission.score = 250;
  }
  state.plane.messageUntil = performance.now() + 60000;
}

const params = new URLSearchParams(location.search);
const shotParam = Number(params.get("shot") ?? 0);
if (shotParam >= 1 && shotParam <= 4) stageShot(shotParam);
else reset(0, false);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.mode === "flying" && !state.shot) update(dt, now);
  else if (state.shot) {
    state.plane.propAngle += dt * 30;
  }
  render(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
