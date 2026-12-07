// Synthesised WebAudio bleeps — no audio files, no network. Everything is
// an oscillator through a gain envelope; mute with M.
export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  discover() {
    // A little rising chime when the beam finds a world.
    this.tone(523.25, 0.22, 'sine', 0.1);
    this.tone(783.99, 0.3, 'sine', 0.09, 0.09);
  }

  harvest() {
    this.tone(392, 0.14, 'triangle', 0.1);
    this.tone(587.33, 0.2, 'triangle', 0.09, 0.07);
  }

  hit() {
    this.tone(110, 0.25, 'sawtooth', 0.12);
    this.tone(82, 0.3, 'square', 0.07, 0.02);
  }

  win() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.4, 'sine', 0.1, i * 0.12));
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
