// All drawing: the ice sheet from above (house, lines, pebble, brush
// trails), granite stones with coloured handles, the aim preview, and
// the scoreboard panel that always shows end, hammer and score.

import { MATCH, SHEET, TEAMS, VIEW, WEIGHT } from './config.js';
import { distToButton } from './physics.js';

export const BUTTONS = [
  { id: 'help', label: 'Help (H)', x: 966, y: 650, w: 88, h: 36 },
  { id: 'restart', label: 'Restart (R)', x: 1062, y: 650, w: 88, h: 36 },
  { id: 'sound', label: 'Sound (M)', x: 1158, y: 650, w: 86, h: 36 },
];

// Deterministic ice pebble so every frame (and screenshot) matches.
const pebble = [];
{
  let seed = 20261229;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 900; i++) {
    pebble.push({
      x: SHEET.left + rand() * (SHEET.right - SHEET.left),
      y: SHEET.top + rand() * (SHEET.bottom - SHEET.top),
      r: 0.8 + rand() * 1.7,
      a: 0.05 + rand() * 0.13,
    });
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSheet(ctx) {
  // Surround: deep rink navy with a soft vignette.
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  bg.addColorStop(0, '#0b1d33');
  bg.addColorStop(1, '#071426');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.fillStyle = '#dceef7';
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FROSTLINE CURLING', 36, 48);
  ctx.font = '500 15px system-ui, sans-serif';
  ctx.fillStyle = '#8fb4cc';
  ctx.fillText('Aurora (you) vs Ember — four ends, hammer throws last', 38, 70);

  // Ice.
  const ice = ctx.createLinearGradient(SHEET.left, SHEET.top, SHEET.right, SHEET.bottom);
  ice.addColorStop(0, '#eef7fb');
  ice.addColorStop(0.55, '#e2f0f7');
  ice.addColorStop(1, '#d4e9f4');
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 18);
  ctx.fillStyle = ice;
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (const p of pebble) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(90,140,175,${p.a})`;
    ctx.fill();
  }
  // Skate scratches.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 26; i++) {
    const y = SHEET.top + 24 + i * 21;
    ctx.beginPath();
    ctx.moveTo(SHEET.left + 30 + (i % 5) * 60, y);
    ctx.lineTo(SHEET.left + 330 + (i % 7) * 70, y + (i % 3) * 4 - 4);
    ctx.stroke();
  }
  ctx.restore();
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 18);
  ctx.strokeStyle = '#5b87a6';
  ctx.lineWidth = 3;
  ctx.stroke();

  // House rings: blue, white, red, white button.
  const rings = [
    [SHEET.houseR, '#2b6cb0'],
    [SHEET.houseR * 0.67, '#f4fafc'],
    [SHEET.houseR * 0.36, '#d64541'],
    [SHEET.houseR * 0.13, '#f4fafc'],
  ];
  for (const [r, colour] of rings) {
    ctx.beginPath();
    ctx.arc(SHEET.houseX, SHEET.houseY, r, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(SHEET.houseX, SHEET.houseY, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#173a52';
  ctx.fill();

  // Lines: centre, tee, hog, back, and the hack.
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(23,58,82,0.35)';
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(SHEET.left + 8, SHEET.centreY);
  ctx.lineTo(SHEET.right - 8, SHEET.centreY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(23,58,82,0.45)';
  ctx.beginPath();
  ctx.moveTo(SHEET.houseX, SHEET.top + 10);
  ctx.lineTo(SHEET.houseX, SHEET.bottom - 10);
  ctx.stroke();
  ctx.strokeStyle = '#d64541';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(SHEET.hogX, SHEET.top + 8);
  ctx.lineTo(SHEET.hogX, SHEET.bottom - 8);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(SHEET.backX, SHEET.top + 8);
  ctx.lineTo(SHEET.backX, SHEET.bottom - 8);
  ctx.stroke();
  ctx.fillStyle = '#173a52';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', SHEET.hogX - 44, SHEET.top + 24);
  ctx.fillText('BACK LINE', SHEET.backX - 48, SHEET.top + 24);
  ctx.fillText('THE HOUSE', SHEET.houseX, SHEET.houseY + SHEET.houseR + 26);
  // Hack footholds.
  ctx.fillStyle = '#33566e';
  roundRect(ctx, SHEET.hackX - 26, SHEET.centreY - 34, 14, 26, 4);
  ctx.fill();
  roundRect(ctx, SHEET.hackX - 26, SHEET.centreY + 8, 14, 26, 4);
  ctx.fill();
  ctx.fillStyle = '#173a52';
  ctx.fillText('HACK', SHEET.hackX - 18, SHEET.centreY + 58);
}

function drawBrushTrail(ctx, stone, sweeping) {
  if (!stone || stone.trail.length < 2) return;
  // The polished path the brushes leave: a pale ribbon along the track.
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [width, style] of [[30, 'rgba(255,255,255,0.35)'], [17, 'rgba(150,205,230,0.4)']]) {
    ctx.beginPath();
    ctx.moveTo(stone.trail[0].x, stone.trail[0].y);
    for (const p of stone.trail) ctx.lineTo(p.x, p.y);
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  // Brush strokes across the ribbon.
  ctx.strokeStyle = 'rgba(70,130,170,0.35)';
  ctx.lineWidth = 2;
  for (let i = 2; i < stone.trail.length; i += 2) {
    const p = stone.trail[i];
    const q = stone.trail[i - 1];
    const dx = p.x - q.x;
    const dy = p.y - q.y;
    const len = Math.hypot(dx, dy) || 1;
    ctx.beginPath();
    ctx.moveTo(p.x - (dy / len) * 13, p.y + (dx / len) * 13);
    ctx.lineTo(p.x + (dy / len) * 13, p.y - (dx / len) * 13);
    ctx.stroke();
  }
  ctx.restore();

  if (sweeping && stone.moving) drawBrush(ctx, stone);
}

// The brush itself, working the ice just ahead of the stone.
function drawBrush(ctx, stone) {
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  const bx = stone.x + ux * 34;
  const by = stone.y + uy * 34;
  const wobble = Math.sin(performance.now() / 45) * 7;
  ctx.save();
  ctx.translate(bx - uy * wobble, by + ux * wobble);
  ctx.rotate(Math.atan2(uy, ux));
  // Handle angling back toward the sweeper.
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-58, -46);
  ctx.stroke();
  // Brush head.
  roundRect(ctx, -7, -24, 14, 48, 6);
  ctx.fillStyle = TEAMS[stone.team].colour;
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,60,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  for (let i = -18; i <= 18; i += 6) {
    ctx.beginPath();
    ctx.moveTo(4, i);
    ctx.lineTo(11, i);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStone(ctx, stone, highlighted) {
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(stone.x + 3, stone.y + 5, SHEET.stoneR, SHEET.stoneR * 0.82, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20,50,80,0.28)';
  ctx.fill();

  const granite = ctx.createRadialGradient(
    stone.x - 5, stone.y - 6, 3, stone.x, stone.y, SHEET.stoneR + 2);
  granite.addColorStop(0, '#c9d4da');
  granite.addColorStop(0.6, '#8fa3ad');
  granite.addColorStop(1, '#5d707c');
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, SHEET.stoneR, 0, Math.PI * 2);
  ctx.fillStyle = granite;
  ctx.fill();
  ctx.strokeStyle = 'rgba(25,45,65,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Coloured top ring and handle, turning with the stone's rotation.
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, SHEET.stoneR * 0.68, 0, Math.PI * 2);
  ctx.fillStyle = team.colour;
  ctx.fill();
  ctx.translate(stone.x, stone.y);
  ctx.rotate(stone.angle);
  roundRect(ctx, -10, -3.5, 20, 7, 3.5);
  ctx.fillStyle = team.dark;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = '#f4fafc';
  ctx.fill();
  ctx.restore();

  if (highlighted) {
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, SHEET.stoneR + 6 + Math.sin(performance.now() / 220) * 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffb703';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function drawAim(ctx, state) {
  const { aim, preview } = state;
  if (!preview) return;
  ctx.save();
  for (let i = 1; i < preview.path.length; i++) {
    const p = preview.path[i];
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5.2 - i * 0.13, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(8,110,100,${Math.max(0.35, 0.95 - i * 0.04)})`;
    ctx.fill();
  }
  const rest = preview.ghost;
  if (!rest.out) {
    ctx.beginPath();
    ctx.arc(rest.x, rest.y, SHEET.stoneR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(10,124,113,0.8)';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // The broom the skip holds as the target.
  const tx = SHEET.hackX + Math.cos(aim.angle) * 560;
  const ty = SHEET.centreY + Math.sin(aim.angle) * 560;
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tx, ty - 30);
  ctx.lineTo(tx, ty + 12);
  ctx.stroke();
  roundRect(ctx, tx - 6, ty + 10, 12, 22, 5);
  ctx.fillStyle = TEAMS[0].colour;
  ctx.fill();
  ctx.restore();
}

function drawPanel(ctx, state) {
  const x = 966;
  roundRect(ctx, x, 84, 278, 552, 16);
  ctx.fillStyle = 'rgba(13,38,63,0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,180,220,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2f9fd';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(`End ${state.end} of ${MATCH.ends}`, x + 20, 124);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = TEAMS[state.hammer].colour;
  ctx.fillText(`Hammer: ${TEAMS[state.hammer].name}`, x + 20, 150);
  ctx.fillStyle = '#8fb4cc';
  ctx.font = '500 13px system-ui, sans-serif';
  ctx.fillText(state.hammer === 0 ? 'You throw the last stone' : 'Ember throws the last stone', x + 20, 170);

  // Score table: one column per end, total at the right.
  const tableY = 196;
  const colW = 34;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = '#8fb4cc';
  ctx.textAlign = 'center';
  for (let e = 0; e < MATCH.ends; e++) ctx.fillText(String(e + 1), x + 92 + e * colW, tableY);
  ctx.fillText('TOT', x + 92 + MATCH.ends * colW + 8, tableY);
  TEAMS.forEach((team, t) => {
    const y = tableY + 30 + t * 34;
    ctx.beginPath();
    ctx.arc(x + 24, y - 6, 9, 0, Math.PI * 2);
    ctx.fillStyle = team.colour;
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f2f9fd';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(team.short, x + 40, y);
    ctx.textAlign = 'center';
    ctx.font = '700 17px system-ui, sans-serif';
    for (let e = 0; e < MATCH.ends; e++) {
      const v = state.scores[t][e];
      ctx.fillStyle = v === null ? '#54748f' : '#f2f9fd';
      ctx.fillText(v === null ? '–' : String(v), x + 92 + e * colW, y);
    }
    ctx.fillStyle = '#ffb703';
    ctx.font = '800 20px system-ui, sans-serif';
    const total = state.scores[t].reduce((sum, v) => sum + (v || 0), 0);
    ctx.fillText(String(total), x + 92 + MATCH.ends * colW + 8, y);
  });

  // Stones still to throw this end.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fb4cc';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('Stones left this end', x + 20, tableY + 108);
  TEAMS.forEach((team, t) => {
    const y = tableY + 128 + t * 24;
    for (let i = 0; i < MATCH.stonesPerEnd; i++) {
      ctx.beginPath();
      ctx.arc(x + 28 + i * 26, y, 9, 0, Math.PI * 2);
      const left = i >= state.thrown[t];
      ctx.fillStyle = left ? team.colour : 'rgba(110,150,180,0.25)';
      ctx.fill();
      if (left && state.turn === t && i === state.thrown[t] && state.phase !== 'over') {
        ctx.strokeStyle = '#ffb703';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
  });

  // Message: whose stone, what call, what just happened.
  const msgY = tableY + 188;
  roundRect(ctx, x + 16, msgY, 246, 104, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fill();
  ctx.fillStyle = '#f2f9fd';
  ctx.font = '800 18px system-ui, sans-serif';
  const messageLines = wrapText(ctx, state.message, x + 30, msgY + 28, 220, 22, 2);
  ctx.fillStyle = '#a9c8dc';
  ctx.font = '500 14px system-ui, sans-serif';
  wrapText(ctx, state.subMessage || '', x + 30, msgY + 34 + messageLines * 22, 220, 18, 2);

  drawWeightMeter(ctx, state, x + 20, msgY + 128);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#54748f';
  ctx.font = '500 12.5px system-ui, sans-serif';
  ctx.fillText('Mouse aim · wheel weight · A/D turn', x + 20, 600);
  ctx.fillText('Click throw · hold SPACE to sweep', x + 20, 620);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = String(text).split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines) return lines;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) {
    ctx.fillText(line, x, y + lines * lineHeight);
    lines++;
  }
  return Math.max(1, lines);
}

// Weight meter with the guard / draw / take-out zones marked, plus the
// turn (curl) the handle will put on the stone.
function drawWeightMeter(ctx, state, x, y) {
  const w = 238;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fb4cc';
  ctx.font = '600 13px system-ui, sans-serif';
  const label = state.phase === 'aim'
    ? `Weight: ${weightName(state.aim.speed)}`
    : 'Weight';
  ctx.fillText(label, x, y);
  const zones = [
    [WEIGHT.min, 262, '#3d7ea6', 'GUARD'],
    [262, 312, '#12b5a5', 'DRAW'],
    [312, WEIGHT.max, '#f2603e', 'TAKE-OUT'],
  ];
  for (const [from, to, colour, name] of zones) {
    const zx = x + ((from - WEIGHT.min) / (WEIGHT.max - WEIGHT.min)) * w;
    const zw = ((to - from) / (WEIGHT.max - WEIGHT.min)) * w;
    roundRect(ctx, zx, y + 10, zw - 2, 16, 4);
    ctx.fillStyle = colour;
    ctx.globalAlpha = state.phase === 'aim' ? 0.95 : 0.4;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0b1d33';
    ctx.font = '800 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    if (zw > 32) ctx.fillText(name, zx + zw / 2, y + 22);
  }
  if (state.phase === 'aim') {
    const px = x + ((state.aim.speed - WEIGHT.min) / (WEIGHT.max - WEIGHT.min)) * w;
    ctx.beginPath();
    ctx.moveTo(px, y + 6);
    ctx.lineTo(px - 6, y - 4);
    ctx.lineTo(px + 6, y - 4);
    ctx.closePath();
    ctx.fillStyle = '#ffb703';
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a9c8dc';
    ctx.font = '600 13px system-ui, sans-serif';
    const turn = state.aim.spin > 0.15 ? 'clock turn ↻ curls down-sheet'
      : state.aim.spin < -0.15 ? 'counter turn ↺ curls up-sheet' : 'no turn — runs straight';
    ctx.fillText(`Turn: ${turn}`, x, y + 48);
  }
}

export function weightName(speed) {
  if (speed < 262) return 'guard';
  if (speed < 296) return 'draw to the button';
  if (speed < 330) return 'firm draw';
  if (speed < 395) return 'hit and stay';
  return 'take-out';
}

function drawButtons(ctx, state) {
  for (const b of BUTTONS) {
    roundRect(ctx, b.x, b.y, b.w, b.h, 9);
    ctx.fillStyle = 'rgba(23,58,82,0.95)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,180,220,0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#dceef7';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const label = b.id === 'sound' ? (state.muted ? 'Muted (M)' : 'Sound (M)') : b.label;
    ctx.fillText(label, b.x + b.w / 2, b.y + 22);
  }
}

function drawOverlay(ctx, state) {
  if (!state.overlay) return;
  ctx.save();
  roundRect(ctx, 76, 150, 560, 420, 20);
  ctx.fillStyle = 'rgba(7,24,42,0.93)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,180,220,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  let y = 206;
  ctx.fillStyle = '#f2f9fd';
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(state.overlay.title, 112, y);
  y += 22;
  ctx.font = '500 17px system-ui, sans-serif';
  ctx.fillStyle = '#c4ddee';
  for (const line of state.overlay.lines) {
    y += 28;
    if (line.startsWith('**')) {
      ctx.font = '800 18px system-ui, sans-serif';
      ctx.fillStyle = '#ffb703';
      ctx.fillText(line.slice(2), 112, y);
      ctx.font = '500 17px system-ui, sans-serif';
      ctx.fillStyle = '#c4ddee';
    } else {
      ctx.fillText(line, 112, y);
    }
  }
  y += 46;
  roundRect(ctx, 112, y, 300, 46, 12);
  ctx.fillStyle = TEAMS[0].colour;
  ctx.fill();
  ctx.fillStyle = '#06231f';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.overlay.button, 262, y + 30);
  state.overlay.buttonRect = { x: 112, y, w: 300, h: 46 };
  ctx.restore();
}

export function render(ctx, state) {
  drawSheet(ctx);
  if (state.phase === 'aim') drawAim(ctx, state);
  drawBrushTrail(ctx, state.activeStone, state.sweeping);
  for (const stone of state.stones) {
    if (!stone.out) drawStone(ctx, stone, state.countingIds.has(stone.id));
  }
  if (state.sweeping && state.activeStone && state.activeStone.moving) {
    ctx.fillStyle = '#b83a1e';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SWEEP!', 400, SHEET.top + 46);
  }
  // Shot-rock readout while stones rest in the house.
  const resting = state.stones.filter((s) => !s.out && !s.moving);
  const inHouse = resting.filter((s) => distToButton(s) <= SHEET.houseR + SHEET.stoneR);
  if (inHouse.length && state.phase !== 'sliding') {
    const best = inHouse.sort((a, b) => distToButton(a) - distToButton(b))[0];
    ctx.fillStyle = 'rgba(11,29,51,0.85)';
    roundRect(ctx, SHEET.houseX - 150, SHEET.bottom - 44, 300, 32, 9);
    ctx.fill();
    ctx.fillStyle = TEAMS[best.team].colour;
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Shot rock: ${TEAMS[best.team].name}`, SHEET.houseX, SHEET.bottom - 23);
  }
  drawPanel(ctx, state);
  drawButtons(ctx, state);
  drawOverlay(ctx, state);
}
