// The lighthouse ship: thrust physics, the beam that reveals worlds, and
// landing on a lit world to harvest lamp oil.
import { SHIP, WORLD, HAZARD } from './config.js';
import { angleDiff, angleTo, clamp, dist2 } from './rng.js';

export class Ship {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = WORLD.width / 2;
    this.y = WORLD.height / 2 + 260;
    this.vx = 0;
    this.vy = 0;
    this.heading = -Math.PI / 2; // hull faces its motion
    this.beamAngle = -Math.PI / 2; // beam aims at the mouse
    this.hull = SHIP.hull;
    this.oil = SHIP.oil;
    this.beamOn = true;
    this.invuln = 0;
    this.harvestCooldown = 0;
    this.landed = null; // planet key while docked, else null
    this.thrusting = false;
  }

  get beamRange() {
    return this.oil < 25 ? SHIP.beamWeakRange : SHIP.beamRange;
  }

  // Steer with WASD/arrows; the beam follows the mouse. Returns nothing;
  // the Game reads input itself and calls this with the resolved axes.
  step(dt, ax, ay, mouseWorld, beamWanted) {
    this.thrusting = ax !== 0 || ay !== 0;
    if (this.landed) {
      // Docked: the ship sits still on the world.
      this.vx = 0;
      this.vy = 0;
      return;
    }
    const len = Math.hypot(ax, ay) || 1;
    this.vx += (ax / len) * SHIP.thrust * dt;
    this.vy += (ay / len) * SHIP.thrust * dt;
    // Gravity wells pull the ship inside their radius.
    // (Applied by the Game, which knows the wells; kept here as a hook.)
    const drag = Math.exp(-SHIP.drag * dt);
    this.vx *= drag;
    this.vy *= drag;
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > SHIP.maxSpeed) {
      this.vx = (this.vx / speed) * SHIP.maxSpeed;
      this.vy = (this.vy / speed) * SHIP.maxSpeed;
    }
    this.x = clamp(this.x + this.vx * dt, 24, WORLD.width - 24);
    this.y = clamp(this.y + this.vy * dt, 24, WORLD.height - 24);
    if (speed > 12) {
      const want = Math.atan2(this.vy, this.vx);
      this.heading += angleDiff(this.heading, want) * Math.min(1, dt * 8);
    }
    // The beam turns toward the mouse, smoothly.
    const aim = angleTo(this.x, this.y, mouseWorld.x, mouseWorld.y);
    this.beamAngle += angleDiff(this.beamAngle, aim) * Math.min(1, dt * 10);
    this.beamOn = beamWanted && this.oil > 0;
    // Oil burns while the beam is on, and a little even when it is not.
    this.oil -= (this.beamOn ? SHIP.oilDrainBeam : 0 + SHIP.oilDrainIdle) * dt;
    if (this.oil < 0) this.oil = 0;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.harvestCooldown > 0) this.harvestCooldown -= dt;
  }

  // Is a point inside the beam cone? Used to reveal planets and wells.
  inBeam(px, py) {
    if (!this.beamOn) return false;
    const dx = px - this.x;
    const dy = py - this.y;
    const d = Math.hypot(dx, dy);
    if (d > this.beamRange + 40) return false;
    const a = Math.atan2(dy, dx);
    return Math.abs(angleDiff(this.beamAngle, a)) < SHIP.beamHalfAngle + 0.35;
  }

  // Nearest discovered, unharvested planet within landing distance.
  landablePlanet(planets) {
    for (const p of planets) {
      if (!p.discovered || p.harvested) continue;
      if (dist2(this.x, this.y, p.x, p.y) < (p.r + SHIP.landRadius) ** 2) return p;
    }
    return null;
  }

  applyWellPull(wells, dt) {
    if (this.landed) return;
    for (const w of wells) {
      const d2 = dist2(this.x, this.y, w.x, w.y);
      if (d2 < w.r * w.r) {
        const d = Math.sqrt(d2) || 1;
        const pull = HAZARD.wellPull * (1 - d / w.r) * dt;
        this.vx += ((w.x - this.x) / d) * pull;
        this.vy += ((w.y - this.y) / d) * pull;
      }
    }
  }
}
