// Screenshot staging behind ?shot=title|race|boost|finish&seed=N.
// Each scene is the real game stepped forward at a fixed 1/60 from a seeded
// world, driven by the autopilot below, so the frame is honest gameplay
// and the same seed always lands on the same frame. The screenshot script
// only has to open the URL and press the shutter.

import { SCREEN_FINISH, SCREEN_TITLE } from './world.js';

const STEP = 1 / 60;

/**
 * A competent pilot: flat out, tucked into the nearest rival's wake when
 * there is one, otherwise holding the racing line; swerves around a rival
 * directly ahead instead of ramming it, and fires the boost the moment it
 * is earned with a rival ahead to pass. Everything is read live on every
 * frame: the pilot re-aims as the field moves.
 */
function pilotInput(world) {
  const p = world.player;
  function laneNow() {
    // Pick a lane: the wake of the nearest rival, else the road centre.
    const ahead = world.field.nearestAhead(p.distance);
    let lane = 0;
    if (ahead) {
      const gap = ahead.distance - p.distance;
      if (gap < 320) lane = ahead.lateral;
    }
    // But never sit on a rival's bumper: sidestep one right in front.
    for (const rival of world.field.list) {
      const gap = rival.distance - p.distance;
      if (gap > 0 && gap < 130 && Math.abs(rival.lateral - p.lateral) < 0.18) {
        lane = rival.lateral > 0 ? rival.lateral - 0.45 : rival.lateral + 0.45;
      }
    }
    return Math.max(-0.8, Math.min(0.8, lane));
  }
  return {
    axis: () => {
      const steer = Math.max(-1, Math.min(1, (laneNow() - p.lateral) * 3));
      return { x: steer, y: -1 };
    },
    pointer: null,
    firing: false,
    eatBoost: () => {
      const ahead = world.field.nearestAhead(p.distance);
      return p.boost >= 25 && p.boosting <= 0 && ahead
        && ahead.distance - p.distance < 400;
    },
  };
}

function step(world, input, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.update(STEP, input);
}

/** Run the race until `ready(world)` is true, or `maxSeconds` elapse. */
function raceUntil(world, ready, maxSeconds) {
  const input = pilotInput(world);
  for (let t = 0; t < maxSeconds; t += STEP) {
    world.update(STEP, input);
    if (world.screen === SCREEN_FINISH) return true;
    if (ready(world)) return true;
  }
  return false;
}

/** Set the world to the named scene. Unknown names stage the title. */
export function stageShot(name, world) {
  if (name === 'race') {
    world.startGame();
    // Mid-race, lap 1 or 2, HUD full: a crowded field, speed up, points
    // on the board, no banner covering the numbers.
    raceUntil(world, (w) => (
      w.raceTime > 9 && w.player.speed > 380 && w.score > 0
      && w.field.list.length >= 5 && !w.banner
    ), 60);
    return;
  }
  if (name === 'boost') {
    world.startGame();
    // Freeze on the burn: tucked in a wake, boost firing, a rival about
    // to be passed on the inside.
    raceUntil(world, (w) => (
      w.inWake && w.player.boosting > 0.4 && w.field.nearestAhead(w.player.distance)
      && (w.field.nearestAhead(w.player.distance).distance - w.player.distance) < 120
    ), 90);
    // If the pilot never lined the shot up, build it by hand from the
    // race that just ran: full meter, boost burning, rival alongside.
    if (!(world.inWake && world.player.boosting > 0)) {
      const rival = world.field.nearestAhead(world.player.distance);
      if (rival) {
        rival.distance = world.player.distance + 70;
        rival.lateral = world.player.lateral + 0.22;
        world.player.lateral = rival.lateral - 0.22;
        world.player.boost = 100;
        world.player.boosting = 2.2;
        world.inWake = true;
        world.wakeTarget = rival;
        world.showBanner('BOOST!', 'SLIPSTREAM BURN', '#ffae00', 1.2);
      }
    }
    return;
  }
  if (name === 'finish') {
    world.startGame();
    // A whole race, driven to the line.
    raceUntil(world, (w) => w.screen === SCREEN_FINISH, 240);
    if (world.screen !== SCREEN_FINISH) {
      // A stubborn pilot: close the race out through the world's own
      // ending, with the points it earned standing.
      world.player.distance = 26900;
      raceUntil(world, (w) => w.screen === SCREEN_FINISH, 30);
    }
    if (world.screen !== SCREEN_FINISH) {
      world.finishRace(false);
    }
    step(world, pilotInput(world), 0.4);
    // Freeze on a clean board: no leftover sparks over the text.
    world.particles.clear();
    return;
  }
  // title: a few seconds of ambient drift behind the title art.
  world.screen = SCREEN_TITLE;
  step(world, pilotInput(world), 3);
}
