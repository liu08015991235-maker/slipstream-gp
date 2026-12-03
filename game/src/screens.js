// Full-screen panels: the title, the finish board and the pause card.
// The title shows the game name, the road and the cars behind it; the
// finish board is the race's verdict — final score, time, best lap.

import { FIELD, COLOURS } from './config.js';
import { formatTime } from './hud.js';

export function drawTitle(ctx, world, time) {
  ctx.fillStyle = 'rgba(3, 5, 13, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  // Logo.
  ctx.save();
  ctx.shadowColor = '#2ee6ff';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#eaffff';
  ctx.font = '700 64px monospace, sans-serif';
  ctx.fillText('SLIPSTREAM', FIELD.width / 2, 168);
  ctx.shadowColor = '#ff4fd8';
  ctx.fillStyle = '#ff8ce6';
  ctx.font = '700 64px monospace, sans-serif';
  ctx.fillText('GP', FIELD.width / 2, 236);
  ctx.restore();
  ctx.fillStyle = COLOURS.banner;
  ctx.font = '700 17px monospace, sans-serif';
  ctx.fillText('NEON SLIPSTREAM RACING  •  3 LAPS  •  TOP-DOWN', FIELD.width / 2, 272);

  const pulse = 0.6 + 0.4 * Math.sin(time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLOURS.text;
  ctx.font = '700 22px monospace, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO RACE', FIELD.width / 2, 330);
  ctx.globalAlpha = 1;

  ctx.fillStyle = COLOURS.dim;
  ctx.font = '700 15px monospace, sans-serif';
  ctx.fillText('ARROWS / WASD DRIVE  •  MOUSE STEERS  •  SPACE BOOSTS', FIELD.width / 2, 372);
  ctx.fillText('RIDE A RIVAL’S WAKE TO FILL BOOST — PASS CLOSE FOR x5', FIELD.width / 2, 398);
  ctx.fillText('3 HULL — CRASH AND YOU LOSE SPEED AND HULL', FIELD.width / 2, 424);
  if (world.bestScore > 0) {
    ctx.fillStyle = COLOURS.banner;
    ctx.font = '700 15px monospace, sans-serif';
    ctx.fillText(`BEST SCORE ${world.bestScore}`, FIELD.width / 2, 462);
  }
  ctx.fillStyle = COLOURS.dim;
  ctx.font = '700 12px monospace, sans-serif';
  ctx.fillText('P PAUSE  •  M MUTE  •  R RESTART', FIELD.width / 2, FIELD.height - 18);
}

export function drawFinish(ctx, world) {
  ctx.fillStyle = 'rgba(3, 5, 13, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const cx = FIELD.width / 2;
  const top = 84;
  const w = 560;
  const h = 360;
  ctx.fillStyle = COLOURS.panel;
  ctx.fillRect(cx - w / 2, top, w, h);
  ctx.strokeStyle = world.wrecked ? COLOURS.danger : COLOURS.roadEdgeLeft;
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - w / 2 + 0.5, top + 0.5, w, h);

  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = world.wrecked ? '#ff3b5c' : '#2ee6ff';
  ctx.shadowBlur = 20;
  ctx.fillStyle = world.wrecked ? '#ff8ba0' : '#eaffff';
  ctx.font = '700 44px monospace, sans-serif';
  ctx.fillText(world.wrecked ? 'WRECKED!' : 'FINISH!', cx, top + 58);
  ctx.restore();
  ctx.fillStyle = COLOURS.dim;
  ctx.font = '700 14px monospace, sans-serif';
  ctx.fillText(
    world.wrecked
      ? `HULL GONE ON LAP ${world.lap} — THE RACE ENDS HERE`
      : '3 LAPS COMPLETE — THAT IS A RACE',
    cx, top + 86,
  );

  const rows = [
    ['FINAL SCORE', String(world.score)],
    ['TOTAL TIME', formatTime(world.raceTime)],
    ['BEST LAP', world.bestLap ? formatTime(world.bestLap) : '--:--.-'],
    ['OVERTAKES', String(world.overtakes)],
    ['CLOSE PASSES', String(world.closePasses)],
    ['TOP SPEED', `${Math.round(world.player.topSpeedSeen * 0.62)} km/h`],
  ];
  ctx.font = '700 19px monospace, sans-serif';
  rows.forEach((row, i) => {
    const y = top + 128 + i * 34;
    ctx.textAlign = 'right';
    ctx.fillStyle = COLOURS.dim;
    ctx.fillText(row[0], cx - 12, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = COLOURS.text;
    ctx.fillText(row[1], cx + 12, y);
  });

  const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.text;
  ctx.font = '700 19px monospace, sans-serif';
  ctx.fillText('PRESS R TO RACE AGAIN', cx, top + h - 18);
  ctx.globalAlpha = 1;
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(3, 5, 13, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.text;
  ctx.font = '700 40px monospace, sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 8);
  ctx.fillStyle = COLOURS.dim;
  ctx.font = '700 16px monospace, sans-serif';
  ctx.fillText('P TO RESUME  •  R TO RESTART', FIELD.width / 2, FIELD.height / 2 + 28);
}
