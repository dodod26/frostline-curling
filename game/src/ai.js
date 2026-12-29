// Ember's skip: reads the house, picks a call (draw, guard or take-out),
// then searches angle/weight/turn by simulating throws on the real
// physics and keeping the shot whose resting sheet scores best.

import { ICE, SHEET, WEIGHT } from './config.js';
import { distToButton, scoreEnd, simulateThrow } from './physics.js';

// How good the resting sheet is for `team`: points first, then the race
// for shot rock, then guards standing in front of the house.
export function evaluateSheet(stones, team) {
  const live = stones.filter((s) => !s.out);
  const result = scoreEnd(live);
  let value = 0;
  if (result.team === team) value += result.points * 130;
  if (result.team === 1 - team) value -= result.points * 130;

  const mine = live.filter((s) => s.team === team).map(distToButton).sort((a, b) => a - b);
  const theirs = live.filter((s) => s.team !== team).map(distToButton).sort((a, b) => a - b);
  if (mine.length) value += Math.max(0, 150 - mine[0]) * 0.55;
  if (theirs.length) value -= Math.max(0, 150 - theirs[0]) * 0.55;

  for (const s of live) {
    const guarding = s.x > SHEET.houseX - 260 && s.x < SHEET.houseX - SHEET.houseR
      && Math.abs(s.y - SHEET.centreY) < 95;
    if (guarding) value += s.team === team ? 14 : -14;
  }
  return value;
}

function speedForDistance(distance) {
  return Math.sqrt(2 * ICE.friction * Math.max(40, distance));
}

// Try a fan of angles, weights and turns around a call and return the
// best resting sheet found.
function searchShot(stones, team, baseAngle, baseSpeed, spins, factors = [0.94, 0.98, 1.0, 1.03, 1.08]) {
  let best = null;
  for (const spin of spins) {
    for (let ai = -6; ai <= 6; ai++) {
      const angle = baseAngle + ai * 0.011;
      for (const factor of factors) {
        const speed = Math.min(WEIGHT.max, Math.max(WEIGHT.min, baseSpeed * factor));
        const sim = simulateThrow(stones, team, angle, speed, spin);
        const value = evaluateSheet(sim.stones, team) - (sim.ghost.out ? 60 : 0);
        if (!best || value > best.value) best = { angle, speed, spin, value };
      }
    }
  }
  return best;
}

export function chooseShot(stones, team, thrownByTeam) {
  const live = stones.filter((s) => !s.out);
  const result = scoreEnd(live);
  const opponentBest = live
    .filter((s) => s.team !== team && distToButton(s) <= SHEET.houseR + SHEET.stoneR)
    .sort((a, b) => distToButton(a) - distToButton(b))[0];
  const lateEnd = thrownByTeam >= 5;

  // Take-out: only once the end has shape — late, or the opponent is
  // counting two, or sitting on the button mid-end. Early stones are
  // draws and guards, as in the real game; clearing every shot rock
  // from stone one would empty the house all match.
  const takeoutWorth = opponentBest && result.team !== team
    && (lateEnd || result.points >= 2
      || (thrownByTeam >= 3 && distToButton(opponentBest) < 32));
  if (takeoutWorth) {
    const buried = live.some((s) => s.team !== team
      && s.x < opponentBest.x - 40 && s.x > SHEET.houseX - 280
      && Math.abs(s.y - opponentBest.y) < 34);
    if (!buried || lateEnd) {
      const angle = Math.atan2(opponentBest.y - SHEET.centreY, opponentBest.x - SHEET.hackX);
      const dist = Math.hypot(opponentBest.x - SHEET.hackX, opponentBest.y - SHEET.centreY);
      const shot = searchShot(stones, team, angle, speedForDistance(dist) * 1.34, [-0.35, 0.35]);
      return { ...shot, call: 'Take-out weight — clear the shot rock' };
    }
  }

  // Guard: we hold shot rock, so stand one in front of it.
  if (result.team === team && result.counting.length > 0 && !lateEnd) {
    const shotRock = result.counting[0];
    const targetX = SHEET.houseX - 205;
    const targetY = SHEET.centreY + (shotRock.y - SHEET.centreY) * 0.55;
    const angle = Math.atan2(targetY - SHEET.centreY, targetX - SHEET.hackX);
    const shot = searchShot(stones, team, angle, speedForDistance(targetX - SHEET.hackX) * 1.02, [-0.55, 0.55], [0.95, 0.99, 1.0, 1.02]);
    return { ...shot, call: 'Guard up — protect the shot rock' };
  }

  // Draw: to the button, or tucked behind a guard when one stands.
  const guard = live.find((s) => s.x > SHEET.houseX - 280 && s.x < SHEET.houseX - SHEET.houseR
    && Math.abs(s.y - SHEET.centreY) < 80);
  const targetY = guard ? SHEET.centreY + (guard.y - SHEET.centreY) * 0.7 : SHEET.centreY;
  const angle = Math.atan2(targetY - SHEET.centreY, SHEET.houseX - SHEET.hackX);
  const shot = searchShot(stones, team, angle, WEIGHT.draw, [-0.55, 0.55], [0.94, 0.97, 1.0, 1.02]);
  return { ...shot, call: guard ? 'Draw behind the guard' : 'Draw to the button' };
}
