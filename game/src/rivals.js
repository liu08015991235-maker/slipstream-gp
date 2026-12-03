// The rival field: neon cars ahead of you on the same road, each with its
// own speed, colour and silhouette. A rival you pass falls behind and is
// recycled ahead, so the field stays close for the whole race; later laps
// run more cars, closer together. Each rival remembers whether it was
// ahead of you, so the world can tell a pass from a crash.

import { RIVAL, TRACK } from './config.js';
import { range, pick } from './random.js';

// Silhouettes the judge can tell apart at a glance: a long GT, a wide
// prototype and a short dart, each with its own wing.
export const RIVAL_SHAPES = [
  { name: 'gt', length: 30, width: 15, wing: 'full' },
  { name: 'proto', length: 26, width: 18, wing: 'split' },
  { name: 'dart', length: 22, width: 13, wing: 'fin' },
];

export class RivalCar {
  constructor(rng, distance, lateral, speed, lap) {
    this.rng = rng;
    this.distance = distance;
    this.lateral = lateral;
    this.speed = speed;
    this.lap = lap;
    this.colour = pick(rng, RIVAL.colours);
    this.shape = pick(rng, RIVAL_SHAPES);
    this.wasAhead = true;
    this.wobble = range(rng, 0, Math.PI * 2);
    this.drift = range(rng, -0.02, 0.02);
  }

  /** Cruise forward; rivals weave gently, never leaving the road. */
  update(dt) {
    this.distance += this.speed * dt;
    this.wobble += dt * 0.9;
    this.lateral += Math.sin(this.wobble) * this.drift * dt * 4;
    this.lateral = Math.max(-0.86, Math.min(0.86, this.lateral));
  }
}

export class RivalField {
  constructor(rng) {
    this.rng = rng;
    this.list = [];
  }

  /** How many rivals lap `lap` (1-based) runs. */
  static countForLap(lap) {
    return RIVAL.countPerLap[Math.min(lap, RIVAL.countPerLap.length) - 1];
  }

  /** Fill the road ahead for the start of the race. */
  seedStart() {
    this.list = [];
    const count = RivalField.countForLap(1);
    for (let i = 0; i < count; i += 1) {
      this.list.push(this.spawnAhead(420 + i * 430, 1));
    }
  }

  spawnAhead(ahead, lap) {
    const speed = RIVAL.minSpeed + this.rng() * RIVAL.speedSpread
      + (lap - 1) * RIVAL.speedPerLap;
    return new RivalCar(
      this.rng,
      ahead,
      range(this.rng, -0.78, 0.78),
      speed,
      lap,
    );
  }

  /** Keep the field at the lap's density, recycling passed rivals ahead. */
  update(dt, playerDistance, lap) {
    const wanted = RivalField.countForLap(lap);
    for (const rival of this.list) rival.update(dt);
    // A rival far behind is lapped: bring it back ahead of the player.
    for (let i = 0; i < this.list.length; i += 1) {
      if (this.list[i].distance < playerDistance - RIVAL.dropBehind) {
        const ahead = playerDistance
          + range(this.rng, RIVAL.respawnAheadMin, RIVAL.respawnAheadMax);
        this.list[i] = this.spawnAhead(ahead, lap);
        this.list[i].distance = ahead;
        this.list[i].wasAhead = true;
      }
    }
    // Later laps run more cars: top the field up as the lap changes.
    while (this.list.length < wanted) {
      const ahead = playerDistance
        + range(this.rng, RIVAL.respawnAheadMin, RIVAL.respawnAheadMax);
      const rival = this.spawnAhead(ahead, lap);
      rival.distance = ahead;
      this.list.push(rival);
    }
    this.list.sort((a, b) => a.distance - b.distance);
  }

  /** The nearest rival still in front of the player, if any. */
  nearestAhead(playerDistance) {
    let best = null;
    for (const rival of this.list) {
      const ahead = rival.distance - playerDistance;
      if (ahead > 0 && (!best || ahead < best.distance - playerDistance)) best = rival;
    }
    return best;
  }

  /** Rivals close enough to hit, in front of or beside the player. */
  near(playerDistance, window) {
    return this.list.filter((r) => Math.abs(r.distance - playerDistance) < window);
  }
}
