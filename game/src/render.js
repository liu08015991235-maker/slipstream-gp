// Drawing: the road, the cars and the night around them. The road is a
// ribbon of quads, one per band of distance ahead, so its bends read from
// a single screenshot; the cars are wireframe neon outlines, each rival
// silhouette distinct. Nothing here touches the rules.

import { FIELD, TRACK, COLOURS, CAR } from './config.js';
import {
  roadCentre, depthScale, screenY, screenX, TOTAL_DISTANCE,
} from './track.js';

/** Draw the scrolling night: stars and a neon horizon glow. */
export function drawBackground(ctx, distance, time) {
  ctx.fillStyle = COLOURS.night;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Stars drift past slowly; their phase is tied to distance, not the
  // clock, so a staged shot reproduces them.
  ctx.fillStyle = '#8fd8ff';
  for (let i = 0; i < 46; i += 1) {
    const sx = (i * 197.3) % FIELD.width;
    const sy = ((i * 89.7 + distance * 0.03) % (FIELD.height + 40)) - 20;
    const tw = 0.35 + 0.3 * Math.sin(time * 2 + i);
    ctx.globalAlpha = Math.max(0.08, tw);
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Horizon glow above the road's far end.
  const glow = ctx.createLinearGradient(0, 0, 0, 130);
  glow.addColorStop(0, 'rgba(46, 230, 255, 0.10)');
  glow.addColorStop(1, 'rgba(46, 230, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, FIELD.width, 130);
}

/** Draw the road ribbon from the player's car to the horizon. */
export function drawRoad(ctx, playerDistance) {
  const band = 90; // track units per drawn band
  const bands = 13;
  // Bands run from two behind the player's car (so the road fills the
  // bottom of the screen) to the horizon.
  for (let b = bands - 1; b >= -2; b -= 1) {
    const near = b * band;
    const far = (b + 1) * band;
    const yNear = screenY(near);
    const yFar = screenY(far);
    if (yFar < -30 || yNear > FIELD.height + 30) continue;
    const dNear = playerDistance + near;
    const dFar = playerDistance + far;
    const cNear = roadCentre(dNear);
    const cFar = roadCentre(dFar);
    const wNear = TRACK.roadHalfWidth * depthScale(near);
    const wFar = TRACK.roadHalfWidth * depthScale(far);
    const offNear = Math.abs((dNear % (band * 4)) - band * 2) < band;
    // Asphalt quad.
    ctx.fillStyle = COLOURS.road;
    ctx.beginPath();
    ctx.moveTo(cNear - wNear, yNear);
    ctx.lineTo(cFar - wFar, yFar);
    ctx.lineTo(cFar + wFar, yFar);
    ctx.lineTo(cNear + wNear, yNear);
    ctx.closePath();
    ctx.fill();
    // Shoulder chevrons: red blocks on alternating bands.
    if (b % 2 === 0) {
      ctx.fillStyle = 'rgba(255, 59, 92, 0.55)';
      ctx.fillRect(cNear - wNear - 10 * depthScale(near), yNear - (yNear - yFar), 10 * depthScale(near), yNear - yFar);
      ctx.fillRect(cNear + wNear, yNear - (yNear - yFar), 10 * depthScale(near), yNear - yFar);
    }
    // Centre dashes.
    const dashOn = Math.floor(dNear / 190) % 2 === 0;
    if (dashOn) {
      ctx.strokeStyle = COLOURS.centreDash;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = Math.max(1, 3 * depthScale(near));
      ctx.beginPath();
      ctx.moveTo(cNear, yNear);
      ctx.lineTo(cFar, yFar);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // Neon edges, left cyan and right magenta.
    ctx.lineWidth = Math.max(1, 3.4 * depthScale(near));
    ctx.strokeStyle = COLOURS.roadEdgeLeft;
    ctx.beginPath();
    ctx.moveTo(cNear - wNear, yNear);
    ctx.lineTo(cFar - wFar, yFar);
    ctx.stroke();
    ctx.strokeStyle = COLOURS.roadEdgeRight;
    ctx.beginPath();
    ctx.moveTo(cNear + wNear, yNear);
    ctx.lineTo(cFar + wFar, yFar);
    ctx.stroke();
    // The finish line: a checkered band across the road.
    const finishAhead = TOTAL_DISTANCE - playerDistance;
    if (finishAhead >= near && finishAhead < far) {
      const t = (finishAhead - near) / band;
      const y = yNear + (yFar - yNear) * t;
      const c = roadCentre(playerDistance + finishAhead);
      const w = TRACK.roadHalfWidth * depthScale(finishAhead);
      drawCheckerBand(ctx, c - w, y, c + w, y + 14, 8);
    }
    // Checkpoint lines: thin white bands a quarter lap apart.
    const step = TRACK.lapLength / 4;
    const nextCp = Math.ceil(playerDistance / step) * step;
    const cpAhead = nextCp - playerDistance;
    if (cpAhead >= near && cpAhead < far && cpAhead > 0) {
      const t = (cpAhead - near) / band;
      const y = yNear + (yFar - yNear) * t;
      const c = roadCentre(nextCp);
      const w = TRACK.roadHalfWidth * depthScale(cpAhead);
      ctx.strokeStyle = 'rgba(217, 251, 255, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c - w, y);
      ctx.lineTo(c + w, y);
      ctx.stroke();
    }
    void offNear;
  }
  // Roadside pylons: neon posts flashing past on both verges.
  ctx.lineWidth = 2;
  for (let b = 0; b < bands; b += 1) {
    const ahead = b * 260 + 130;
    const y = screenY(ahead);
    if (y < -10 || y > FIELD.height + 10) continue;
    const d = playerDistance + ahead;
    const c = roadCentre(d);
    const w = TRACK.roadHalfWidth * depthScale(ahead) + 26 * depthScale(ahead);
    const s = 5 * depthScale(ahead) + 2;
    ctx.strokeStyle = b % 2 ? COLOURS.roadEdgeLeft : COLOURS.roadEdgeRight;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.moveTo(c - w - s, y - s);
    ctx.lineTo(c - w + s, y + s);
    ctx.moveTo(c - w + s, y - s);
    ctx.lineTo(c - w - s, y + s);
    ctx.moveTo(c + w - s, y - s);
    ctx.lineTo(c + w + s, y + s);
    ctx.moveTo(c + w + s, y - s);
    ctx.lineTo(c + w - s, y + s);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawCheckerBand(ctx, x0, y0, x1, y1, cells) {
  const w = (x1 - x0) / cells;
  const h = y1 - y0;
  for (let i = 0; i < cells; i += 1) {
    ctx.fillStyle = i % 2 ? '#0b0f1e' : '#f2f6ff';
    ctx.fillRect(x0 + i * w, y0, w + 1, h);
    ctx.fillStyle = i % 2 ? '#f2f6ff' : '#0b0f1e';
    ctx.fillRect(x0 + i * w, y0 + h / 2, w + 1, h / 2);
  }
}

/** One wireframe car, drawn top-down, nose up. `lean` tilts the body. */
export function drawCar(ctx, x, y, scale, colour, shape, lean, glowColour) {
  const len = CAR.halfLength * scale * (shape.length / 26);
  const wid = CAR.halfWidth * scale * (shape.width / 15);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean * 0.1);
  ctx.shadowColor = glowColour || colour;
  ctx.shadowBlur = 14 * scale;
  ctx.lineWidth = Math.max(1.2, 2.2 * scale);
  ctx.strokeStyle = colour;
  // Body.
  ctx.beginPath();
  ctx.moveTo(-wid, -len);
  ctx.lineTo(wid, -len);
  ctx.lineTo(wid * 0.92, len * 0.7);
  ctx.lineTo(wid * 0.55, len);
  ctx.lineTo(-wid * 0.55, len);
  ctx.lineTo(-wid * 0.92, len * 0.7);
  ctx.closePath();
  ctx.stroke();
  // Cockpit and nose stripe.
  ctx.beginPath();
  ctx.moveTo(-wid * 0.55, -len * 0.28);
  ctx.lineTo(wid * 0.55, -len * 0.28);
  ctx.lineTo(wid * 0.42, len * 0.18);
  ctx.lineTo(-wid * 0.42, len * 0.18);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -len);
  ctx.lineTo(0, -len * 0.28);
  ctx.stroke();
  // Rear wing: shape by silhouette.
  ctx.beginPath();
  if (shape.wing === 'split') {
    ctx.moveTo(-wid, len * 0.86);
    ctx.lineTo(-wid * 0.2, len * 0.86);
    ctx.moveTo(wid * 0.2, len * 0.86);
    ctx.lineTo(wid, len * 0.86);
  } else if (shape.wing === 'fin') {
    ctx.moveTo(0, len * 0.72);
    ctx.lineTo(0, len * 1.05);
  } else {
    ctx.moveTo(-wid * 1.05, len * 0.9);
    ctx.lineTo(wid * 1.05, len * 0.9);
  }
  ctx.stroke();
  // Headlight dots.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-wid * 0.62, -len - 2, 3 * scale, 3 * scale);
  ctx.fillRect(wid * 0.62 - 3 * scale, -len - 2, 3 * scale, 3 * scale);
  ctx.restore();
}

/** The slipstream wake: a glowing cone behind a rival you sit in. */
export function drawWake(ctx, x, yTop, yBottom, colour, alpha) {
  const grad = ctx.createLinearGradient(0, yTop, 0, yBottom);
  grad.addColorStop(0, colour);
  grad.addColorStop(1, 'rgba(55, 244, 255, 0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - 8, yTop);
  ctx.lineTo(x + 8, yTop);
  ctx.lineTo(x + 34, yBottom);
  ctx.lineTo(x - 34, yBottom);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** Screen position of a car at `distance`/`lateral` ahead of the player. */
export function carScreen(distance, lateral, playerDistance) {
  const ahead = distance - playerDistance;
  const scale = depthScale(Math.max(0, ahead));
  return {
    x: screenX(distance, lateral, playerDistance),
    y: screenY(Math.max(0, ahead)),
    scale,
    ahead,
  };
}
