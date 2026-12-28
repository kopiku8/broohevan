// Procedural Web Audio synthesizer for crisp, lightweight SFX with zero external assets

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.engineOsc = null;
    this.engineGain = null;
    this.engineActive = false;
    this.lastStepTime = 0;
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setEnabled(val) {
    this.enabled = !!val;
    if (!this.enabled) this.stopEngine();
  }

  _tone(freqStart, freqEnd, duration, type = 'sine', volume = 0.08, delay = 0) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise(duration, filterFreq = 800, volume = 0.04) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.4;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  playClick() {
    this.unlock();
    this._tone(680, 920, 0.055, 'triangle', 0.045);
  }

  playStep(running = false) {
    const now = performance.now();
    const minInterval = running ? 250 : 390;
    if (now - this.lastStepTime < minInterval) return;
    this.lastStepTime = now;
    this._noise(0.055, running ? 420 : 320, running ? 0.032 : 0.022);
  }

  playJump() {
    this.unlock();
    this._tone(210, 440, 0.14, 'sine', 0.05);
  }

  playLand() {
    this._tone(130, 62, 0.09, 'triangle', 0.045);
  }

  playDoor(opening = true) {
    this.unlock();
    this._tone(opening ? 220 : 280, opening ? 310 : 185, 0.16, 'triangle', 0.045);
  }

  playVault(opening = true) {
    this.unlock();
    this._tone(opening ? 120 : 165, opening ? 78 : 110, 0.45, 'sawtooth', 0.035);
    this._tone(420, opening ? 640 : 300, 0.2, 'triangle', 0.04, 0.08);
  }

  playLock(locked = true) {
    this.unlock();
    if (locked) {
      this._tone(520, 520, 0.06, 'square', 0.028);
      this._tone(380, 380, 0.075, 'square', 0.03, 0.07);
    } else {
      this._tone(380, 380, 0.06, 'square', 0.026);
      this._tone(620, 620, 0.08, 'square', 0.03, 0.07);
    }
  }

  playLight(on = true) {
    this.unlock();
    this._tone(on ? 950 : 620, on ? 1250 : 420, 0.045, 'sine', 0.04);
  }

  playSpawnHouse() {
    this.unlock();
    this._tone(392, 392, 0.18, 'triangle', 0.06, 0);
    this._tone(494, 494, 0.18, 'triangle', 0.06, 0.08);
    this._tone(587, 587, 0.22, 'triangle', 0.06, 0.16);
    this._tone(784, 784, 0.34, 'sine', 0.055, 0.24);
  }

  playSip() {
    this.unlock();
    this._tone(300, 520, 0.14, 'sine', 0.04);
    this._tone(480, 340, 0.1, 'sine', 0.03, 0.13);
  }

  playHorn() {
    this.unlock();
    this._tone(340, 340, 0.22, 'sawtooth', 0.038);
    this._tone(428, 428, 0.22, 'sawtooth', 0.035);
  }

  playDenied() {
    this.unlock();
    this._tone(185, 160, 0.12, 'square', 0.035);
    this._tone(150, 120, 0.15, 'square', 0.035, 0.12);
  }

  updateEngine(speedRatio = 0, isScooter = false) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') {
      this.stopEngine();
      return;
    }
    if (!this.engineActive) {
      this.engineOsc = this.ctx.createOscillator();
      this.engineGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = isScooter ? 420 : 240;
      this.engineOsc.type = isScooter ? 'triangle' : 'sawtooth';
      this.engineOsc.frequency.value = isScooter ? 90 : 54;
      this.engineGain.gain.value = 0.008;
      this.engineOsc.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
      this.engineActive = true;
      this.engineFilter = filter;
    }
    const clamped = Math.min(1.2, Math.abs(speedRatio));
    const baseFreq = isScooter ? 88 : 52;
    const range = isScooter ? 120 : 95;
    this.engineOsc.frequency.setTargetAtTime(baseFreq + clamped * range, this.ctx.currentTime, 0.06);
    this.engineGain.gain.setTargetAtTime(0.011 + clamped * 0.016, this.ctx.currentTime, 0.08);
  }

  stopEngine() {
    if (this.engineOsc) {
      try { this.engineOsc.stop(); this.engineOsc.disconnect(); } catch {}
      this.engineOsc = null;
    }
    if (this.engineGain) {
      try { this.engineGain.disconnect(); } catch {}
      this.engineGain = null;
    }
    this.engineActive = false;
  }
}

export const sound = new SoundEngine();
