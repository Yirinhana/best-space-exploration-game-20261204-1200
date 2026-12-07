// Driftlight — the game: phases, discovery, landing, hazards, win and loss.
// The loop is a decision about routes: the beam finds worlds, landing on
// them refills the oil that keeps the beam alive, and the atlas is the goal.
import { VIEW, WORLD, SHIP, HAZARD, LOG_CAP } from './config.js';
import { World } from './world.js';
import { Ship } from './ship.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { Renderer } from './render.js';
import { mulberry32, dist2, clamp } from './rng.js';

export class Game {
  constructor(canvas, seed) {
    this.canvas = canvas;
    this.seed = seed ?? Math.floor(Math.random() * 1e9);
    this.input = new Input(canvas);
    this.sound = new Sound();
    this.renderer = new Renderer(canvas, this);
    this.time = 0;
    this.phase = 'title'; // title | playing | paused | victory | gameover
    this.message = ''; // centre toast
    this.messageT = 0;
    this.shake = 0;
    this.log = []; // discovery log: {text, t}
    this.floaters = []; // floating +oil / -hull popups in world space
    this.startRun();
  }

  reseed(seed) {
    this.seed = seed;
    this.startRun();
  }

  startRun() {
    this.world = new World(this.seed);
    this.ship = new Ship();
    this.phase = 'title';
    this.time = 0;
    this.message = '';
    this.messageT = 0;
    this.shake = 0;
    this.log = [];
    this.floaters = [];
    this.logLine('Chart open. Six worlds are out there — the lamp is the only way to see them.');
  }

  logLine(text) {
    this.log.unshift({ text, t: this.time });
    if (this.log.length > LOG_CAP) this.log.length = LOG_CAP;
  }

  toast(text, seconds = 2.4) {
    this.message = text;
    this.messageT = seconds;
  }

  // One fixed step. Input is read here so the autopilot (shots) can drive
  // the same path by writing into game.input first.
  step(dt) {
    this.time += dt;
    if (this.messageT > 0) this.messageT -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.2);
    for (const f of this.floaters) {
      f.t += dt;
      f.y -= 26 * dt;
    }
    this.floaters = this.floaters.filter((f) => f.t < 1.4);

    if (this.phase === 'title') {
      // The chart drifts behind the title; the ship idles at its berth.
      this.world.step(dt);
      if (this.input.wasPressed('Enter') || this.input.wasPressed(' ') || this.input.mouse.down) {
        this.phase = 'playing';
        this.toast('Sweep the beam — hidden worlds only show in lamplight.', 3);
      }
      this.input.endFrame();
      return;
    }
    if (this.phase === 'paused') {
      if (this.input.wasPressed('p') || this.input.wasPressed('P')) this.phase = 'playing';
      this.input.endFrame();
      return;
    }
    if (this.phase === 'victory' || this.phase === 'gameover') {
      this.world.step(dt);
      if (this.input.wasPressed('r') || this.input.wasPressed('R') || this.input.wasPressed('Enter')) {
        this.startRun();
        this.phase = 'playing';
      }
      this.input.endFrame();
      return;
    }

    // --- playing ---
    if (this.input.wasPressed('p') || this.input.wasPressed('P')) {
      this.phase = 'paused';
      this.input.endFrame();
      return;
    }
    if (this.input.wasPressed('m') || this.input.wasPressed('M')) {
      this.sound.toggleMute();
    }
    const k = this.input.keys;
    let ax = 0;
    let ay = 0;
    if (k.has('a') || k.has('ArrowLeft')) ax -= 1;
    if (k.has('d') || k.has('ArrowRight')) ax += 1;
    if (k.has('w') || k.has('ArrowUp')) ay -= 1;
    if (k.has('s') || k.has('ArrowDown')) ay += 1;

    this.world.step(dt);
    this.ship.applyWellPull(this.world.wells, dt);
    this.ship.step(dt, ax, ay, this.input.mouse.inWorld, true);

    // The beam reveals planets and wells over a short sweep.
    for (const p of this.world.planets) {
      if (this.ship.inBeam(p.x, p.y)) {
        p.lit = Math.min(1, p.lit + dt * 1.6);
        if (p.lit >= 1 && !p.discovered) {
          p.discovered = true;
          this.sound.discover();
          this.logLine(`Found ${p.name} — ${p.kind}. ${p.find}`);
          this.toast(`${p.name} charted — land on it (E) to harvest lamp oil.`, 3);
          if (this.world.discoveredCount() >= this.world.planets.length) {
            this.phase = 'victory';
            this.sound.win();
            this.logLine('Atlas complete. Every world on the chart is lit.');
          }
        }
      } else if (!p.discovered) {
        p.lit = Math.max(0, p.lit - dt * 0.25);
      }
    }
    for (const w of this.world.wells) {
      w.lit = this.ship.inBeam(w.x, w.y)
        ? Math.min(1, w.lit + dt * 1.6)
        : Math.max(0, w.lit - dt * 0.3);
    }

    // Landing: E near a discovered world docks and harvests lamp oil.
    const near = this.ship.landablePlanet(this.world.planets);
    if (near && this.input.wasPressed('e') && this.ship.harvestCooldown <= 0) {
      near.harvested = true;
      this.ship.landed = near.key;
      this.ship.oil = Math.min(100, this.ship.oil + SHIP.harvestOil);
      this.ship.harvestCooldown = SHIP.harvestCooldown;
      this.sound.harvest();
      this.logLine(`Landed on ${near.name} — salvaged +${SHIP.harvestOil} lamp oil.`);
      this.floaters.push({ x: near.x, y: near.y - near.r - 40, text: `+${SHIP.harvestOil} OIL`, t: 0, col: '#ffd27a' });
      this.toast(`${near.name} harvested — oil refilled. Keep sweeping.`, 2.4);
    }
    // Any thrust lifts off again.
    if (this.ship.landed && (ax !== 0 || ay !== 0)) this.ship.landed = null;
    if (this.ship.landed) {
      const p = this.world.planets.find((q) => q.key === this.ship.landed);
      if (p) {
        this.ship.x = p.x;
        this.ship.y = p.y - p.r - 18;
      }
    }

    // Asteroid collisions cost hull and oil, with a shake and a sound.
    if (this.ship.invuln <= 0 && !this.ship.landed) {
      for (const a of this.world.asteroids) {
        if (dist2(this.ship.x, this.ship.y, a.x, a.y) < (a.r + SHIP.radius - 2) ** 2) {
          this.ship.hull -= HAZARD.hitDamage;
          this.ship.oil = Math.max(0, this.ship.oil - HAZARD.hitOilLoss);
          this.ship.invuln = 1.2;
          this.shake = 1;
          this.sound.hit();
          this.floaters.push({ x: this.ship.x, y: this.ship.y - 30, text: `-${HAZARD.hitDamage} HULL`, t: 0, col: '#ff7a6e' });
          // Shove the ship clear of the rock.
          const d = Math.hypot(this.ship.x - a.x, this.ship.y - a.y) || 1;
          this.ship.vx += ((this.ship.x - a.x) / d) * 240;
          this.ship.vy += ((this.ship.y - a.y) / d) * 240;
          break;
        }
      }
    }

    // Loss: hull gone, or the lamp out with nothing left to harvest.
    if (this.ship.hull <= 0) {
      this.phase = 'gameover';
      this.logLine('The Driftlight broke apart on the rocks.');
    } else if (this.ship.oil <= 0) {
      const anyLeft = this.world.planets.some((p) => p.discovered && !p.harvested);
      if (!anyLeft) {
        this.phase = 'gameover';
        this.logLine('The lamp went dark — no oil left to burn.');
      } else {
        this.toast('Oil empty — land on a charted world (E) to refuel!', 2);
      }
    }
    this.input.endFrame();
  }

  render() {
    this.renderer.render();
  }

  snapshot() {
    return {
      phase: this.phase,
      time: +this.time.toFixed(1),
      oil: +this.ship.oil.toFixed(1),
      hull: this.ship.hull,
      discovered: this.world.discoveredCount(),
      total: this.world.planets.length,
      log: this.log.length,
      ship: { x: Math.round(this.ship.x), y: Math.round(this.ship.y) },
    };
  }
}
