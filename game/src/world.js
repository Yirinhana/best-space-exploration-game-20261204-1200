// The chart: stars, six hidden worlds, drifting asteroids and gravity
// wells. Planets are placed by config; everything else is seeded, so a
// screenshot seed rebuilds the same chart.
import { WORLD, PLANETS, HAZARD } from './config.js';
import { mulberry32, range } from './rng.js';

export class World {
  constructor(seed) {
    this.seed = seed;
    const rng = mulberry32(seed);
    // Background stars, three depths for parallax.
    this.stars = [];
    for (let i = 0; i < 420; i++) {
      this.stars.push({
        x: rng() * WORLD.width,
        y: rng() * WORLD.height,
        r: range(rng, 0.6, 2.1),
        depth: 0.3 + rng() * 0.7,
        tw: rng() * Math.PI * 2,
      });
    }
    // Faint nebula blobs for depth.
    this.nebulae = [];
    const nebCols = ['rgba(64,84,160,0.10)', 'rgba(120,70,140,0.09)', 'rgba(40,110,120,0.09)'];
    for (let i = 0; i < 7; i++) {
      this.nebulae.push({
        x: rng() * WORLD.width,
        y: rng() * WORLD.height,
        r: range(rng, 220, 420),
        col: nebCols[i % nebCols.length],
      });
    }
    // Planets: fresh objects so the game can mutate lit/discovered.
    this.planets = PLANETS.map((p) => ({
      ...p,
      lit: 0, // 0 hidden .. 1 fully revealed by the beam
      discovered: false,
      harvested: false,
      pulse: rng() * Math.PI * 2,
    }));
    // Asteroids drift in straight lines and wrap at the chart edge.
    this.asteroids = [];
    for (let i = 0; i < HAZARD.asteroidCount; i++) {
      const a = range(rng, 0, Math.PI * 2);
      const s = range(rng, HAZARD.asteroidSpeed[0], HAZARD.asteroidSpeed[1]);
      this.asteroids.push({
        x: rng() * WORLD.width,
        y: rng() * WORLD.height,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        r: range(rng, HAZARD.asteroidRadius[0], HAZARD.asteroidRadius[1]),
        rot: rng() * Math.PI * 2,
        vr: range(rng, -0.5, 0.5),
        shade: 0.45 + rng() * 0.3,
      });
    }
    // Gravity wells: dark swirls that pull the ship. Their rings are faint
    // until the beam sweeps them, so they read as hidden hazards.
    this.wells = [];
    const wellSpots = [
      { x: 900, y: 600 },
      { x: 1500, y: 950 },
      { x: 700, y: 900 },
    ];
    for (let i = 0; i < HAZARD.wellCount; i++) {
      this.wells.push({ ...wellSpots[i], r: HAZARD.wellRadius, lit: 0 });
    }
  }

  step(dt) {
    for (const a of this.asteroids) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.rot += a.vr * dt;
      if (a.x < -40) a.x = WORLD.width + 40;
      if (a.x > WORLD.width + 40) a.x = -40;
      if (a.y < -40) a.y = WORLD.height + 40;
      if (a.y > WORLD.height + 40) a.y = -40;
    }
    for (const p of this.planets) p.pulse += dt;
  }

  discoveredCount() {
    return this.planets.filter((p) => p.discovered).length;
  }
}
