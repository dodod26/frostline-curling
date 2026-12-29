// Screenshot presets (?shot=1..4): real game states posed mid-end so the
// maker's screenshots show the sheet, house, both teams' stones, a
// brush trail, and end/hammer/score — rendered by the game's own code.

import { SHEET } from './config.js';
import { createStone } from './physics.js';

function placed(team, x, y, angle = 0.4) {
  const stone = createStone(team, x, y);
  stone.angle = angle;
  return stone;
}

// A curving track from the hack to a sliding stone, as sweeping leaves it.
function trackTo(stone, bend) {
  stone.trail = [];
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    stone.trail.push({
      x: SHEET.hackX + (stone.x - SHEET.hackX) * t,
      y: SHEET.centreY + (stone.y - SHEET.centreY) * t + Math.sin(t * Math.PI) * bend,
    });
  }
}

export function applyShotPreset(state, name) {
  state.frozen = true;
  state.overlay = null;

  if (name === '1') {
    // Cover: end 3, Aurora sweeping a draw into a busy house.
    state.end = 3;
    state.hammer = 0;
    state.scores = [[2, 0, null, null], [0, 1, null, null]];
    state.thrown = [6, 6];
    state.turn = 0;
    state.phase = 'sliding';
    state.sweeping = true;
    const active = placed(0, 648, 322, 0.9);
    active.vx = 168;
    active.vy = 14;
    active.moving = true;
    trackTo(active, -26);
    state.stones = [
      placed(0, 776, 346, 0.2), // shot rock, kissing the button
      placed(1, 818, 388, 1.1),
      placed(1, 738, 298, 2.0),
      placed(0, 706, 424, 0.7),
      placed(1, 612, 296, 1.6), // Ember guard
      placed(0, 658, 418, 2.6), // Aurora guard
      active,
    ];
    state.activeStone = active;
    state.message = 'Aurora sweeping the draw';
    state.subMessage = 'Hold SPACE or mouse to sweep: farther, straighter.';
  } else if (name === '2') {
    // Aiming: dotted preview bending around the guard, weight on draw.
    state.end = 2;
    state.hammer = 1;
    state.scores = [[1, null, null, null], [0, null, null, null]];
    state.thrown = [3, 4];
    state.turn = 0;
    state.phase = 'aim';
    state.aim = { angle: -0.1, speed: 288, spin: 1 };
    state.stones = [
      placed(1, 796, 352, 1.2),
      placed(1, 640, 360, 0.5), // centre guard to curl around
      placed(0, 742, 414, 2.2),
      placed(0, 852, 306, 0.9),
    ];
    state.activeStone = state.stones[2];
    trackTo(state.activeStone, 18);
    state.message = 'Your stone — curl around the guard';
    state.subMessage = 'Mouse aims · wheel sets weight · A/D turn · click throws';
  } else if (name === '3') {
    // Take-out weight on its way, brushes down.
    state.end = 4;
    state.hammer = 1;
    state.scores = [[2, 0, 1, null], [0, 2, 0, null]];
    state.thrown = [7, 7];
    state.turn = 0;
    state.phase = 'sliding';
    state.sweeping = true;
    const active = placed(0, 556, 348, 0.3);
    active.vx = 330;
    active.vy = 6;
    active.moving = true;
    trackTo(active, -10);
    state.stones = [
      placed(1, 788, 360, 0.8), // Ember on the button
      placed(1, 826, 322, 1.9),
      placed(0, 736, 408, 2.4),
      placed(0, 668, 286, 0.1),
      active,
    ];
    state.activeStone = active;
    state.message = 'Take-out weight — sweep!';
    state.subMessage = 'Sweeping holds the line on a hit.';
  } else if (name === '4') {
    // Final end scored: counting stones ringed, result overlay up.
    state.end = 4;
    state.hammer = 0;
    state.scores = [[2, 0, 1, 2], [0, 2, 0, 0]];
    state.thrown = [8, 8];
    state.turn = 0;
    state.phase = 'over';
    const a = placed(0, 782, 352, 0.4);
    const b = placed(0, 812, 392, 1.3);
    const c = placed(1, 724, 316, 2.1);
    const d = placed(0, 648, 404, 0.6);
    state.stones = [a, b, c, d, placed(1, 856, 424, 1.7)];
    state.activeStone = a;
    trackTo(a, -20);
    state.countingIds = new Set([a.id, b.id]);
    state.message = 'Aurora scores 2 — match won';
    state.subMessage = 'Counting stones are ringed in gold.';
    state.overlay = {
      title: 'Aurora takes it 5–2',
      lines: [
        '**Final end: Aurora 2, Ember 0',
        'Two Aurora stones beat Ember\'s best,',
        'and the hammer stone never had to save it.',
        '',
        'Draws, guards, take-outs and the sweep',
        'decided it — run it back?',
      ],
      button: 'Play again',
      action: 'restart',
    };
  }
}
