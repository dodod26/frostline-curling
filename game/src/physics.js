// Stone physics: sliding with friction, curl from the turn put on the
// handle, sweeping that eases friction and holds the line, and elastic
// stone-on-stone collisions. Pure functions over plain stone objects so
// the same code drives the game, the aim preview, the AI's shot search
// and headless playtests.

import { ICE, SHEET } from './config.js';

let nextStoneId = 1;

export function createStone(team, x, y) {
  return {
    id: nextStoneId++,
    team,
    x,
    y,
    vx: 0,
    vy: 0,
    spin: 0, // -1 (counter turn) .. 1 (clock turn)
    angle: 0, // handle orientation, for rendering
    moving: false,
    out: false,
    touched: false, // has made contact this throw (hog-line rule)
    trail: [], // recent positions, drawn as the stone's track
  };
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function releaseStone(stone, angle, speed, spin) {
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin;
  stone.moving = true;
  stone.touched = false;
  stone.trail = [{ x: stone.x, y: stone.y }];
}

// Advance every live stone by dt seconds. `sweepingId` is the stone being
// brushed right now (or null). Returns collision events for sound/feel:
// [{ a, b, impact }] with impact the closing speed along the contact.
export function stepStones(stones, dt, sweepingId = null) {
  const events = [];
  const live = stones.filter((s) => !s.out);

  for (const s of live) {
    if (!s.moving) continue;
    const speed = stoneSpeed(s);
    if (speed <= ICE.stopSpeed) {
      s.vx = 0;
      s.vy = 0;
      s.moving = false;
      continue;
    }
    const swept = s.id === sweepingId;
    const ux = s.vx / speed;
    const uy = s.vy / speed;

    // Curl: the turn bites harder as the stone slows, which is why a
    // draw bends late. Sweeping holds the line straighter.
    const bite = Math.min(1, Math.max(0.22, 1.18 - speed / 430));
    const curlAccel = s.spin * ICE.curl * bite * (swept ? 0.6 : 1);
    // Right-hand perpendicular in screen space.
    s.vx += -uy * curlAccel * dt;
    s.vy += ux * curlAccel * dt;

    // Friction along the direction of travel.
    const friction = swept ? ICE.sweptFriction : ICE.friction;
    const slowed = Math.max(0, speed - friction * dt);
    const scale = slowed / stoneSpeed(s);
    s.vx *= scale;
    s.vy *= scale;

    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt * 1.6;
    if (s.trail.length === 0 || Math.hypot(s.x - s.trail[s.trail.length - 1].x, s.y - s.trail[s.trail.length - 1].y) > 9) {
      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > 90) s.trail.shift();
    }

    // Out of play: across a sideline or through the back of the house.
    if (s.y < SHEET.top + 4 || s.y > SHEET.bottom - 4 || s.x > SHEET.backX + SHEET.stoneR) {
      s.out = true;
      s.moving = false;
      s.vx = 0;
      s.vy = 0;
    }
  }

  // Stone-on-stone: equal masses, near-elastic, with a whisper of the
  // striker's turn passed on.
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i];
      const b = live[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = SHEET.stoneR * 2;
      if (dist === 0 || dist >= minDist) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = (minDist - dist) / 2;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;

      const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (closing <= 0) continue;
      const impulse = ((1 + ICE.restitution) / 2) * closing;
      a.vx -= impulse * nx;
      a.vy -= impulse * ny;
      b.vx += impulse * nx;
      b.vy += impulse * ny;
      a.moving = stoneSpeed(a) > ICE.stopSpeed;
      b.moving = true;
      a.touched = true;
      b.touched = true;
      b.spin += a.spin * 0.18;
      events.push({ a, b, impact: closing });
    }
  }
  return events;
}

export function anyMoving(stones) {
  return stones.some((s) => s.moving && !s.out);
}

// Simulate one throw on a cloned sheet until everything rests. Used for
// the aim preview dots and the AI's search; never touches live stones.
export function simulateThrow(stones, thrower, angle, speed, spin, maxSeconds = 14) {
  const clones = stones.filter((s) => !s.out).map((s) => ({ ...s, trail: [] }));
  const ghost = createStone(thrower, SHEET.hackX, SHEET.centreY);
  ghost.id = -1;
  releaseStone(ghost, angle, speed, spin);
  const all = [...clones, ghost];
  const path = [{ x: ghost.x, y: ghost.y }];
  const dt = 1 / 120;
  let t = 0;
  while (t < maxSeconds && anyMoving(all)) {
    stepStones(all, dt, null);
    t += dt;
    const last = path[path.length - 1];
    if (Math.hypot(ghost.x - last.x, ghost.y - last.y) > 26) path.push({ x: ghost.x, y: ghost.y });
  }
  return { path, ghost, stones: all };
}

// Distance from a stone's centre to the button.
export function distToButton(stone) {
  return Math.hypot(stone.x - SHEET.houseX, stone.y - SHEET.houseY);
}

// End scoring: the team with the closest stone scores one for each of
// its stones in the house that beats the opponent's best.
export function scoreEnd(stones) {
  const inHouse = stones
    .filter((s) => !s.out && distToButton(s) <= SHEET.houseR + SHEET.stoneR)
    .sort((a, b) => distToButton(a) - distToButton(b));
  if (inHouse.length === 0) return { team: -1, points: 0, counting: [] };
  const winner = inHouse[0].team;
  const counting = [];
  for (const s of inHouse) {
    if (s.team !== winner) break;
    counting.push(s);
  }
  return { team: winner, points: counting.length, counting };
}
