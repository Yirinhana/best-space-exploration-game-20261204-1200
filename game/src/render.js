// Driftlight — all canvas drawing: the dark chart, the beam, the ship, and
// the HUD. Undiscovered worlds are almost invisible until the beam finds
// them; discovered ones get a gold ring and a name.
import { VIEW, WORLD, SHIP } from './config.js';
import { clamp } from './rng.js';

const NAVY = '#070d1d';
const GOLD = '#ffd27a';
const CREAM = '#f2ead8';

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export class Renderer {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.game = game;
    this.cssW = VIEW.width;
    this.cssH = VIEW.height;
    this.dpr = 1;
    this.cam = { x: 0, y: 0, scale: 1, ox: 0, oy: 0 };
  }

  resize(w, h, dpr) {
    this.cssW = w;
    this.cssH = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
  }

  // Camera follows the ship, clamped to the chart.
  computeCamera() {
    const scale = Math.min(this.cssW / VIEW.width, this.cssH / VIEW.height);
    const viewW = this.cssW / scale;
    const viewH = this.cssH / scale;
    const s = this.game.ship;
    const shakeX = this.game.shake > 0 ? (Math.random() - 0.5) * this.game.shake * 10 : 0;
    const shakeY = this.game.shake > 0 ? (Math.random() - 0.5) * this.game.shake * 10 : 0;
    let cx = s.x - viewW / 2 + shakeX;
    let cy = s.y - viewH / 2 + shakeY;
    cx = viewW >= WORLD.width ? (WORLD.width - viewW) / 2 : clamp(cx, 0, WORLD.width - viewW);
    cy = viewH >= WORLD.height ? (WORLD.height - viewH) / 2 : clamp(cy, 0, WORLD.height - viewH);
    this.cam = { x: cx, y: cy, scale, ox: 0, oy: 0 };
    this.game.input.setCamera(this.cam);
    return this.cam;
  }

  render() {
    const ctx = this.ctx;
    const g = this.game;
    const cam = this.computeCamera();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = NAVY;
    ctx.fillRect(0, 0, this.cssW, this.cssH);
    ctx.save();
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-cam.x, -cam.y);
    this.drawChart(ctx, g, cam);
    ctx.restore();
    this.drawHud(ctx, g);
    if (g.phase === 'title') this.drawTitle(ctx, g);
    if (g.phase === 'paused') this.drawPaused(ctx, g);
    if (g.phase === 'victory') this.drawEnd(ctx, g, true);
    if (g.phase === 'gameover') this.drawEnd(ctx, g, false);
  }

  drawChart(ctx, g, cam) {
    const w = g.world;
    const s = g.ship;
    // Nebulae.
    for (const n of w.nebulae) {
      const grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      grad.addColorStop(0, n.col);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Stars with a slow twinkle, parallax by depth.
    const t = g.time;
    for (const st of w.stars) {
      const sx = st.x - cam.x * (1 - st.depth) * 0.12;
      const sy = st.y - cam.y * (1 - st.depth) * 0.12;
      const a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.4 + st.tw));
      ctx.fillStyle = `rgba(220,232,255,${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Gravity wells: a dark swirl, its ring only as bright as the beam made it.
    for (const well of w.wells) {
      const a = 0.12 + well.lit * 0.55;
      ctx.strokeStyle = `rgba(180,120,220,${a.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(well.x, well.y, well.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(180,120,220,${(a * 0.5).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(well.x, well.y, well.r * 0.55, t * 0.7, t * 0.7 + Math.PI * 1.5);
      ctx.stroke();
      ctx.fillStyle = 'rgba(10,6,20,0.85)';
      ctx.beginPath();
      ctx.arc(well.x, well.y, well.r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      if (well.lit > 0.4) {
        ctx.fillStyle = `rgba(200,160,255,${(well.lit * 0.8).toFixed(2)})`;
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('GRAVITY WELL — keep clear', well.x, well.y - well.r - 8);
      }
    }
    // Planets: ghosts until the beam reveals them.
    for (const p of w.planets) {
      this.drawPlanet(ctx, g, p);
    }
    // Asteroids.
    for (const a of w.asteroids) {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.rot);
      ctx.fillStyle = `rgb(${Math.round(120 * a.shade)},${Math.round(116 * a.shade)},${Math.round(110 * a.shade)})`;
      ctx.beginPath();
      const n = 7;
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2;
        const rr = a.r * (0.75 + 0.25 * Math.sin(i * 2.7 + a.rot));
        if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // The beam: a warm cone of light from the lamp mast.
    if (s.beamOn && g.phase !== 'title') this.drawBeam(ctx, s);
    this.drawShip(ctx, g, s);
    // Floating popups (+30 OIL, -20 HULL).
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px sans-serif';
    for (const f of g.floaters) {
      ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
      ctx.fillStyle = f.col;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  drawPlanet(ctx, g, p) {
    const lit = p.lit;
    const discovered = p.discovered;
    // Hidden worlds show only a hairline ghost circle.
    if (!discovered && lit < 0.05) {
      ctx.strokeStyle = 'rgba(150,180,220,0.10)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 7]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      return;
    }
    const alpha = discovered ? 1 : 0.25 + lit * 0.75;
    // Body: layered radial shading.
    const grad = ctx.createRadialGradient(
      p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.1, p.x, p.y, p.r,
    );
    grad.addColorStop(0, p.colors[0]);
    grad.addColorStop(0.55, p.colors[1]);
    grad.addColorStop(1, p.colors[2]);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    // Surface bands for character.
    ctx.globalAlpha = alpha * 0.35;
    ctx.fillStyle = p.colors[2];
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + p.r * 0.25, p.r * 0.9, p.r * 0.22, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - p.r * 0.3, p.r * 0.7, p.r * 0.16, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
    if (p.key === 'tess') {
      // Ringed giant gets a ring.
      ctx.strokeStyle = 'rgba(240,220,170,0.85)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.r * 1.55, p.r * 0.32, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (discovered) {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = GOLD;
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${p.name} · ${p.kind}`, p.x, p.y - p.r - 12);
      if (!p.harvested) {
        ctx.fillStyle = 'rgba(255,210,122,0.9)';
        ctx.font = '12px sans-serif';
        ctx.fillText('press E to land + harvest oil', p.x, p.y + p.r + 20);
      }
    } else {
      // Half-lit: a shimmering edge, no name yet.
      ctx.strokeStyle = `rgba(255,210,122,${(lit * 0.8).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  drawBeam(ctx, s) {
    const range = s.beamRange;
    const a = s.beamAngle;
    const half = 0.21;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createRadialGradient(s.x, s.y, 10, s.x, s.y, range);
    grad.addColorStop(0, 'rgba(255,214,130,0.34)');
    grad.addColorStop(0.6, 'rgba(255,200,110,0.13)');
    grad.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.arc(s.x, s.y, range, a - half, a + half);
    ctx.closePath();
    ctx.fill();
    // A bright core line down the middle of the beam.
    ctx.strokeStyle = 'rgba(255,232,170,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + Math.cos(a) * range * 0.92, s.y + Math.sin(a) * range * 0.92);
    ctx.stroke();
    ctx.restore();
  }

  drawShip(ctx, g, s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    if (s.invuln > 0 && Math.floor(g.time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
    ctx.rotate(s.heading + Math.PI / 2);
    // Hull: a small lighthouse vessel, dark steel with a warm lamp.
    ctx.fillStyle = '#2c3550';
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(11, 8);
    ctx.lineTo(7, 14);
    ctx.lineTo(-7, 14);
    ctx.lineTo(-11, 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8fa3c8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Lamp mast at the bow.
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(0, -20, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,210,122,0.35)';
    ctx.beginPath();
    ctx.arc(0, -20, 11, 0, Math.PI * 2);
    ctx.fill();
    // Engine glow while thrusting.
    if (s.thrusting && !s.landed) {
      ctx.fillStyle = 'rgba(120,190,255,0.85)';
      ctx.beginPath();
      ctx.moveTo(-5, 14);
      ctx.lineTo(0, 14 + 10 + Math.random() * 8);
      ctx.lineTo(5, 14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // Docked marker.
    if (s.landed) {
      ctx.fillStyle = 'rgba(255,210,122,0.9)';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DOCKED — thrust to lift off', s.x, s.y - 34);
    }
  }

  drawHud(ctx, g) {
    const s = g.ship;
    const w = g.world;
    if (g.phase === 'title' || g.phase === 'victory' || g.phase === 'gameover') return;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    // Top-left: oil and hull.
    this.panel(ctx, 14, 12, 250, 76);
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 13px sans-serif';
    const oilCol = s.oil < 25 ? '#ff7a6e' : GOLD;
    ctx.fillStyle = oilCol;
    ctx.fillText(`LAMP OIL  ${Math.ceil(s.oil)}`, 26, 34);
    this.bar(ctx, 26, 42, 226, 9, s.oil / 100, oilCol);
    ctx.fillStyle = '#9fd8ff';
    ctx.fillText(`HULL  ${Math.max(0, Math.ceil(s.hull))}`, 26, 68);
    this.bar(ctx, 26, 74, 226, 9, Math.max(0, s.hull) / 100, '#9fd8ff');
    // Top-centre: the atlas — six chips, gold when charted.
    const found = w.discoveredCount();
    const total = w.planets.length;
    const atlasW = 400;
    this.panel(ctx, (this.cssW - atlasW) / 2, 12, atlasW, 64);
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`ATLAS  ${found}/${total}`, this.cssW / 2, 34);
    ctx.font = '12px sans-serif';
    let cx = (this.cssW - atlasW) / 2 + 30;
    for (const p of w.planets) {
      ctx.fillStyle = p.discovered ? GOLD : 'rgba(160,170,200,0.55)';
      ctx.fillText(p.discovered ? p.name : '?', cx, 60);
      cx += (atlasW - 40) / total;
    }
    // Right: the discovery log. Measure the wrapped lines first so the
    // panel is exactly as tall as the text it holds.
    const logW = 300;
    ctx.font = '12px sans-serif';
    const logLines = g.log.map((entry) => wrapText(ctx, entry.text, logW - 24).slice(0, 2));
    const logH = 42 + logLines.reduce((sum, lines) => sum + lines.length * 15 + 4, 0);
    this.panel(ctx, this.cssW - logW - 14, 12, logW, Math.max(90, logH));
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('DISCOVERY LOG', this.cssW - logW - 2, 34);
    ctx.font = '12px sans-serif';
    let ly = 54;
    for (let i = 0; i < g.log.length; i++) {
      for (const ln of logLines[i]) {
        ctx.fillStyle = 'rgba(230,235,245,0.92)';
        ctx.fillText(ln, this.cssW - logW - 2, ly);
        ly += 15;
      }
      ly += 4;
    }
    // Bottom-left: controls. Bottom-centre: the next job.
    ctx.fillStyle = 'rgba(220,228,245,0.75)';
    ctx.font = '12px sans-serif';
    ctx.fillText('WASD fly · mouse aims the lamp · E land + harvest · P pause · M mute · R restart', 16, this.cssH - 14);
    const next = this.nextTask(g);
    ctx.textAlign = 'center';
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(next, this.cssW / 2, this.cssH - 14);
    // Centre toast.
    if (g.messageT > 0 && g.message) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = 'rgba(7,13,29,0.72)';
      const tw = ctx.measureText(g.message).width + 28;
      ctx.fillRect((this.cssW - tw) / 2, this.cssH - 92, tw, 30);
      ctx.fillStyle = CREAM;
      ctx.fillText(g.message, this.cssW / 2, this.cssH - 71);
    }
    // Low-oil warning.
    if (s.oil < 25 && s.oil > 0 && g.phase === 'playing' && Math.floor(g.time * 2) % 2 === 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff7a6e';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('OIL LOW — land on a charted world to refuel', this.cssW / 2, 108);
    }
  }

  nextTask(g) {
    const w = g.world;
    const found = w.discoveredCount();
    if (found === 0) return 'NEXT: sweep the lamp across the dark chart';
    if (found < w.planets.length) {
      const unharvested = w.planets.find((p) => p.discovered && !p.harvested);
      if (unharvested) return `NEXT: land on ${unharvested.name} (E) — then keep sweeping`;
      return 'NEXT: sweep the lamp — worlds remain hidden';
    }
    return 'ATLAS COMPLETE';
  }

  panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(10,18,36,0.72)';
    ctx.strokeStyle = 'rgba(140,160,200,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();
  }

  bar(ctx, x, y, w, h, frac, col) {
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  }

  drawTitle(ctx, g) {
    ctx.fillStyle = 'rgba(4,8,18,0.55)';
    ctx.fillRect(0, 0, this.cssW, this.cssH);
    ctx.textAlign = 'center';
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('DRIFTLIGHT', this.cssW / 2, 210);
    ctx.fillStyle = CREAM;
    ctx.font = '20px Georgia, serif';
    ctx.fillText('a lighthouse ship in a dead chart', this.cssW / 2, 248);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = 'rgba(230,235,245,0.92)';
    const lines = [
      'Six worlds hide in the dark. Your lamp is the only thing that can find them.',
      'Sweep the beam to reveal a world, land on it (E) to harvest lamp oil,',
      'and chart the whole atlas before the lamp burns out. Rocks hurt. Wells pull.',
    ];
    lines.forEach((ln, i) => ctx.fillText(ln, this.cssW / 2, 300 + i * 24));
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 18px sans-serif';
    if (Math.floor(g.time * 1.6) % 2 === 0) {
      ctx.fillText('press ENTER or click to set sail', this.cssW / 2, 420);
    }
    ctx.fillStyle = 'rgba(220,228,245,0.75)';
    ctx.font = '13px sans-serif';
    ctx.fillText('WASD fly · mouse aims the lamp · E land + harvest · P pause · M mute', this.cssW / 2, 470);
  }

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(4,8,18,0.6)';
    ctx.fillRect(0, 0, this.cssW, this.cssH);
    ctx.textAlign = 'center';
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText('BECALMED', this.cssW / 2, this.cssH / 2 - 10);
    ctx.font = '16px sans-serif';
    ctx.fillText('press P to keep sailing', this.cssW / 2, this.cssH / 2 + 26);
  }

  drawEnd(ctx, g, won) {
    ctx.fillStyle = 'rgba(4,8,18,0.66)';
    ctx.fillRect(0, 0, this.cssW, this.cssH);
    ctx.textAlign = 'center';
    if (won) {
      ctx.fillStyle = GOLD;
      ctx.font = 'bold 52px Georgia, serif';
      ctx.fillText('ATLAS COMPLETE', this.cssW / 2, 180);
      ctx.fillStyle = CREAM;
      ctx.font = '18px Georgia, serif';
      ctx.fillText('Every world on the chart is lit. The Driftlight sails home.', this.cssW / 2, 218);
      ctx.font = '15px sans-serif';
      const names = g.world.planets.map((p) => p.name).join('  ·  ');
      ctx.fillText(names, this.cssW / 2, 258);
      ctx.fillStyle = GOLD;
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(`Lamp oil remaining: ${Math.ceil(g.ship.oil)}`, this.cssW / 2, 292);
    } else {
      ctx.fillStyle = '#ff7a6e';
      ctx.font = 'bold 52px Georgia, serif';
      ctx.fillText(g.ship.hull <= 0 ? 'THE DRIFTLIGHT IS LOST' : 'THE LAMP WENT DARK', this.cssW / 2, 180);
      ctx.fillStyle = CREAM;
      ctx.font = '18px Georgia, serif';
      ctx.fillText(
        `Charted ${g.world.discoveredCount()} of ${g.world.planets.length} worlds before the end.`,
        this.cssW / 2, 218,
      );
    }
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 17px sans-serif';
    if (Math.floor(g.time * 1.6) % 2 === 0) {
      ctx.fillText('press R to sail again', this.cssW / 2, 340);
    }
  }
}
