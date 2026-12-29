// Frostline Curling — match flow and input.
// You skip Aurora against Ember's AI over four ends. Mouse aims, the
// wheel (or W/S) sets weight, A/D puts turn on the handle, click or
// SPACE releases — then hold SPACE or the mouse to sweep your stone
// farther and straighter. Hammer throws the last stone of the end.

import { MATCH, SHEET, TEAMS, WEIGHT } from './config.js';
import { anyMoving, createStone, releaseStone, scoreEnd, simulateThrow, stepStones } from './physics.js';
import { chooseShot } from './ai.js';
import { render, BUTTONS, weightName } from './render.js';
import { applyShotPreset } from './shots.js';
import { ensureAudio, playClack, playRelease, playScore, playWhistle, setMuted, setSweeping } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  stones: [],
  end: 1,
  hammer: 1, // Ember starts with hammer; scoring hands it over
  scores: [Array(MATCH.ends).fill(null), Array(MATCH.ends).fill(null)],
  thrown: [0, 0],
  turn: 0,
  phase: 'title', // title | aim | sliding | ai | overlay | over
  aim: { angle: 0, speed: WEIGHT.draw, spin: 0.55 },
  preview: null,
  activeStone: null,
  sweeping: false,
  countingIds: new Set(),
  message: '',
  subMessage: '',
  overlay: null,
  muted: false,
  frozen: false,
};

let mouseDown = false;
let spaceDown = false;
let aiTimer = 0;
let aiPlan = null;
let aiWillSweep = false;
let previewKey = '';

function total(team) {
  return state.scores[team].reduce((sum, v) => sum + (v || 0), 0);
}

function showTitle() {
  state.phase = 'title';
  state.overlay = {
    title: 'Frostline Curling',
    lines: [
      '**You skip Aurora. Ember\'s skip is waiting.',
      'Four ends, eight stones each per end.',
      'Closest stone to the button scores;',
      'the hammer throws last and changes hands.',
      '',
      '**Mouse aim · wheel weight · A/D turn',
      '**Click throw · hold SPACE to sweep',
    ],
    button: 'Step on the ice',
    action: 'start',
  };
  state.message = 'Four ends. Hammer throws last.';
  state.subMessage = 'Draw, guard, take out — and sweep.';
}

function resetMatch() {
  state.scores = [Array(MATCH.ends).fill(null), Array(MATCH.ends).fill(null)];
  state.end = 1;
  state.hammer = 1;
  startEnd();
}

function startEnd() {
  state.stones = [];
  state.thrown = [0, 0];
  state.countingIds = new Set();
  state.activeStone = null;
  state.overlay = null;
  nextTurn();
}

function nextTurn() {
  const totalThrown = state.thrown[0] + state.thrown[1];
  if (totalThrown >= MATCH.stonesPerEnd * 2) return finishEnd();
  // Non-hammer leads, then alternate; hammer's last stone closes the end.
  const first = 1 - state.hammer;
  state.turn = totalThrown % 2 === 0 ? first : state.hammer;
  const stonesLeft = MATCH.stonesPerEnd - state.thrown[state.turn];
  const lastStone = totalThrown === MATCH.stonesPerEnd * 2 - 1;

  if (state.turn === 0) {
    state.phase = 'aim';
    state.aim = { angle: 0, speed: WEIGHT.draw, spin: 0.55 };
    previewKey = '';
    state.message = lastStone ? 'Hammer stone — yours' : `Your stone (${stonesLeft} left)`;
    state.subMessage = 'Mouse aims · wheel weight · A/D turn · click throws';
  } else {
    state.phase = 'ai';
    aiPlan = chooseShot(state.stones, 1, state.thrown[1]);
    aiWillSweep = Math.random() < 0.65;
    aiTimer = 1.15;
    state.message = lastStone ? 'Ember with the hammer' : 'Ember to throw';
    state.subMessage = aiPlan.call;
  }
}

function throwStone(team, angle, speed, spin) {
  const stone = createStone(team, SHEET.hackX, SHEET.centreY);
  state.stones.push(stone);
  state.thrown[team]++;
  releaseStone(stone, angle, speed, spin);
  state.activeStone = stone;
  state.phase = 'sliding';
  state.countingIds = new Set();
  state.message = team === 0 ? `${weightName(speed)} away…` : `Ember throws ${weightName(speed)}…`;
  state.subMessage = team === 0 ? 'Hold SPACE or mouse to SWEEP' : 'Watch the line…';
  playRelease();
}

function resolveThrow() {
  const stone = state.activeStone;
  setSweeping(false);
  state.sweeping = false;
  if (stone && !stone.out && !stone.touched && stone.x < SHEET.hogX) {
    stone.out = true; // never crossed the hog line
    playWhistle();
    state.message = 'Burned — short of the hog line';
    state.subMessage = 'That stone is removed. More weight next time.';
    setTimeout(nextTurn, 1100);
    state.phase = 'overlay';
    return;
  }
  if (stone && stone.out) {
    state.message = 'Through the house and out';
    state.subMessage = 'Too much weight — it never had a chance to curl.';
  }
  nextTurn();
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.scores[0][state.end - 1] = result.team === 0 ? result.points : 0;
  state.scores[1][state.end - 1] = result.team === 1 ? result.points : 0;
  state.countingIds = new Set(result.counting.map((s) => s.id));
  if (result.team !== -1) {
    state.hammer = 1 - result.team; // scorer gives up the hammer
    playScore(result.points);
  }
  const scoreLine = `Aurora ${total(0)} — ${total(1)} Ember`;

  if (state.end >= MATCH.ends) {
    state.phase = 'over';
    const winner = total(0) === total(1) ? -1 : total(0) > total(1) ? 0 : 1;
    state.message = winner === -1 ? 'All square' : `${TEAMS[winner].name} takes the match`;
    state.subMessage = scoreLine;
    state.overlay = {
      title: winner === -1 ? 'Honours even' : `${TEAMS[winner].name} wins ${Math.max(total(0), total(1))}–${Math.min(total(0), total(1))}`,
      lines: [
        `**Final: ${scoreLine}`,
        result.team === -1
          ? 'The last end was blanked — nobody blinked.'
          : `${TEAMS[result.team].name} scored ${result.points} in the last end.`,
        '',
        'Counting stones are ringed in gold.',
      ],
      button: 'Play again',
      action: 'restart',
    };
    return;
  }

  state.phase = 'overlay';
  state.message = result.team === -1
    ? `End ${state.end} blanked`
    : `${TEAMS[result.team].name} scores ${result.points}`;
  state.subMessage = `${scoreLine} · hammer to ${TEAMS[state.hammer].name}`;
  state.overlay = {
    title: result.team === -1 ? `End ${state.end}: blank` : `${TEAMS[result.team].name} scores ${result.points}`,
    lines: [
      `**${scoreLine}`,
      result.team === -1
        ? 'No stone in the house. Hammer stays put.'
        : `${TEAMS[result.team].name}'s counting stones are ringed in gold.`,
      `Hammer next end: ${TEAMS[state.hammer].name}.`,
    ],
    button: `Start end ${state.end + 1}`,
    action: 'next-end',
  };
}

function overlayAction() {
  if (!state.overlay) return;
  const action = state.overlay.action;
  state.overlay = null;
  if (action === 'start' || action === 'restart') resetMatch();
  else if (action === 'next-end') {
    state.end++;
    startEnd();
  } else if (action === 'help') {
    if (state.phase === 'title') showTitle();
  }
}

function showHelp() {
  state.overlay = {
    title: 'How to curl',
    lines: [
      'AIM with the mouse — dots preview the curl.',
      'WEIGHT with wheel or W/S: guard, draw, take-out.',
      'TURN with A/D: the stone bends as it slows.',
      'THROW with click or SPACE.',
      'SWEEP by holding SPACE/mouse while it slides:',
      'the stone runs farther and holds its line.',
      '',
      'Closest to the button scores, one per stone',
      'beating the opponent\'s best. Hammer throws last.',
    ],
    button: 'Back to the ice',
    action: 'help',
  };
}

function update(dt) {
  if (state.frozen) return;

  if (state.phase === 'ai') {
    aiTimer -= dt;
    if (aiTimer <= 0 && aiPlan) {
      // Ember is good, not perfect: a little execution error.
      const angle = aiPlan.angle + (Math.random() - 0.5) * 0.009;
      const speed = aiPlan.speed * (1 + (Math.random() - 0.5) * 0.03);
      throwStone(1, angle, speed, aiPlan.spin);
    }
    return;
  }

  if (state.phase === 'aim') {
    const key = `${state.aim.angle.toFixed(3)}|${state.aim.speed.toFixed(0)}|${state.aim.spin.toFixed(2)}|${state.stones.length}`;
    if (key !== previewKey) {
      previewKey = key;
      state.preview = simulateThrow(state.stones, 0, state.aim.angle, state.aim.speed, state.aim.spin);
    }
    return;
  }

  if (state.phase !== 'sliding') return;

  const stone = state.activeStone;
  const playerSweep = stone && stone.team === 0 && (spaceDown || mouseDown);
  const aiSweep = stone && stone.team === 1 && aiWillSweep && stone.x > 540
    && Math.hypot(stone.vx, stone.vy) < 165;
  state.sweeping = Boolean(stone && stone.moving && (playerSweep || aiSweep));
  setSweeping(state.sweeping);

  const steps = Math.max(1, Math.round(dt / (1 / 240)));
  const sub = dt / steps;
  for (let i = 0; i < steps; i++) {
    const events = stepStones(state.stones, sub, state.sweeping ? stone.id : null);
    for (const e of events) if (e.impact > 24) playClack(e.impact);
  }
  if (!anyMoving(state.stones)) resolveThrow();
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000) * 1.12;
  lastTime = now;
  update(dt);
  render(ctx, state);
  requestAnimationFrame(frame);
}

// ---- Input -----------------------------------------------------------

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

canvas.addEventListener('mousemove', (event) => {
  if (state.phase !== 'aim' || state.overlay) return;
  const pos = canvasPos(event);
  const angle = Math.atan2(pos.y - SHEET.centreY, Math.max(60, pos.x - SHEET.hackX));
  state.aim.angle = Math.max(-0.17, Math.min(0.17, angle));
});

canvas.addEventListener('wheel', (event) => {
  if (state.phase !== 'aim') return;
  event.preventDefault();
  state.aim.speed = clampWeight(state.aim.speed - Math.sign(event.deltaY) * 6);
}, { passive: false });

function clampWeight(speed) {
  return Math.max(WEIGHT.min, Math.min(WEIGHT.max, speed));
}

canvas.addEventListener('mousedown', (event) => {
  ensureAudio();
  mouseDown = true;
  const pos = canvasPos(event);
  if (state.overlay && state.overlay.buttonRect) {
    const r = state.overlay.buttonRect;
    if (pos.x >= r.x && pos.x <= r.x + r.w && pos.y >= r.y && pos.y <= r.y + r.h) {
      overlayAction();
      return;
    }
  }
  for (const b of BUTTONS) {
    if (pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h) {
      if (b.id === 'restart') { state.overlay = null; resetMatch(); }
      if (b.id === 'sound') toggleSound();
      if (b.id === 'help') showHelp();
      return;
    }
  }
  if (state.phase === 'aim' && !state.overlay) {
    throwStone(0, state.aim.angle, state.aim.speed, state.aim.spin);
  }
});
window.addEventListener('mouseup', () => { mouseDown = false; });

function toggleSound() {
  state.muted = !state.muted;
  setMuted(state.muted);
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') event.preventDefault();
  ensureAudio();
  if (event.code === 'Space') {
    if (!spaceDown && state.overlay) overlayAction();
    else if (!spaceDown && state.phase === 'aim') {
      throwStone(0, state.aim.angle, state.aim.speed, state.aim.spin);
    }
    spaceDown = true;
  }
  if (state.phase === 'aim' && !state.overlay) {
    if (event.code === 'KeyW' || event.code === 'ArrowUp') state.aim.speed = clampWeight(state.aim.speed + 5);
    if (event.code === 'KeyS' || event.code === 'ArrowDown') state.aim.speed = clampWeight(state.aim.speed - 5);
    if (event.code === 'KeyA' || event.code === 'ArrowLeft') state.aim.spin = Math.max(-1, state.aim.spin - 0.15);
    if (event.code === 'KeyD' || event.code === 'ArrowRight') state.aim.spin = Math.min(1, state.aim.spin + 0.15);
  }
  if (event.code === 'KeyR') { state.overlay = null; resetMatch(); }
  if (event.code === 'KeyM') toggleSound();
  if (event.code === 'KeyH') showHelp();
  if (event.code === 'Enter' && state.overlay) overlayAction();
});
window.addEventListener('keyup', (event) => {
  if (event.code === 'Space') spaceDown = false;
});

// ---- Boot ------------------------------------------------------------

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  applyShotPreset(state, shot);
  if (state.phase === 'aim') {
    state.preview = simulateThrow(state.stones, 0, state.aim.angle, state.aim.speed, state.aim.spin);
  }
} else {
  // A dressed sheet behind the title so the rink is alive at once.
  state.end = 1;
  state.hammer = 1;
  state.stones = [
    Object.assign(createStone(0, 778, 348), { angle: 0.3 }),
    Object.assign(createStone(1, 820, 392), { angle: 1.2 }),
    Object.assign(createStone(1, 636, 306), { angle: 2.0 }),
    Object.assign(createStone(0, 706, 428), { angle: 0.8 }),
  ];
  state.activeStone = state.stones[0];
  showTitle();
}
requestAnimationFrame(frame);
