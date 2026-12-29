// Frostline Curling — sheet geometry, teams and match shape.
// The sheet runs left (hack) to right (house) so the whole end, the
// brush trail and the scoreboard read at a glance on a desktop screen.

export const VIEW = { width: 1280, height: 720 };

export const SHEET = {
  left: 36,
  right: 946,
  top: 84,
  bottom: 636,
  hackX: 128, // where every stone is released
  hogX: 596, // a stone that stops short of this line is removed
  backX: 928, // beyond this line a stone is out of play
  centreY: 360,
  houseX: 788,
  houseY: 360,
  houseR: 122, // outer (12-foot) ring
  stoneR: 15,
};

export const TEAMS = [
  { id: 0, name: 'Aurora', short: 'AUR', colour: '#12b5a5', dark: '#0a7c71', handle: '#0e9488' },
  { id: 1, name: 'Ember', short: 'EMB', colour: '#f2603e', dark: '#b83a1e', handle: '#e04a26' },
];

export const MATCH = {
  ends: 4,
  stonesPerEnd: 8, // per team, thrown alternately; hammer throws last
};

// Ice physics, in pixels and seconds. Friction is a steady deceleration,
// so the release speed for a draw to the button is sqrt(2 * a * d).
export const ICE = {
  friction: 62, // px/s^2 on unswept ice
  sweptFriction: 47, // sweeping polishes the path: the stone runs farther
  curl: 13.5, // peak sideways acceleration from a full turn, px/s^2
  restitution: 0.94, // stone-on-stone, granite on granite
  stopSpeed: 7,
};

// Release-speed range the weight meter covers: a soft guard at the low
// end, a firm take-out at the top.
export const WEIGHT = { min: 220, max: 470, draw: 288 };
