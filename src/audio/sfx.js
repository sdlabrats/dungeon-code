// @ts-check

/**
 * Lightweight Web Audio API sound effects for dungeon actions (no external audio files needed).
 */

class SoundEffects {
  constructor() {
    this.muted = false;
    /** @type {AudioContext | null} */
    this.ctx = null;
  }

  /** @param {boolean} muted */
  setMuted(muted) {
    this.muted = muted;
  }

  /** @returns {AudioContext | null} */
  getContext() {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * @param {number} freq
   * @param {number} duration
   * @param {OscillatorType} type
   * @param {number} [gainVal]
   * @param {number} [endFreq]
   */
  tone(freq, duration, type = 'triangle', gainVal = 0.08, endFreq = freq) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  step() {
    this.tone(110, 0.06, 'triangle', 0.05, 75);
  }

  coin() {
    this.tone(880, 0.09, 'sine', 0.08, 1320);
    setTimeout(() => this.tone(1320, 0.14, 'sine', 0.07, 1760), 60);
  }

  sword() {
    this.tone(240, 0.11, 'sawtooth', 0.08, 90);
  }

  unlock() {
    this.tone(330, 0.1, 'triangle', 0.08, 440);
    setTimeout(() => this.tone(523, 0.16, 'triangle', 0.08, 659), 80);
  }

  hit() {
    this.tone(130, 0.18, 'sawtooth', 0.1, 55);
  }

  error() {
    this.tone(165, 0.18, 'square', 0.06, 110);
  }

  win() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      setTimeout(() => this.tone(n, 0.22, 'triangle', 0.09, n), idx * 95);
    });
  }
}

export const sfx = new SoundEffects();
