// SLIPSTREAM GP — every tunable number and colour in one place.
// The field is a fixed logical stage; main.js scales it to the window.
// Distances along the track are in track units (1 unit ~ 1 px at the
// player's scale); the road scrolls past the player car, which sits near
// the bottom of the screen.

export const FIELD = { width: 960, height: 540 };

export const TRACK = {
  lapLength: 9000,       // track units per lap
  laps: 3,
  checkpointsPerLap: 4,  // a checkpoint every quarter lap
  roadHalfWidth: 215,    // half the road width at the player's scale
  playerScreenY: 428,    // where the player's car sits on screen
  curveAmp1: 150,        // slow bend of the road centre
  curveAmp2: 64,         // fast bend of the road centre
  curveFreq1: 0.000085,
  curveFreq2: 0.00021,
};

export const CAR = {
  halfLength: 26,        // half the car body length, px at player scale
  halfWidth: 15,         // half the car body width, px at player scale
  topSpeed: 500,         // track units per second, flat out
  boostTopSpeed: 595,    // top speed while the boost is burning
  accel: 300,            // track units per second squared
  brake: 460,
  offRoadDrag: 0.85,     // extra speed lost per second off the road
  steerRate: 1.7,        // lateral road units per second at full lock
  startHull: 3,          // hits the car body takes before it is wrecked
  invulnerableTime: 1.6, // seconds of grace after a crash
  kmhFactor: 0.62,       // track units/s -> km/h shown on the speedometer
};

export const RIVAL = {
  minSpeed: 295,
  speedSpread: 70,       // rivals run minSpeed..minSpeed+spread
  speedPerLap: 14,       // rivals get quicker every lap
  countPerLap: [5, 7, 9],// traffic density grows with the lap
  respawnAheadMin: 1300, // where a passed rival re-enters, ahead of you
  respawnAheadMax: 2800,
  dropBehind: 420,       // a rival this far behind is recycled ahead
  colours: ['#ff4fd8', '#ff9f43', '#b46bff', '#4dff88', '#ffd94d', '#ff5470'],
};

export const SLIPSTREAM = {
  range: 270,            // how far ahead a rival still gives you its wake
  lateral: 0.24,         // max lateral gap (road half-widths) to sit in it
  fillRate: 34,          // boost points per second in the wake
  minToBoost: 25,        // boost points needed to fire the boost
  boostSeconds: 2.6,     // how long one boost burn lasts
  drainRate: 38,         // boost points burned per second while boosting
};

export const SCORE = {
  overtake: 100,         // points for passing a rival
  closeOvertake: 250,    // extra for a door-handle pass
  closeLateral: 0.2,     // lateral gap (road half-widths) that counts as close
  checkpoint: 50,
  lapBonus: 500,
  finishBonus: 1000,
  hullBonus: 250,        // per hull point left at the finish
  multiplierStep: 0.5,   // each close pass raises the chain multiplier
  multiplierMax: 5,
  multiplierWindow: 4,   // seconds without a pass before the chain cools
};

export const COLOURS = {
  night: '#03050d',
  grass: '#061018',
  road: '#0b0f1e',
  roadEdgeLeft: '#2ee6ff',
  roadEdgeRight: '#ff4fd8',
  centreDash: '#ffe74c',
  shoulder: '#ff3b5c',
  player: '#37f4ff',
  playerCore: '#eaffff',
  boostFlame: '#ffae00',
  text: '#d9fbff',
  dim: '#5b7a94',
  danger: '#ff3b5c',
  banner: '#ffe74c',
  panel: 'rgba(4, 10, 24, 0.82)',
};
