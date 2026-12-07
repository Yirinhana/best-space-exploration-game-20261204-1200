// Screenshot staging for Driftlight. The game reads ?shot=<name>&seed=<n>
// and poses itself for a still: the world is seeded, the ship is placed, the
// log is filled in, and one frame renders — so every screenshot is a real
// render of the game's own code, reproducible from its seed.
//
//   ?shot=title    the title screen over the dark chart
//   ?shot=scan     mid-chart: two worlds found, the beam sweeping a third
//   ?shot=harvest  docked on the ruin world, oil just salvaged, a rock close
//   ?shot=atlas    the victory screen with the full atlas
//
// With no ?shot parameter the game plays normally and none of this runs.
import { SHIP } from './config.js';

function setDiscovered(game, keys) {
  for (const p of game.world.planets) {
    if (keys.includes(p.key)) {
      p.lit = 1;
      p.discovered = true;
    }
  }
}

function logFound(game, keys) {
  for (const key of keys) {
    const p = game.world.planets.find((q) => q.key === key);
    if (p) game.logLine(`Found ${p.name} — ${p.kind}. ${p.find}`);
  }
}

// Pose the game for the requested shot. Returns the shot name, or null.
export function stageShot(game) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') || '1') || 1;
  game.reseed(seed);
  const ship = game.ship;

  if (shot === 'title') {
    // Title screen: the ship idles mid-chart, lamp lit, beam sweeping.
    game.phase = 'title';
    ship.x = 1200;
    ship.y = 800;
    ship.beamAngle = -0.6;
    game.render();
    return 'title';
  }

  game.phase = 'playing';
  if (shot === 'scan') {
    // Two worlds charted, the beam halfway across a third. The ship sits
    // low on the chart so no planet label collides with the HUD.
    setDiscovered(game, ['vell', 'marr']);
    logFound(game, ['vell', 'marr']);
    ship.x = 1050;
    ship.y = 950;
    ship.vx = 40;
    ship.vy = -12;
    ship.oil = 64;
    ship.hull = 100;
    const tess = game.world.planets.find((p) => p.key === 'tess');
    tess.lit = 0.62;
    ship.beamAngle = Math.atan2(tess.y - ship.y, tess.x - ship.x);
    game.toast('Sweeping Tess — hold the beam until the world lights up.', 3);
    game.render();
    return 'scan';
  }
  if (shot === 'harvest') {
    // Docked on Ruhn, oil just salvaged; a rock drifts close by.
    setDiscovered(game, ['vell', 'ruhn', 'iola']);
    logFound(game, ['vell', 'ruhn', 'iola']);
    const ruhn = game.world.planets.find((p) => p.key === 'ruhn');
    ruhn.harvested = true;
    ship.x = ruhn.x;
    ship.y = ruhn.y - ruhn.r - 18;
    ship.landed = 'ruhn';
    ship.oil = 82;
    ship.hull = 80;
    ship.beamAngle = -1.1;
    const rock = game.world.asteroids[0];
    rock.x = ruhn.x + 150;
    rock.y = ruhn.y - 60;
    rock.vx = -8;
    rock.vy = 4;
    game.logLine(`Landed on ${ruhn.name} — salvaged +${SHIP.harvestOil} lamp oil.`);
    game.floaters.push({ x: ruhn.x, y: ruhn.y - ruhn.r - 40, text: `+${SHIP.harvestOil} OIL`, t: 0.2, col: '#ffd27a' });
    game.render();
    return 'harvest';
  }
  if (shot === 'atlas') {
    // Victory: every world lit, oil to spare.
    setDiscovered(game, ['vell', 'kess', 'iola', 'ruhn', 'tess', 'marr']);
    logFound(game, ['vell', 'kess', 'iola', 'ruhn', 'tess', 'marr']);
    for (const p of game.world.planets) p.harvested = true;
    ship.x = 900;
    ship.y = 500;
    ship.oil = 47;
    ship.hull = 100;
    ship.beamAngle = -0.9;
    game.phase = 'victory';
    game.render();
    return 'atlas';
  }
  return null;
}
