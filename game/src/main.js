// SLIPSTREAM GP — boot and main loop. Owns the canvas, the clock and the
// wiring between input, sound and world; every rule lives in world.js and
// every drawing helper in the module it belongs to.

import { FIELD } from './config.js';
import { makeRandom } from './random.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { World, SCREEN_TITLE, SCREEN_FINISH } from './world.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '1', 10);

// Live play is seeded from the clock; a staged shot is seeded from its URL
// so the frame is reproducible.
const rng = makeRandom(shotName ? (seedParam >>> 0) || 1 : (Date.now() % 2147483646) + 1);
const sound = new SoundBank();
const world = new World(rng, sound);

// Exposed for local playtesting only: drive the race from a script and
// read its state back. The game never reads this itself.
window.__slipstream = { world, sound };

/** Keep the canvas as large as the window allows at the field's aspect. */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  const cssW = Math.floor(FIELD.width * scale);
  const cssH = Math.floor(FIELD.height * scale);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  canvas.width = Math.floor(FIELD.width * dpr);
  canvas.height = Math.floor(FIELD.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function toField(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * FIELD.width,
    y: ((clientY - rect.top) / rect.height) * FIELD.height,
  };
}

const input = new Input(canvas, toField);
input.onStart = () => {
  sound.unlock();
  if (world.screen === SCREEN_TITLE || world.screen === SCREEN_FINISH) world.startGame();
};
input.onBoost = () => {
  sound.unlock();
  world.tryBoost();
};
input.onRestart = () => {
  sound.unlock();
  if (world.screen !== SCREEN_TITLE) world.startGame();
};
input.onPause = () => {
  if (world.screen === 'race') world.paused = !world.paused;
};
input.onMute = () => {
  sound.unlock();
  world.muted = sound.toggleMute();
};

function render() {
  world.draw(ctx);
}

let announcedScreen = '';
function announce() {
  if (world.screen === announcedScreen) return;
  announcedScreen = world.screen;
  status.textContent = world.screen === SCREEN_TITLE
    ? 'Slipstream GP. Press Enter to race.'
    : world.screen === SCREEN_FINISH
      ? `Race over. Final score ${world.score}, best lap ${world.bestLap ? world.bestLap.toFixed(1) : 'none'}.`
      : `Lap ${world.lap} of ${world.totalLaps}. Score ${world.score}. Hull ${world.player.hull}.`;
}

if (shotName) {
  // Staged scene: build it once, then hold the frame for the screenshot.
  stageShot(shotName, world);
  const hold = () => {
    render();
    requestAnimationFrame(hold);
  };
  requestAnimationFrame(hold);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    world.update(dt, input);
    render();
    announce();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
