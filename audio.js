// Web Audio API procedural sound engine — zero external dependencies
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, type = 'sine', duration = 0.12, gainVal = 0.08, endFreq = null, delay = 0) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise(duration = 0.25, gainVal = 0.08, cutoff = 1200) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
  }

  click() {
    this._tone(680, 'triangle', 0.06, 0.06, 980);
  }

  select() {
    this._tone(520, 'sine', 0.07, 0.07, 740);
    this._tone(780, 'sine', 0.09, 0.06, 1040, 0.045);
  }

  cash() {
    this._tone(988, 'triangle', 0.1, 0.08);
    this._tone(1319, 'triangle', 0.22, 0.09, null, 0.07);
  }

  o7() {
    this._tone(440, 'triangle', 0.1, 0.07, 554);
    this._tone(659, 'triangle', 0.18, 0.07, 880, 0.07);
  }

  hit() {
    this._tone(180, 'sawtooth', 0.16, 0.1, 48);
    this._noise(0.14, 0.08, 600);
  }

  explosion() {
    this._tone(110, 'sawtooth', 0.45, 0.12, 28);
    this._noise(0.45, 0.13, 450);
  }

  elevatorDing() {
    this._tone(880, 'sine', 0.35, 0.09);
    this._tone(659, 'sine', 0.55, 0.08, null, 0.22);
  }

  doorSlide() {
    this._noise(0.55, 0.05, 380);
    this._tone(120, 'triangle', 0.5, 0.04, 80);
  }

  laser() {
    this._tone(1280, 'square', 0.06, 0.025, 420);
  }

  superLaser() {
    this._tone(220, 'sawtooth', 0.65, 0.12, 880);
    this._tone(440, 'square', 0.65, 0.07, 1320, 0.05);
    this._noise(0.6, 0.09, 2200);
  }

  pickup() {
    this._tone(660, 'sine', 0.08, 0.06, 990);
    this._tone(990, 'sine', 0.11, 0.06, 1320, 0.05);
  }

  error30k() {
    // Iconic flatline / error buzz
    this._tone(320, 'sawtooth', 0.25, 0.1, 290);
    this._tone(160, 'sawtooth', 0.55, 0.12, 75, 0.22);
    this._tone(980, 'square', 0.18, 0.06, 980, 0.65);
    this._noise(0.35, 0.07, 900);
  }

  siren() {
    this._tone(580, 'sawtooth', 0.25, 0.06, 860);
    this._tone(860, 'sawtooth', 0.25, 0.06, 580, 0.24);
  }

  rockCrack() {
    this._noise(0.28, 0.12, 950);
    this._tone(240, 'triangle', 0.18, 0.09, 90);
    this._tone(880, 'sine', 0.16, 0.07, 1240, 0.12);
  }

  fanfare() {
    const notes = [523, 659, 784, 1047, 784, 1047];
    const times = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
    notes.forEach((n, i) => {
      this._tone(n, 'triangle', i === notes.length - 1 ? 0.55 : 0.16, 0.09, null, times[i]);
    });
  }
}

window.SFX = new SoundEngine();
