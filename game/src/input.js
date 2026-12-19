// Keyboard and mouse, merged into one gentle control demand. The mouse
// points where the nose should go; keys trim bank, pitch and throttle.
import { clamp } from "./flight.js";

export function makeInput(canvas, hooks) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, active: false };
  const demand = { bank: 0, pitch: 0, throttle: 0 };

  addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    keys.add(key);
    if (key === " ") { hooks.onDrop(); event.preventDefault(); }
    if (key === "c") hooks.onCamera();
    if (key === "p") hooks.onPause();
    if (key === "r") hooks.onRestart();
    if (key === "enter") hooks.onConfirm();
    if (["1", "2", "3"].includes(key)) hooks.onSortie(Number(key) - 1);
    if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
      event.preventDefault();
    }
  });
  addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));

  canvas.addEventListener("mousemove", (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    mouse.active = true;
  });
  canvas.addEventListener("mousedown", () => hooks.onConfirm());
  canvas.addEventListener("wheel", (event) => {
    demand.throttleWheel = clamp((demand.throttleWheel ?? 0) - Math.sign(event.deltaY) * 0.08, -1, 1);
    event.preventDefault();
  }, { passive: false });

  function read() {
    let bank = mouse.active ? mouse.x * 1.15 : 0;
    let pitch = mouse.active ? -mouse.y * 0.9 : 0;
    if (keys.has("a") || keys.has("arrowleft")) bank -= 0.9;
    if (keys.has("d") || keys.has("arrowright")) bank += 0.9;
    if (keys.has("w") || keys.has("arrowup")) pitch += 0.75;
    if (keys.has("s") || keys.has("arrowdown")) pitch -= 0.75;
    let throttle = 0;
    if (keys.has("shift")) throttle += 1;
    if (keys.has("control")) throttle -= 1;
    if (demand.throttleWheel) {
      throttle += demand.throttleWheel * 6;
      demand.throttleWheel *= 0.82;
      if (Math.abs(demand.throttleWheel) < 0.01) demand.throttleWheel = 0;
    }
    demand.bank = clamp(bank, -1, 1);
    demand.pitch = clamp(pitch, -1, 1);
    demand.throttle = clamp(throttle, -1, 1);
    return demand;
  }

  return { read, keys };
}
