// Ember Clash — synthesized sound: WebAudio only, no audio files.
// Music is a tiny step sequencer (bass + hats + lead stabs) started on the
// first user gesture; everything is guarded so headless runs stay silent.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicOn = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  unlock() {
    if (this.ensure() && !this.musicOn) this.startMusic();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.5, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* headless: stay silent */ }
  }

  noise(dur, vol = 0.4, lowpass = 1200, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = this.ctx.createGain();
      gain.gain.value = vol;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
    } catch { /* headless: stay silent */ }
  }

  play(name) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'swing': this.noise(0.09, 0.25, 2400); break;
      case 'punch': this.tone(140, 0.1, 'square', 0.5, 60); this.noise(0.08, 0.5, 900); break;
      case 'kick': this.tone(110, 0.14, 'square', 0.55, 45); this.noise(0.12, 0.5, 700); break;
      case 'block': this.tone(520, 0.08, 'triangle', 0.35, 380); this.noise(0.05, 0.25, 3200); break;
      case 'jump': this.tone(280, 0.12, 'sine', 0.25, 560); break;
      case 'special': this.tone(220, 0.3, 'sawtooth', 0.35, 880); this.noise(0.25, 0.25, 1800); break;
      case 'ko': this.tone(90, 0.5, 'sine', 0.8, 30); this.noise(0.45, 0.7, 500); break;
      case 'round': this.tone(440, 0.12, 'square', 0.35); this.tone(660, 0.2, 'square', 0.35, null, 0.12); break;
      case 'fight': this.tone(523, 0.1, 'square', 0.4); this.tone(784, 0.25, 'square', 0.4, null, 0.1); break;
      case 'win': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.4, null, i * 0.13)); break;
      case 'select': this.tone(660, 0.07, 'triangle', 0.35); break;
      case 'hit': this.tone(180, 0.07, 'square', 0.4, 90); break;
      default: break;
    }
  }

  startMusic() {
    if (!this.ctx || this.musicOn) return;
    this.musicOn = true;
    const bass = [55, 0, 55, 0, 65.4, 0, 49, 0, 55, 0, 55, 0, 82.4, 0, 73.4, 0];
    const stepMs = 150;
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.ctx) return;
      const step = this.musicStep % 16;
      const b = bass[step];
      if (b) this.tone(b, 0.16, 'triangle', 0.32);
      if (step % 4 === 2) this.noise(0.03, 0.12, 6000);
      if (step === 0 || step === 10) this.tone(220, 0.1, 'sawtooth', 0.08, 233);
      this.musicStep += 1;
    }, stepMs);
  }

  stopMusic() {
    if (this.musicTimer) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
    this.musicOn = false;
  }
}
