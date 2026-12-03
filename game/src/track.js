// The track: one winding ribbon of road, three laps long. The road centre
// wanders with two sine bends, so every stretch of the race looks different
// and corners reward braking early. A car's place on the road is its
// lateral offset in road half-widths (-1 is the left edge, +1 the right),
// so steering, the slipstream and crashes are all measured the same way.
// Checkpoints sit every quarter lap; the finish line is the end of lap 3.

import { TRACK } from './config.js';

export const TOTAL_DISTANCE = TRACK.lapLength * TRACK.laps;

/** Screen x of the road centre at an absolute track distance. */
export function roadCentre(distance) {
  return TRACK.roadHalfWidth * 2.23
    + TRACK.curveAmp1 * Math.sin(distance * TRACK.curveFreq1)
    + TRACK.curveAmp2 * Math.sin(distance * TRACK.curveFreq2 + 1.7);
}

/** 0..1 perspective shrink for something `ahead` units in front of you. */
export function depthScale(ahead) {
  return 1 / (1 + ahead * 0.00095);
}

/** Screen y for something `ahead` units in front of the player's car. */
export function screenY(ahead) {
  return TRACK.playerScreenY - ahead * 0.42;
}

/** Screen x of a car `lateral` half-widths off centre at `ahead` ahead. */
export function screenX(distance, lateral, playerDistance) {
  const ahead = Math.max(0, distance - playerDistance);
  const scale = depthScale(ahead);
  return roadCentre(distance) + lateral * TRACK.roadHalfWidth * scale;
}

/** Which lap (1-based) a distance belongs to, and where inside the lap. */
export function lapOf(distance) {
  const lap = Math.min(TRACK.laps, Math.floor(distance / TRACK.lapLength) + 1);
  return { lap, intoLap: distance - (lap - 1) * TRACK.lapLength };
}

/** Index of the next checkpoint line after `distance` (0-based, global). */
export function nextCheckpoint(distance) {
  const step = TRACK.lapLength / TRACK.checkpointsPerLap;
  return Math.floor(distance / step) + 1;
}

/** Distance of checkpoint number `index` (0-based, global). */
export function checkpointDistance(index) {
  return (index + 1) * (TRACK.lapLength / TRACK.checkpointsPerLap);
}
