// VOIDSTORM bootstrap: fixed-timestep loop, screen-state transitions, tiny
// WebAudio synth (no audio files, no network). In ?shot= mode it poses one frame
// for the screenshot and signals window.__shotReady.
import { VIEW_W, VIEW_H } from './config.js';
import { createWorld, startGame, update } from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { poseShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const world = createWorld(shot ? seed : (Date.now() % 2147483647));
const input = createInput(canvas);

// ---- tiny synth ----
let audio = null;
let muted = false;
function ensureAudio() {
  if (audio) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    audio = new AC();
  } catch {
    audio = null;
  }
}
function tone(freq, dur, type, vol, slideTo) {
  if (!audio || muted) return;
  try {
    const t0 = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.1, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    // audio is garnish; never break the game
  }
}
function noiseBurst(dur, vol) {
  if (!audio || muted) return;
  try {
    const t0 = audio.currentTime;
    const len = Math.floor(audio.sampleRate * dur);
    const buf = audio.createBuffer(1, len, audio.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = audio.createBufferSource();
    const gain = audio.createGain();
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.buffer = buf;
    src.connect(gain);
    gain.connect(audio.destination);
    src.start(t0);
  } catch {
    // ignore
  }
}
function playSfx(name) {
  if (!audio || muted) return;
  if (name === 'shoot') tone(880, 0.06, 'square', 0.05, 220);
  else if (name === 'eshoot') tone(220, 0.09, 'sawtooth', 0.05, 160);
  else if (name === 'boom') noiseBurst(0.25, 0.22);
  else if (name === 'hit') {
    noiseBurst(0.4, 0.3);
    tone(140, 0.35, 'sawtooth', 0.12, 40);
  } else if (name === 'power') {
    tone(523, 0.09, 'square', 0.08);
    setTimeout(() => tone(659, 0.09, 'square', 0.08), 70);
    setTimeout(() => tone(784, 0.14, 'square', 0.08), 140);
  } else if (name === 'wave') {
    tone(392, 0.14, 'square', 0.08);
    setTimeout(() => tone(523, 0.2, 'square', 0.08), 130);
  } else if (name === 'clear') {
    tone(523, 0.1, 'square', 0.08);
    setTimeout(() => tone(784, 0.16, 'square', 0.08), 100);
  } else if (name === 'shield') tone(300, 0.2, 'triangle', 0.12, 520);
  else if (name === 'over') {
    tone(392, 0.25, 'sawtooth', 0.1, 380);
    setTimeout(() => tone(311, 0.3, 'sawtooth', 0.1, 290), 220);
    setTimeout(() => tone(233, 0.5, 'sawtooth', 0.1, 110), 460);
  }
}

// ---- screenshot mode ----
if (shot) {
  const hint = document.getElementById('hint');
  if (hint) hint.style.display = 'none';
  poseShot(world, shot);
  render(ctx, world);
  window.__shotReady = true;
  // One more frame after layout settles, then stay put for the capture.
  requestAnimationFrame(() => {
    render(ctx, world);
    window.__shotReady = true;
  });
} else {
  // ---- live game loop ----
  let last = performance.now();
  let acc = 0;
  const DT = 1 / 60;
  let prevMouseDown = false;

  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    acc += elapsed;
    let steps = 0;
    const clicked = input.mouse.down && !prevMouseDown;
    prevMouseDown = input.mouse.down;

    if (input.wasPressed('KeyM')) muted = !muted;

    if (world.mode === 'title') {
      if (input.wasPressed('Enter') || input.wasPressed('Space') || clicked) {
        ensureAudio();
        startGame(world);
      }
    } else if (world.mode === 'playing') {
      if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
        world.mode = 'paused';
      }
    } else if (world.mode === 'paused') {
      if (input.wasPressed('KeyP') || input.wasPressed('Escape') || clicked) {
        world.mode = 'playing';
      }
    } else if (world.mode === 'over') {
      if (input.wasPressed('KeyR') || input.wasPressed('Enter') || clicked) {
        ensureAudio();
        startGame(world);
      }
    }

    if (world.mode === 'playing' || world.mode === 'title' || world.mode === 'over') {
      while (acc >= DT && steps < 5) {
        update(world, input, DT);
        acc -= DT;
        steps += 1;
      }
      if (steps === 5) acc = 0;
    } else {
      acc = 0;
    }

    while (world.sfx.length > 0) playSfx(world.sfx.shift());
    input.endFrame();
    render(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
