// All sound is synthesised in the browser: a puttering engine whose note
// follows the throttle, wind that rises with speed, and small wooden
// chimes for rings and deliveries. No audio files, no network.

export function makeAudio() {
  let ctx = null;
  let engine = null;
  let windGain = null;

  function start() {
    if (ctx) { ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    const osc2 = ctx.createOscillator();
    osc2.type = "square";
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.0;
    osc.connect(filter); osc2.connect(filter);
    filter.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc2.start();
    engine = { osc, osc2, filter, gain };

    const noise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 900;
    windGain = ctx.createGain();
    windGain.gain.value = 0;
    noise.connect(band); band.connect(windGain); windGain.connect(ctx.destination);
    noise.start();
  }

  function update(plane, flying) {
    if (!ctx || !engine) return;
    const t = ctx.currentTime;
    const rpm = flying ? 42 + plane.throttle * 78 + plane.speed * 0.22 : 0;
    engine.osc.frequency.setTargetAtTime(rpm, t, 0.08);
    engine.osc2.frequency.setTargetAtTime(rpm * 2.02, t, 0.08);
    engine.filter.frequency.setTargetAtTime(300 + plane.throttle * 700, t, 0.1);
    engine.gain.gain.setTargetAtTime(flying ? 0.035 + plane.throttle * 0.05 : 0, t, 0.12);
    windGain.gain.setTargetAtTime(flying ? Math.min(0.05, plane.speed / 2400) : 0, t, 0.2);
  }

  function chime(notes) {
    if (!ctx) return;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      const at = ctx.currentTime + i * 0.11;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.12, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.5);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(at); osc.stop(at + 0.55);
    });
  }

  return {
    start,
    update,
    ring: () => chime([880, 1318]),
    drop: () => chime([523, 784, 1046]),
    thud: () => chime([110, 73]),
  };
}
