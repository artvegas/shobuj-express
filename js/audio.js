// Procedural Retro Web Audio Engine for Shobuj Express: Dhaka Dash
// Zero external audio files — 100% synthesized 16-bit arcade SFX & folk-chiptune pulse

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.step = 0;
    this.currentRound = 0;
    this.slowMo = false;
  }

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(val) {
    this.muted = !!val;
    if (this.muted) this.stopMusic();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopMusic();
    }
    return this.muted;
  }

  tone(freq, dur, type = 'square', vol = 0.08, slideTo = null, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  noise(dur, vol = 0.08, highpass = 600, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(highpass, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  playJump() {
    this.tone(210, 0.14, 'square', 0.07, 520);
    this.tone(140, 0.09, 'triangle', 0.06, 260);
  }

  playRampLaunch() {
    this.tone(240, 0.22, 'sawtooth', 0.08, 760);
    this.tone(360, 0.18, 'square', 0.05, 920, 0.05);
  }

  playDuck() {
    this.tone(220, 0.07, 'triangle', 0.05, 115);
  }

  playCoin() {
    this.tone(988, 0.06, 'square', 0.06);
    this.tone(1319, 0.11, 'square', 0.06, null, 0.055);
  }

  playGas() {
    this.tone(440, 0.07, 'square', 0.07);
    this.tone(554, 0.07, 'square', 0.07, null, 0.06);
    this.tone(659, 0.08, 'square', 0.07, null, 0.12);
    this.tone(880, 0.14, 'triangle', 0.08, null, 0.18);
  }

  playCloseShave() {
    this.tone(1046, 0.05, 'triangle', 0.07);
    this.tone(1568, 0.11, 'square', 0.05, 1975, 0.045);
  }

  playBoost() {
    this.noise(0.55, 0.11, 900);
    this.tone(140, 0.45, 'sawtooth', 0.09, 620);
    this.tone(210, 0.35, 'square', 0.05, 840, 0.08);
  }

  playHorn() {
    // Classic South Asian dual-tone CNG brass air-horn ("Pee-Pee-Peee!")
    const notes = [
      { f1: 587, f2: 740, d: 0.11, t: 0 },
      { f1: 587, f2: 740, d: 0.11, t: 0.14 },
      { f1: 659, f2: 830, d: 0.22, t: 0.28 }
    ];
    for (const n of notes) {
      this.tone(n.f1, n.d, 'sawtooth', 0.075, n.f1 * 1.02, n.t);
      this.tone(n.f2, n.d, 'square', 0.055, n.f2 * 1.02, n.t);
    }
  }

  playTeaSlowMo() {
    this.tone(784, 0.16, 'sine', 0.09, 392);
    this.tone(587, 0.24, 'triangle', 0.08, 294, 0.08);
    this.tone(1174, 0.25, 'sine', 0.05, 880, 0.14);
  }

  playSpring() {
    this.tone(190, 0.12, 'triangle', 0.09, 680);
    this.tone(310, 0.16, 'square', 0.07, 980, 0.07);
    this.tone(480, 0.14, 'sine', 0.06, 1180, 0.13);
  }

  playSplash() {
    this.noise(0.18, 0.08, 1200);
    this.tone(170, 0.12, 'triangle', 0.06, 95);
  }

  playSmash() {
    this.noise(0.16, 0.1, 700);
    this.tone(220, 0.11, 'sawtooth', 0.07, 85);
    this.tone(520, 0.08, 'square', 0.05, 760, 0.04);
  }

  playHit() {
    this.noise(0.24, 0.12, 420);
    this.tone(165, 0.22, 'sawtooth', 0.1, 55);
    this.tone(110, 0.25, 'square', 0.08, 45, 0.03);
  }

  playWhistle() {
    this.tone(2450, 0.12, 'sine', 0.07, 2720);
    this.tone(2720, 0.18, 'sine', 0.07, 2380, 0.13);
    this.tone(2550, 0.22, 'sine', 0.06, 2680, 0.33);
  }

  playRoundClear() {
    const seq = [523, 659, 784, 1046, 880, 1046];
    seq.forEach((f, i) => {
      this.tone(f, i === seq.length - 1 ? 0.3 : 0.1, 'square', 0.07, null, i * 0.09);
      this.tone(f * 0.5, 0.12, 'triangle', 0.06, null, i * 0.09);
    });
  }

  playVictory() {
    const seq = [523, 587, 659, 784, 1046, 987, 1046, 1318];
    seq.forEach((f, i) => {
      this.tone(f, i === seq.length - 1 ? 0.45 : 0.12, 'square', 0.075, null, i * 0.1);
      this.tone(f * 0.5, 0.14, 'triangle', 0.065, null, i * 0.1);
    });
  }

  // Upbeat Bengali folk-inspired pentatonic arcade groove per round
  startMusic(roundIndex) {
    this.stopMusic();
    if (this.muted) return;
    this.currentRound = roundIndex;
    this.step = 0;

    // Distinct melodic riffs per round (Dawn -> Bazaar -> River -> Highway -> Neon Dhaka)
    const melodies = [
      [523, 0, 587, 659, 784, 0, 659, 587, 523, 0, 440, 523, 587, 659, 587, 0],
      [587, 659, 784, 0, 880, 784, 659, 587, 659, 0, 523, 587, 784, 659, 587, 440],
      [440, 0, 523, 659, 784, 659, 523, 0, 587, 659, 784, 880, 784, 659, 523, 0],
      [392, 493, 587, 0, 659, 587, 493, 392, 440, 523, 659, 784, 659, 587, 493, 0],
      [659, 784, 988, 0, 880, 784, 659, 587, 659, 784, 1046, 988, 784, 659, 587, 493]
    ];
    const basses = [
      [131, 0, 196, 0, 147, 0, 196, 0],
      [147, 0, 220, 0, 165, 0, 220, 0],
      [110, 0, 165, 0, 131, 0, 196, 0],
      [98, 0, 147, 0, 110, 0, 165, 0],
      [165, 165, 220, 0, 196, 196, 247, 0]
    ];

    const baseTempoMs = Math.max(118, 152 - roundIndex * 7);

    const tick = () => {
      if (this.muted) return;
      const mel = melodies[this.currentRound % melodies.length];
      const bas = basses[this.currentRound % basses.length];
      const note = mel[this.step % mel.length];
      const bass = bas[this.step % bas.length];
      const pitchMult = this.slowMo ? 0.85 : 1.0;

      if (note > 0) {
        this.tone(note * pitchMult, 0.085, 'square', 0.024);
      }
      if (bass > 0) {
        this.tone(bass * pitchMult, 0.11, 'triangle', 0.036);
      }
      // Tabla-like rhythmic percussive tap on offbeats
      if (this.step % 4 === 0) {
        this.tone(105 * pitchMult, 0.06, 'sine', 0.04, 68);
      } else if (this.step % 4 === 2) {
        this.noise(0.035, 0.018, 2200);
      }

      this.step++;
      const nextDelay = this.slowMo ? baseTempoMs * 1.45 : baseTempoMs;
      this.musicTimer = setTimeout(tick, nextDelay);
    };

    this.musicTimer = setTimeout(tick, 120);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

window.SoundEngine = SoundEngine;
