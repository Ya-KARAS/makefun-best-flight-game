// Three sorties, three different kinds of flying. Each is a chain of
// objectives the pilot can read at a glance from the HUD banner.

export const SORTIES = [
  {
    id: "dawn-rings",
    title: "Sortie 1 · Dawn Rings",
    brief: "Thread all eight sky rings, then land back on the courier strip.",
    palette: "dawn",
    fuel: 100,
    crates: 0,
    objectives: [
      { kind: "rings", label: "Thread the sky rings" },
      { kind: "land", label: "Land on the courier strip" },
    ],
  },
  {
    id: "parcel-run",
    title: "Sortie 2 · Parcel Run",
    brief: "Drop a crate on each marked green. Low and slow drops land true; fast drops drift.",
    palette: "noon",
    fuel: 100,
    crates: 5,
    objectives: [
      { kind: "drops", label: "Deliver the parcels" },
      { kind: "land", label: "Land on the courier strip" },
    ],
  },
  {
    id: "dusk-mail",
    title: "Sortie 3 · Dusk Mail",
    brief: "Four rings and one parcel against the light, on a short tank. Throttle discipline wins.",
    palette: "dusk",
    fuel: 62,
    crates: 2,
    objectives: [
      { kind: "rings", count: 4, label: "Thread four rings" },
      { kind: "drops", count: 1, label: "Deliver the dusk parcel" },
      { kind: "land", label: "Land before dark" },
    ],
  },
];

export function makeMission(sortie) {
  return {
    sortie,
    step: 0,
    ringsDone: 0,
    dropsDone: 0,
    score: 0,
    finished: false,
    verdict: "",
    log: [],
  };
}

export function currentObjective(mission) {
  return mission.sortie.objectives[mission.step] ?? null;
}

export function objectiveTarget(mission, rings, dropZones) {
  const obj = currentObjective(mission);
  if (!obj) return null;
  if (obj.kind === "rings") {
    const ring = rings[mission.ringsDone];
    return ring ? { x: ring.x, y: ring.y, z: ring.z, name: ring.name } : null;
  }
  if (obj.kind === "drops") {
    const zone = dropZones[mission.dropsDone];
    return zone ? { x: zone.x, y: 0, z: zone.z, name: zone.name } : null;
  }
  return { x: 0, y: 0, z: 0, name: "Courier strip" };
}

export function noteRing(mission, ring, clean) {
  mission.ringsDone += 1;
  const points = clean ? 250 : 150;
  mission.score += points;
  mission.log.push(`${ring.name} +${points}`);
  return advanceIfDone(mission);
}

export function noteDrop(mission, zone, accuracy) {
  mission.dropsDone += 1;
  const points = Math.round(300 * accuracy);
  mission.score += points;
  mission.log.push(`${zone.name} +${points}`);
  return advanceIfDone(mission);
}

function advanceIfDone(mission) {
  const obj = currentObjective(mission);
  if (!obj) return false;
  const need = obj.count ?? (obj.kind === "rings" ? 8 : obj.kind === "drops" ? 3 : 1);
  const have = obj.kind === "rings" ? mission.ringsDone
    : obj.kind === "drops" ? mission.dropsDone : 0;
  if (obj.kind !== "land" && have >= need) {
    mission.step += 1;
    return true;
  }
  return false;
}

export function finishMission(mission, plane, seconds) {
  mission.finished = true;
  const fuelBonus = Math.round(plane.fuel * 4);
  const hullBonus = Math.round(plane.hull * 3);
  const timeBonus = Math.max(0, 600 - Math.round(seconds));
  mission.score += fuelBonus + hullBonus + timeBonus;
  mission.verdict =
    `Delivered. Fuel bonus ${fuelBonus}, airframe bonus ${hullBonus}, time bonus ${timeBonus}.`;
  return mission.score;
}
