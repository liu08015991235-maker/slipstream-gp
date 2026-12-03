// The player's car: speed along the track and a lateral offset across
// the road. Up is the throttle, down is the brake, left/right steer, and
// the mouse pulls the car toward the pointer. Off the road the car drags
// and rattles; a boost burns the boost meter for extra top speed.

import { CAR, TRACK } from './config.js';

export class PlayerCar {
  constructor() {
    this.reset();
  }

  reset() {
    this.distance = 0;     // track units travelled
    this.lateral = 0;      // half-widths off the road centre (-1..1 on road)
    this.speed = 0;        // track units per second
    this.hull = CAR.startHull;
    this.invulnerable = 0; // seconds of grace after a crash
    this.boost = 0;        // boost meter, 0..100
    this.boosting = 0;     // seconds of boost burn left
    this.steerLean = 0;    // visual body roll, -1..1
    this.offRoad = false;
    this.topSpeedSeen = 0;
  }

  get kmh() {
    return Math.round(this.speed * CAR.kmhFactor);
  }

  /** Steer toward a lateral target (the mouse), or hold a keyboard line. */
  update(dt, input, pointerLateral) {
    const axis = input.axis();
    const top = this.boosting > 0 ? CAR.boostTopSpeed : CAR.topSpeed;

    // Throttle and brake. Past the top speed the car settles back down
    // instead of creeping faster on a minimum pull.
    if (axis.y < 0) {
      if (this.speed < top) {
        const pull = 1 - Math.max(0, this.speed) / top;
        this.speed += CAR.accel * Math.max(0.12, pull) * dt;
      } else {
        this.speed -= 140 * dt;
      }
    } else if (axis.y > 0) {
      this.speed -= CAR.brake * dt;
    } else {
      // Lift off and the car coasts down gently.
      this.speed -= this.speed * 0.25 * dt;
    }
    if (this.boosting > 0) {
      this.boosting -= dt;
      this.speed += 190 * dt;
    }
    // Off the road: heavy drag and a rattle.
    this.offRoad = Math.abs(this.lateral) > 1;
    if (this.offRoad) this.speed -= this.speed * CAR.offRoadDrag * dt;
    this.speed = Math.max(0, Math.min(CAR.boostTopSpeed + 40, this.speed));
    if (this.speed > this.topSpeedSeen) this.topSpeedSeen = this.speed;

    // Steering: keys set a rate, the mouse sets a target line.
    let steer = axis.x;
    if (steer === 0 && pointerLateral !== null) {
      const gap = pointerLateral - this.lateral;
      steer = Math.max(-1, Math.min(1, gap * 2.4));
    }
    const agility = 0.35 + 0.65 * Math.min(1, this.speed / 260);
    this.lateral += steer * CAR.steerRate * agility * dt;
    this.lateral = Math.max(-1.45, Math.min(1.45, this.lateral));
    this.steerLean += (steer - this.steerLean) * Math.min(1, dt * 10);

    this.distance += this.speed * dt;
    if (this.invulnerable > 0) this.invulnerable -= dt;
    if (this.boost < 100 && this.boosting <= 0) {
      // The meter only ever fills in a rival's wake (world.js); it never
      // refills on its own, so a boost has to be earned.
    }
  }

  /** A crash: lose speed and one hull point, and buy a moment of grace. */
  crash() {
    this.speed *= 0.55;
    this.hull -= 1;
    this.invulnerable = CAR.invulnerableTime;
    this.boosting = 0;
  }

  get wrecked() {
    return this.hull <= 0;
  }
}
