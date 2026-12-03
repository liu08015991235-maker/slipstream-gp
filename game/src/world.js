// SLIPSTREAM GP — the race itself. Owns the screen state (title, race,
// finish), the clock, the score and every rule: slipstream, boost,
// overtakes, checkpoints, laps, crashes and the finish line. Drawing lives
// in render.js/hud.js/screens.js; this file only decides what happens.

import { FIELD, TRACK, COLOURS, CAR, SLIPSTREAM, SCORE } from './config.js';
import { PlayerCar } from './player.js';
import { RivalField } from './rivals.js';
import { Particles } from './particles.js';
import {
  drawBackground, drawRoad, drawCar, drawWake, carScreen,
} from './render.js';
import { drawHud } from './hud.js';
import { drawTitle, drawFinish, drawPaused } from './screens.js';
import {
  roadCentre, lapOf, nextCheckpoint, checkpointDistance, TOTAL_DISTANCE,
} from './track.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_RACE = 'race';
export const SCREEN_FINISH = 'finish';

const PLAYER_SHAPE = { name: 'gp', length: 26, width: 15, wing: 'full' };

export class World {
  constructor(rng, sound) {
    this.rng = rng;
    this.sound = sound;
    this.player = new PlayerCar();
    this.field = new RivalField(rng);
    this.particles = new Particles();
    this.screen = SCREEN_TITLE;
    this.time = 0;
    this.paused = false;
    this.muted = false;
    this.score = 0;
    this.bestScore = 0;
    this.multiplier = 1;
    this.multTimer = 0;
    this.raceTime = 0;
    this.lap = 1;
    this.totalLaps = TRACK.laps;
    this.lapStartTime = 0;
    this.bestLap = null;
    this.position = 1;
    this.overtakes = 0;
    this.closePasses = 0;
    this.countdown = 0;
    this.goFlash = 0;
    this.banner = null;
    this.shake = 0;
    this.inWake = false;
    this.wakeTarget = null;
    this.wrecked = false;
    this.checkpointIndex = 0;
    this.lastCount = 4;
    this.wakeTick = 0;
    this.field.seedStart();
  }

  /** Fresh race: reset everything, line the cars up, count down. */
  startGame() {
    this.player.reset();
    this.field.seedStart();
    this.particles.clear();
    this.screen = SCREEN_RACE;
    this.score = 0;
    this.multiplier = 1;
    this.multTimer = 0;
    this.raceTime = 0;
    this.lap = 1;
    this.lapStartTime = 0;
    this.bestLap = null;
    this.position = this.field.list.length + 1;
    this.overtakes = 0;
    this.closePasses = 0;
    this.countdown = 3.2;
    this.goFlash = 0;
    this.banner = null;
    this.shake = 0;
    this.inWake = false;
    this.wakeTarget = null;
    this.wrecked = false;
    this.checkpointIndex = 0;
    this.lastCount = 4;
    this.paused = false;
  }

  /** A short-lived centre message, e.g. a checkpoint or a close pass. */
  showBanner(text, sub, colour, seconds = 1.4) {
    this.banner = { text, sub: sub || '', colour: colour || COLOURS.banner, remaining: seconds };
  }

  /** The race is over: tally the finish bonus and show the board. */
  finishRace(wrecked) {
    this.wrecked = wrecked;
    this.screen = SCREEN_FINISH;
    this.player.boosting = 0;
    if (!wrecked) {
      const bonus = SCORE.finishBonus + this.player.hull * SCORE.hullBonus;
      this.score += bonus;
    }
    if (this.score > this.bestScore) this.bestScore = this.score;
    this.sound.finish();
  }

  update(dt, input) {
    this.time += dt;
    if (this.banner) {
      this.banner.remaining -= dt;
      if (this.banner.remaining <= 0) this.banner = null;
    }
    if (this.goFlash > 0) this.goFlash -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.2);
    this.particles.update(dt);

    if (this.screen === SCREEN_TITLE) {
      // Ambient drift behind the title art: the road scrolls, rivals cruise.
      this.player.distance += 55 * dt;
      if (this.player.distance > TOTAL_DISTANCE) this.player.distance -= TOTAL_DISTANCE;
      // Keep the field near the car when the distance wraps around.
      for (const rival of this.field.list) {
        if (rival.distance > this.player.distance + 3000) rival.distance -= TOTAL_DISTANCE;
      }
      this.field.update(dt, this.player.distance, 1);
      return;
    }
    if (this.screen === SCREEN_FINISH) return;
    if (this.paused) return;

    // Countdown: cars hold, beeps count down, then GO.
    if (this.countdown > 0) {
      this.countdown -= dt;
      const n = Math.ceil(this.countdown);
      if (n < this.lastCount && n >= 1) {
        this.lastCount = n;
        this.sound.countBeep(false);
      }
      if (this.countdown <= 0) {
        this.countdown = 0;
        this.goFlash = 0.9;
        this.sound.countBeep(true);
      }
      return;
    }

    this.raceTime += dt;
    if (this.multTimer > 0) {
      this.multTimer -= dt;
      if (this.multTimer <= 0) this.multiplier = 1;
    }

    // Mouse steering: where the pointer sits across the road.
    let pointerLateral = null;
    if (input.pointer) {
      pointerLateral = (input.pointer.x - roadCentre(this.player.distance)) / TRACK.roadHalfWidth;
    }
    const beforeDistance = this.player.distance;
    this.player.update(dt, input, pointerLateral);
    this.sound.setEngine(this.player.speed / CAR.topSpeed, this.player.boosting > 0);

    // Space fires a boost, but only from a meter you earned.
    if (input.eatBoost()) this.tryBoost();

    // Rivals cruise; a passed rival is recycled ahead of the field.
    for (const rival of this.field.list) {
      rival.wasAhead = rival.distance > beforeDistance;
    }
    this.field.update(dt, this.player.distance, this.lap);

    this.updateSlipstream(dt);
    this.updateOvertakes();
    this.updateCollisions();
    this.updateCheckpointsAndLaps();

    // Speed streaks past the road edge when flat out or boosting.
    if ((this.player.speed > 400 || this.player.boosting > 0) && this.rng() < 0.5) {
      const side = this.rng() < 0.5 ? -1 : 1;
      const centre = roadCentre(this.player.distance);
      this.particles.streak(
        centre + side * (TRACK.roadHalfWidth + 30 + this.rng() * 130),
        this.rng() * 200, 60 + this.rng() * 90,
      );
    }
    if (this.player.boosting > 0) {
      const pos = carScreen(this.player.distance, this.player.lateral, this.player.distance);
      this.particles.flame(pos.x, pos.y + 26);
    }

    // Position in the field: 1st is nobody ahead of you.
    let ahead = 0;
    for (const rival of this.field.list) if (rival.distance > this.player.distance) ahead += 1;
    this.position = ahead + 1;

    if (this.player.wrecked) this.finishRace(true);
    else if (this.player.distance >= TOTAL_DISTANCE) this.finishRace(false);
  }

  /** Sit in a rival's wake and the boost meter fills. */
  updateSlipstream(dt) {
    this.inWake = false;
    this.wakeTarget = null;
    const rival = this.field.nearestAhead(this.player.distance);
    if (!rival) return;
    const ahead = rival.distance - this.player.distance;
    const gap = Math.abs(rival.lateral - this.player.lateral);
    if (ahead < SLIPSTREAM.range && gap < SLIPSTREAM.lateral && this.player.speed > 120) {
      this.inWake = true;
      this.wakeTarget = rival;
      if (this.player.boosting <= 0) {
        this.player.boost = Math.min(100, this.player.boost + SLIPSTREAM.fillRate * dt);
      }
      this.wakeTick -= dt;
      if (this.wakeTick <= 0) {
        this.wakeTick = 0.5;
        this.sound.slipstreamTick();
      }
    }
  }

  tryBoost() {
    if (this.screen !== SCREEN_RACE || this.countdown > 0) return;
    if (this.player.boosting > 0) return;
    if (this.player.boost < SLIPSTREAM.minToBoost) return;
    this.player.boosting = SLIPSTREAM.boostSeconds;
    this.player.boost = Math.max(0, this.player.boost - SLIPSTREAM.minToBoost);
    this.sound.boost();
    this.showBanner('BOOST!', 'SLIPSTREAM BURN', COLOURS.boostFlame, 0.9);
  }

  /** A rival that slips from ahead to behind has been overtaken. */
  updateOvertakes() {
    for (const rival of this.field.list) {
      if (!rival.wasAhead) continue;
      if (rival.distance > this.player.distance) continue;
      const gap = Math.abs(rival.lateral - this.player.lateral);
      this.overtakes += 1;
      if (gap < SCORE.closeLateral) {
        this.closePasses += 1;
        this.score += Math.round(SCORE.closeOvertake * this.multiplier);
        this.multiplier = Math.min(SCORE.multiplierMax, this.multiplier + SCORE.multiplierStep);
        this.multTimer = SCORE.multiplierWindow;
        this.showBanner('CLOSE PASS!', `+${Math.round(SCORE.closeOvertake * this.multiplier)}  •  x${this.multiplier.toFixed(1)}`, COLOURS.banner);
        this.sound.closePass();
      } else {
        this.score += Math.round(SCORE.overtake * this.multiplier);
        this.sound.overtake();
      }
      rival.wasAhead = false;
    }
  }

  /** Touch a rival and you lose speed and a hull point — unless you are
   * burning boost, in which case you barge straight through: the rival is
   * shoved aside, you keep your speed, and the pass is yours. A boost
   * earned in a wake has to be the way past, not a way to ram yourself. */
  updateCollisions() {
    if (this.player.invulnerable > 0) return;
    for (const rival of this.field.near(this.player.distance, 52)) {
      const gap = Math.abs(rival.lateral - this.player.lateral);
      if (gap > 0.16) continue;
      const pos = carScreen(this.player.distance, this.player.lateral, this.player.distance);
      if (this.player.boosting > 0) {
        const push = rival.lateral >= this.player.lateral ? 0.45 : -0.45;
        rival.lateral = Math.max(-0.85, Math.min(0.85, rival.lateral + push));
        rival.distance -= 40;
        this.score += 50;
        this.showBanner('BARGE PASS!', '+50', COLOURS.boostFlame, 0.9);
        this.sound.overtake();
        this.particles.burst(pos.x, pos.y, '#ffae00', 10);
        this.player.invulnerable = 0.8;
        return;
      }
      this.player.crash();
      this.shake = 1;
      this.sound.crash();
      this.particles.burst(pos.x, pos.y, '#ffae00', 18);
      this.particles.burst(pos.x, pos.y, '#ff3b5c', 12, 180);
      this.showBanner('CRASH!', `HULL ${Math.max(0, this.player.hull)} LEFT`, COLOURS.danger);
      return;
    }
  }

  /** Checkpoints pay out; lap lines pay more and record the lap time. */
  updateCheckpointsAndLaps() {
    while (this.checkpointIndex < nextCheckpoint(this.player.distance) - 1
      && checkpointDistance(this.checkpointIndex) < TOTAL_DISTANCE) {
      const at = checkpointDistance(this.checkpointIndex);
      this.checkpointIndex += 1;
      if (at >= TOTAL_DISTANCE) break;
      this.score += SCORE.checkpoint;
      this.showBanner('CHECKPOINT', `+${SCORE.checkpoint}`, COLOURS.text, 1.0);
      this.sound.checkpoint();
    }
    const { lap } = lapOf(this.player.distance);
    if (lap > this.lap && this.player.distance < TOTAL_DISTANCE) {
      const lapTime = this.raceTime - this.lapStartTime;
      if (!this.bestLap || lapTime < this.bestLap) this.bestLap = lapTime;
      this.lapStartTime = this.raceTime;
      this.lap = lap;
      this.score += SCORE.lapBonus;
      this.showBanner(`LAP ${lap}/${this.totalLaps}`, `+${SCORE.lapBonus}  •  ${lapTime.toFixed(1)}s`, COLOURS.banner, 1.6);
      this.sound.lap();
    }
  }

  draw(ctx) {
    const shakeX = this.shake > 0 ? Math.sin(this.time * 91) * this.shake * 6 : 0;
    const shakeY = this.shake > 0 ? Math.cos(this.time * 83) * this.shake * 4 : 0;
    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawBackground(ctx, this.player.distance, this.time);
    drawRoad(ctx, this.player.distance);
    // The wake cone behind the rival you are drafting.
    if (this.inWake && this.wakeTarget) {
      const rivalPos = carScreen(this.wakeTarget.distance, this.wakeTarget.lateral, this.player.distance);
      const playerPos = carScreen(this.player.distance, this.player.lateral, this.player.distance);
      drawWake(ctx, rivalPos.x, rivalPos.y + 20, playerPos.y - 10, 'rgba(55, 244, 255, 0.35)', 0.5 + 0.3 * Math.sin(this.time * 9));
    }
    // Rivals, farthest first so near cars draw over far ones.
    const rivals = [...this.field.list].sort((a, b) => b.distance - a.distance);
    for (const rival of rivals) {
      const pos = carScreen(rival.distance, rival.lateral, this.player.distance);
      if (pos.y < -60 || pos.y > FIELD.height + 60) continue;
      drawCar(ctx, pos.x, pos.y, pos.scale, rival.colour, rival.shape, 0, rival.colour);
    }
    // The player car, flashing while invulnerable after a crash.
    const blink = this.player.invulnerable > 0 && Math.floor(this.time * 12) % 2 === 0;
    if (!blink) {
      const pos = carScreen(this.player.distance, this.player.lateral, this.player.distance);
      drawCar(ctx, pos.x, pos.y, 1, COLOURS.player, PLAYER_SHAPE, this.player.steerLean, COLOURS.player);
      // Boost flames.
      if (this.player.boosting > 0) {
        ctx.fillStyle = COLOURS.boostFlame;
        ctx.beginPath();
        ctx.moveTo(pos.x - 10, pos.y + 26);
        ctx.lineTo(pos.x, pos.y + 44 + Math.sin(this.time * 40) * 6);
        ctx.lineTo(pos.x + 10, pos.y + 26);
        ctx.closePath();
        ctx.fill();
      }
    }
    this.particles.draw(ctx);
    ctx.restore();

    if (this.screen === SCREEN_TITLE) drawTitle(ctx, this, this.time);
    else if (this.screen === SCREEN_FINISH) drawFinish(ctx, this);
    else {
      drawHud(ctx, this);
      if (this.paused) drawPaused(ctx);
    }
  }
}
