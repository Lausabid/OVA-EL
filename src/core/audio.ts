// Efectos sonoros y ambiente 100 % sintetizados con Web Audio API (sin archivos externos).
import { settingsStore } from './state';

type Sfx = 'click' | 'ok' | 'bad' | 'step' | 'splash' | 'rope' | 'engine' | 'dock' | 'badge' | 'page' | 'select';

class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  sfxGain!: GainNode;
  ambGain!: GainNode;
  motorGain!: GainNode;
  motorOsc1!: OscillatorNode;
  motorOsc2!: OscillatorNode;
  waterGain!: GainNode;
  birdTimer: number | null = null;
  noiseBuf: AudioBuffer | null = null;
  night = 0;

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.connect(ctx.destination);
    this.sfxGain = ctx.createGain();
    this.sfxGain.connect(this.master);
    this.ambGain = ctx.createGain();
    this.ambGain.connect(this.master);

    // ruido marrón (agua)
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    }
    this.noiseBuf = buf;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 700;
    this.waterGain = ctx.createGain();
    this.waterGain.gain.value = 0.5;
    src.connect(lp).connect(this.waterGain).connect(this.ambGain);
    src.start();

    // brisa
    const src2 = ctx.createBufferSource();
    src2.buffer = buf;
    src2.loop = true;
    src2.playbackRate.value = 1.7;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    bp.Q.value = 0.6;
    const g2 = ctx.createGain();
    g2.gain.value = 0.04;
    src2.connect(bp).connect(g2).connect(this.ambGain);
    src2.start();

    // motor
    this.motorGain = ctx.createGain();
    this.motorGain.gain.value = 0;
    const mf = ctx.createBiquadFilter();
    mf.type = 'lowpass';
    mf.frequency.value = 420;
    this.motorOsc1 = ctx.createOscillator();
    this.motorOsc1.type = 'sawtooth';
    this.motorOsc1.frequency.value = 48;
    this.motorOsc2 = ctx.createOscillator();
    this.motorOsc2.type = 'square';
    this.motorOsc2.frequency.value = 24;
    const mg2 = ctx.createGain();
    mg2.gain.value = 0.5;
    this.motorOsc1.connect(mf);
    this.motorOsc2.connect(mg2).connect(mf);
    mf.connect(this.motorGain).connect(this.master);
    this.motorOsc1.start();
    this.motorOsc2.start();

    this.applySettings();
    this.scheduleBirds();
  }

  applySettings() {
    if (!this.ctx) return;
    const s = settingsStore.get();
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.muted ? 0 : s.master, t, 0.05);
    this.sfxGain.gain.setTargetAtTime(s.sfxVol, t, 0.05);
    this.ambGain.gain.setTargetAtTime(s.ambientVol * 0.6, t, 0.05);
  }

  setNight(n: number) {
    this.night = n;
  }

  setMotor(on: boolean, speed01: number) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const s = settingsStore.get();
    const vol = on ? (0.05 + speed01 * 0.07) * s.sfxVol : 0;
    this.motorGain.gain.setTargetAtTime(vol, t, 0.12);
    this.motorOsc1.frequency.setTargetAtTime(44 + speed01 * 70, t, 0.15);
    this.motorOsc2.frequency.setTargetAtTime(22 + speed01 * 35, t, 0.15);
  }

  setWater(v: number) {
    if (!this.ctx) return;
    this.waterGain.gain.setTargetAtTime(0.35 + v * 0.5, this.ctx.currentTime, 0.2);
  }

  private scheduleBirds() {
    const tick = () => {
      if (this.ctx && !document.hidden && Math.random() < 0.8 - this.night * 0.3) this.chirp();
      this.birdTimer = window.setTimeout(tick, 1800 + Math.random() * 4200);
    };
    tick();
  }

  chirp() {
    const ctx = this.ctx;
    if (!ctx) return;
    const n = 2 + Math.floor(Math.random() * 3);
    const base = 2200 + Math.random() * 1800;
    for (let i = 0; i < n; i++) {
      const t0 = ctx.currentTime + i * 0.13;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(base, t0);
      o.frequency.exponentialRampToValueAtTime(base * 1.5, t0 + 0.07);
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.05, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.11);
      o.connect(g).connect(this.ambGain);
      o.start(t0);
      o.stop(t0 + 0.13);
    }
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, delay = 0, slideTo?: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
    o.connect(g).connect(this.sfxGain);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  private noise(dur: number, freq: number, vol: number, q = 1, type: BiquadFilterType = 'bandpass') {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuf) return;
    const t0 = ctx.currentTime;
    const s = ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    s.playbackRate.value = 2.5;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
    s.connect(f).connect(g).connect(this.sfxGain);
    s.start(t0, Math.random() * 1.5, dur + 0.05);
  }

  sfx(name: Sfx) {
    if (!this.ctx) return;
    switch (name) {
      case 'click':
        this.tone(660, 0.07, 'triangle', 0.12);
        break;
      case 'select':
        this.tone(520, 0.06, 'sine', 0.1);
        break;
      case 'ok':
        this.tone(523, 0.16, 'triangle', 0.16);
        this.tone(659, 0.16, 'triangle', 0.16, 0.1);
        this.tone(784, 0.28, 'triangle', 0.18, 0.2);
        break;
      case 'bad':
        this.tone(220, 0.22, 'sawtooth', 0.08, 0, 160);
        break;
      case 'step':
        this.noise(0.07, 380, 0.35, 1.2);
        break;
      case 'splash':
        this.noise(0.5, 1100, 0.5, 0.5);
        break;
      case 'rope':
        this.noise(0.25, 700, 0.3, 2);
        this.tone(140, 0.12, 'square', 0.04);
        break;
      case 'engine':
        this.tone(60, 0.5, 'sawtooth', 0.1, 0, 110);
        this.noise(0.4, 300, 0.4, 0.7, 'lowpass');
        break;
      case 'dock':
        this.noise(0.3, 250, 0.5, 0.8, 'lowpass');
        this.tone(180, 0.2, 'sine', 0.1);
        break;
      case 'badge':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.16, i * 0.12));
        break;
      case 'page':
        this.noise(0.18, 3000, 0.2, 0.7, 'highpass');
        break;
    }
  }
}

export const audio = new AudioEngine();
settingsStore.subscribe(() => audio.applySettings());
