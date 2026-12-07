// Driftlight — every tuning number in one place.
// You fly a lighthouse ship, not a warship: the beam is the only tool that
// reveals planets, and lamp oil is the only resource that keeps it lit.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2400, height: 1600 };

export const SHIP = {
  radius: 14,
  thrust: 260, // px/s^2
  maxSpeed: 300,
  drag: 0.55, // per second
  turnRate: 4.2, // beam aim follows the mouse; hull turns toward velocity
  hull: 100,
  oil: 100,
  oilDrainBeam: 0.85, // per second while the beam is on
  oilDrainIdle: 0.12, // per second, always
  beamRange: 520,
  beamHalfAngle: 0.21, // radians, ~24 degrees across
  beamWeakRange: 260, // range when oil is below 25
  landRadius: 46, // distance from a planet centre that counts as docked
  harvestOil: 30,
  harvestCooldown: 1.2,
};

export const HAZARD = {
  asteroidCount: 26,
  asteroidSpeed: [12, 42],
  asteroidRadius: [10, 26],
  hitDamage: 20,
  hitOilLoss: 8,
  wellCount: 3,
  wellRadius: 90,
  wellPull: 170, // px/s^2 toward the centre inside the radius
};

// Six worlds to chart. Names, colours and discovery lines are original.
// `lit` starts false: a world is invisible until the beam finds it.
export const PLANETS = [
  { key: 'vell', name: 'Vell', kind: 'ice world', x: 420, y: 380, r: 52,
    colors: ['#bfe6f2', '#7fb8d8', '#4d8fb5'],
    find: 'Frozen seas under a cracked white shell — Vell keeps its water locked in ice.' },
  { key: 'kess', name: 'Kess', kind: 'dune world', x: 1960, y: 300, r: 58,
    colors: ['#f2d49b', '#d8a75e', '#a8763a'],
    find: 'Endless dunes and one rusted beacon — someone landed on Kess long ago.' },
  { key: 'iola', name: 'Iola', kind: 'ocean world', x: 1850, y: 1180, r: 62,
    colors: ['#8fd4e8', '#3f8fc4', '#1f5f8f'],
    find: 'A whole ocean with no shore — Iola’s storms never stop turning.' },
  { key: 'ruhn', name: 'Ruhn', kind: 'ruin world', x: 620, y: 1250, r: 48,
    colors: ['#c9b8a8', '#8f7d6d', '#5c4f45'],
    find: 'Broken arches in the dust — Ruhn’s builders left in a hurry.' },
  { key: 'tess', name: 'Tess', kind: 'ringed giant', x: 1230, y: 820, r: 84,
    colors: ['#e8c98f', '#c49a5e', '#8f6a35'],
    find: 'A giant wearing a ring of ice — Tess guards the middle of the chart.' },
  { key: 'marr', name: 'Marr', kind: 'ember world', x: 1150, y: 240, r: 46,
    colors: ['#f2a35e', '#d85e2e', '#7a2a12'],
    find: 'Rivers of glow under black rock — Marr is still warm inside.' },
];

export const LOG_CAP = 6; // discovery log lines kept on screen
export const WIN_OIL_BONUS = 0; // victory is the atlas itself, no score chase
