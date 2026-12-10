// Authentic Bangladesh CNG Simulator Web Audio Engine
// 2-stroke CNG engine RPM sputter, CNG brass horn, oncoming Express Coach Bus Doppler air-horn, rain & crashes

class SimAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineSub = null;
    this.engineGain = null;
    this.running = false;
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

  startEngine() {
    if (this.muted) return;
    this.init();
    if (!this.ctx || this.running) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    sub.type = 'triangle';
    osc.frequency.setValueAtTime(52, now);
    sub.frequency.setValueAtTime(26, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, now);

    gain.gain.setValueAtTime(0.032, now);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    sub.start(now);

    this.engineOsc = osc;
    this.engineSub = sub;
    this.engineGain = gain;
    this.running = true;
  }

  updateEngine(speedRatio, onMud, boosting) {
    if (!this.running || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const baseFreq = 46 + speedRatio * 92 + (boosting ? 34 : 0);
    const sputter = Math.sin(now * 38) * (onMud ? 6 : 2.2);
    this.engineOsc.frequency.setTargetAtTime(baseFreq + sputter, now, 0.05);
    this.engineSub.frequency.setTargetAtTime((baseFreq + sputter) * 0.5, now, 0.05);
    const vol = 0.022 + speedRatio * 0.024 + (boosting ? 0.016 : 0);
    this.engineGain.gain.setTargetAtTime(vol, now, 0.06);
  }

  stopEngine() {
    if (!this.running) return;
    try {
      this.engineOsc.stop();
      this.engineSub.stop();
    } catch (_) {}
    this.engineOsc = null;
    this.engineSub = null;
    this.engineGain = null;
    this.running = false;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopEngine();
    return this.muted;
  }

  tone(freq, dur, type = 'sawtooth', vol = 0.07, slideTo = null, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(25, slideTo), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  noise(dur, vol = 0.09, freq = 600, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(freq, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  // Iconic Bangladeshi CNG twin-tone brass horn ("Pee-Pee!")
  playCNGHorn() {
    this.tone(587, 0.12, 'sawtooth', 0.065, 595, 0);
    this.tone(740, 0.12, 'square', 0.045, 748, 0);
    this.tone(587, 0.22, 'sawtooth', 0.07, 580, 0.15);
    this.tone(740, 0.22, 'square', 0.05, 732, 0.15);
  }

  // Terrifying loud Bangladesh Express Coach Bus multi-tone Doppler air-horn!
  playBusHorn() {
    this.tone(245, 0.55, 'sawtooth', 0.09, 210, 0);
    this.tone(310, 0.55, 'sawtooth', 0.08, 268, 0);
    this.tone(392, 0.55, 'square', 0.045, 340, 0);
  }

  // Doppler wind whoosh on close pass past a fast coach bus!
  playClosePass() {
    this.noise(0.32, 0.12, 950);
    this.tone(660, 0.12, 'triangle', 0.055, 880, 0.05);
  }

  playFlash() {
    this.tone(1100, 0.04, 'sine', 0.04, 700);
  }

  playNitro() {
    this.noise(0.55, 0.10, 1100);
    this.tone(120, 0.45, 'sawtooth', 0.075, 420);
  }

  playCrash() {
    this.noise(0.36, 0.15, 380);
    this.tone(140, 0.30, 'sawtooth', 0.11, 42);
    this.tone(95, 0.32, 'square', 0.08, 36, 0.03);
  }

  playVictory() {
    [440, 554, 659, 880, 1108].forEach((f, i) => {
      this.tone(f, i === 4 ? 0.45 : 0.12, 'triangle', 0.08, null, i * 0.1);
    });
  }
}

window.SimAudio = SimAudio;
