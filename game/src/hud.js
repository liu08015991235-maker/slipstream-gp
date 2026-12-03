// The heads-up display: score, lap, speed, boost, hull and position.
// It lives in a slim bar across the top of the screen, off the road, so
// the track stays readable. Big numbers, no clutter.

import { FIELD, COLOURS, SCORE, SLIPSTREAM } from './config.js';

function bar(ctx, x, y, w, h, ratio, fill, empty) {
  ctx.fillStyle = empty;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, ratio)), h);
  ctx.strokeStyle = 'rgba(217, 251, 255, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

export function drawHud(ctx, world) {
  const p = world.player;
  // Top bar.
  ctx.fillStyle = 'rgba(3, 6, 14, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, 64);
  ctx.strokeStyle = 'rgba(55, 244, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 64.5);
  ctx.lineTo(FIELD.width, 64.5);
  ctx.stroke();

  ctx.textBaseline = 'alphabetic';
  // Score, top left, with the chain multiplier beside it.
  ctx.fillStyle = COLOURS.text;
  ctx.font = '700 13px monospace, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SCORE', 16, 20);
  ctx.font = '700 26px monospace, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), 16, 48);
  if (world.multiplier > 1) {
    ctx.fillStyle = COLOURS.banner;
    ctx.font = '700 18px monospace, sans-serif';
    ctx.fillText(`x${world.multiplier.toFixed(1)}`, 132, 46);
  }

  // Lap, position and race clock, top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.text;
  ctx.font = '700 13px monospace, sans-serif';
  ctx.fillText('LAP', FIELD.width / 2 - 52, 20);
  ctx.font = '700 26px monospace, sans-serif';
  ctx.fillText(`${world.lap}/${world.totalLaps}`, FIELD.width / 2 - 52, 48);
  ctx.font = '700 13px monospace, sans-serif';
  ctx.fillStyle = COLOURS.dim;
  ctx.fillText('POS', FIELD.width / 2 + 44, 20);
  ctx.fillStyle = COLOURS.text;
  ctx.font = '700 26px monospace, sans-serif';
  ctx.fillText(`${world.position}${ordinal(world.position)}`, FIELD.width / 2 + 44, 48);
  ctx.font = '700 15px monospace, sans-serif';
  ctx.fillStyle = COLOURS.dim;
  ctx.textAlign = 'right';
  ctx.fillText(formatTime(world.raceTime), FIELD.width / 2 + 190, 24);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.dim;
  ctx.font = '700 12px monospace, sans-serif';
  ctx.fillText(world.bestLap ? `BEST ${formatTime(world.bestLap)}` : 'BEST --:--.-', FIELD.width / 2 + 118, 48);

  // Speedometer and boost, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLOURS.text;
  ctx.font = '700 13px monospace, sans-serif';
  ctx.fillText('SPEED', FIELD.width - 16, 20);
  ctx.font = '700 30px monospace, sans-serif';
  ctx.fillStyle = p.boosting > 0 ? COLOURS.boostFlame : COLOURS.text;
  ctx.fillText(`${p.kmh}`, FIELD.width - 64, 50);
  ctx.font = '700 12px monospace, sans-serif';
  ctx.fillStyle = COLOURS.dim;
  ctx.fillText('km/h', FIELD.width - 16, 50);

  // Boost bar under the speed, with a READY flash when it can fire.
  const bx = FIELD.width - 216;
  const ready = p.boost >= SLIPSTREAM.minToBoost && p.boosting <= 0;
  bar(ctx, bx, 54, 200, 8, p.boost / 100, p.boosting > 0 ? COLOURS.boostFlame : '#2ee6ff', 'rgba(255,255,255,0.12)');
  ctx.textAlign = 'left';
  ctx.font = '700 11px monospace, sans-serif';
  ctx.fillStyle = ready ? COLOURS.banner : COLOURS.dim;
  ctx.fillText(ready ? 'BOOST READY — SPACE' : 'BOOST', bx, 52);

  // Hull pips under the score.
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < p.hull ? COLOURS.player : 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.arc(24 + i * 22, 58, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = COLOURS.dim;
  ctx.font = '700 11px monospace, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HULL', 92, 62);

  // Centre flash messages: checkpoint, overtake, slipstream.
  if (world.banner) {
    const a = Math.min(1, world.banner.remaining * 2);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = world.banner.colour || COLOURS.banner;
    ctx.font = '700 30px monospace, sans-serif';
    ctx.fillText(world.banner.text, FIELD.width / 2, 118);
    if (world.banner.sub) {
      ctx.font = '700 16px monospace, sans-serif';
      ctx.fillStyle = COLOURS.text;
      ctx.fillText(world.banner.sub, FIELD.width / 2, 144);
    }
    ctx.globalAlpha = 1;
  }

  // Countdown numerals over the road.
  if (world.countdown > 0 && world.screen === 'race') {
    const n = Math.ceil(world.countdown);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.banner;
    ctx.font = '700 84px monospace, sans-serif';
    ctx.fillText(String(n), FIELD.width / 2, 300);
    ctx.font = '700 20px monospace, sans-serif';
    ctx.fillStyle = COLOURS.text;
    ctx.fillText('GET READY', FIELD.width / 2, 340);
  } else if (world.goFlash > 0) {
    ctx.globalAlpha = Math.min(1, world.goFlash * 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.boostFlame;
    ctx.font = '700 72px monospace, sans-serif';
    ctx.fillText('GO!', FIELD.width / 2, 300);
    ctx.globalAlpha = 1;
  }

  // Off-road warning.
  if (p.offRoad && world.screen === 'race') {
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.danger;
    ctx.font = '700 18px monospace, sans-serif';
    ctx.fillText('OFF TRACK — SLOWING', FIELD.width / 2, FIELD.height - 24);
  }
}

function ordinal(n) {
  if (n === 1) return 'st';
  if (n === 2) return 'nd';
  if (n === 3) return 'rd';
  return 'th';
}

export function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(1).padStart(4, '0')}`;
}

export { SCORE };
