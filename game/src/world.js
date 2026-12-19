// The valley of Emberwing Courier: one river, two villages, a lighthouse,
// pine ridges and the courier strip. Everything is placed by a seeded
// generator so every pilot flies the same recognisable country.

export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export const RUNWAY = { x: 0, z: 0, length: 980, width: 46, heading: 0 };

export const RINGS = [
  { x: 0, y: 150, z: 1500, r: 42, name: "First Light Ring" },
  { x: -650, y: 210, z: 2900, r: 40, name: "Pine Shoulder Ring" },
  { x: -1500, y: 170, z: 4300, r: 40, name: "River Bend Ring" },
  { x: -900, y: 300, z: 5900, r: 38, name: "Cloud Shelf Ring" },
  { x: 500, y: 260, z: 7200, r: 38, name: "Lighthouse Ring" },
  { x: 1600, y: 190, z: 5600, r: 40, name: "Orchard Ring" },
  { x: 1500, y: 150, z: 3800, r: 42, name: "Millpond Ring" },
  { x: 700, y: 130, z: 2100, r: 44, name: "Homecoming Ring" },
];

export const DROP_ZONES = [
  { x: -1380, z: 4520, r: 130, name: "Ferry Village green" },
  { x: 1620, z: 5480, r: 130, name: "Orchard farmyard" },
  { x: 540, z: 7380, r: 120, name: "Lighthouse keeper's yard" },
];

function scatter(rand, count, make) {
  const out = [];
  for (let i = 0; i < count; i++) out.push(make(i));
  return out;
}

export function buildValley() {
  const rand = seededRandom(20261219);
  const trees = scatter(rand, 420, () => {
    const side = rand() < 0.5 ? -1 : 1;
    return {
      x: side * (260 + rand() * 3200),
      z: -1400 + rand() * 9800,
      h: 16 + rand() * 22,
      tone: rand(),
    };
  });
  const houses = [];
  const villages = [
    { x: -1380, z: 4520, n: 26 },
    { x: 1620, z: 5480, n: 20 },
    { x: -420, z: 1250, n: 14 },
    { x: 980, z: 3100, n: 16 },
  ];
  for (const v of villages) {
    for (let i = 0; i < v.n; i++) {
      houses.push({
        x: v.x + (rand() - 0.5) * 560,
        z: v.z + (rand() - 0.5) * 560,
        w: 22 + rand() * 26,
        h: 12 + rand() * 16,
        roof: rand(),
        lit: rand() < 0.55,
      });
    }
  }
  const turbines = scatter(rand, 7, (i) => ({
    x: -2400 + i * 720 + rand() * 200,
    z: 6400 + rand() * 900,
    h: 120,
    phase: rand() * Math.PI * 2,
  }));
  const clouds = scatter(rand, 46, () => ({
    x: (rand() - 0.5) * 9000,
    y: 420 + rand() * 380,
    z: -1000 + rand() * 10000,
    w: 260 + rand() * 520,
    tone: rand(),
  }));
  const birds = scatter(rand, 18, () => ({
    x: (rand() - 0.5) * 3600,
    y: 180 + rand() * 160,
    z: 800 + rand() * 5200,
    phase: rand() * Math.PI * 2,
  }));
  return { trees, houses, turbines, clouds, birds };
}

// The river S-curves down the valley floor; x as a function of z.
export function riverX(z) {
  return -1150 + Math.sin(z / 1500) * 520 + Math.sin(z / 430) * 90;
}

export function groundHeightAt(x, z) {
  const ridge = Math.max(0, Math.abs(x) - 2600) * 0.16;
  const north = Math.max(0, z - 8200) * 0.1;
  return Math.min(320, ridge + north);
}

// Project a world point into chase-camera space. Returns null behind us.
export function project(plane, x, y, z, view) {
  const dx = x - plane.x;
  const dz = z - plane.z;
  const sin = Math.sin(plane.heading);
  const cos = Math.cos(plane.heading);
  const forward = dx * sin + dz * cos;
  const right = dx * cos - dz * sin;
  if (forward < 8) return null;
  const scale = view.focal / forward;
  return {
    x: view.cx + right * scale,
    y: view.horizon + (plane.y - y) * scale + plane.pitch * view.focal * 0.55,
    scale,
    forward,
    right,
  };
}

export const PALETTES = {
  dawn: {
    skyTop: "#2e4a7a", skyMid: "#7fa8c9", skyLow: "#f6c177",
    sun: "#fff3c4", sunGlow: "rgba(255,190,90,0.55)",
    farRidge: "#5b7396", nearRidge: "#3d5a4c",
    fieldA: "#7fae56", fieldB: "#a9bd62", fieldC: "#d9b96a",
    river: "#7fc4d8", cloud: "rgba(255,244,224,0.92)",
  },
  noon: {
    skyTop: "#2f6fb4", skyMid: "#79b6dd", skyLow: "#dff2f2",
    sun: "#ffffff", sunGlow: "rgba(255,255,210,0.5)",
    farRidge: "#6d8fb0", nearRidge: "#47755a",
    fieldA: "#6da84e", fieldB: "#9cbc58", fieldC: "#cfb45e",
    river: "#5fb2cf", cloud: "rgba(255,255,255,0.95)",
  },
  dusk: {
    skyTop: "#2b2a55", skyMid: "#8a5a7d", skyLow: "#f08a4b",
    sun: "#ffd9a0", sunGlow: "rgba(255,130,60,0.6)",
    farRidge: "#4c4468", nearRidge: "#2f4038",
    fieldA: "#5d8a4c", fieldB: "#7d9a52", fieldC: "#b28c4e",
    river: "#8a7fae", cloud: "rgba(255,214,190,0.9)",
  },
};
