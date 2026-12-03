// All sound is synthesised with WebAudio oscillators and noise — there are
// no audio files. The context is created lazily on the first user gesture
// (browsers refuse one before that) and every call is a no-op until then,
// so screenshot staging and silent autoplay never touch it. A low engine
// drone runs through the race, its pitch following the speedometer.

export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.engineFilter = null;
  }

  /** Call from a click or key handler; safe to call again and again. */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    this.context = new Ctor();
    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : 0.32;
    this.master.connect(this.context.destination);
    // The engine drone: a sawtooth through a low-pass, pitched by speed.
    this.engineOsc = this.context.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 55;
    this.engineFilter = this.context.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 420;
    this.engineGain = this.context.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(this.engineFilter).connect(this.engineGain).connect(this.master);
    this.engineOsc.start();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
    return this.muted;
  }

  /** Follow the speedometer: 0 is idling, 1 is flat out, 1.2 is boosting. */
  setEngine(ratio, boosting) {
    if (!this.context || !this.engineOsc) return;
    const t = this.context.currentTime;
    const target = 52 + Math.max(0, ratio) * 165 + (boosting ? 55 : 0);
    this.engineOsc.frequency.setTargetAtTime(target, t, 0.06);
    this.engineGain.gain.setTargetAtTime(ratio > 0.03 ? 0.05 + ratio * 0.05 : 0, t, 0.1);
    this.engineFilter.frequency.setTargetAtTime(380 + ratio * 900, t, 0.08);
  }

  /** One oscillator blip: frequency slides from f0 to f1 over `seconds`. */
  blip(f0, f1, seconds, type = 'square', volume = 0.5) {
    if (!this.context || this.muted) return;
    const t = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + seconds);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + seconds);
  }

  /** A short burst of filtered noise, for crashes, boosts and the crowd. */
  noise(seconds, volume = 0.6, cutoff = 1200) {
    if (!this.context || this.muted) return;
    const t = this.context.currentTime;
    const frames = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, frames, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.context.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(this.master);
    source.start(t);
  }

  countBeep(final) {
    this.blip(final ? 880 : 440, final ? 880 : 440, final ? 0.3 : 0.12, 'square', 0.35);
  }
  overtake() { this.blip(740, 1480, 0.14, 'sine', 0.4); }
  closePass() { this.blip(740, 1480, 0.14, 'sine', 0.4); this.blip(1108, 2216, 0.18, 'sine', 0.3); }
  slipstreamTick() { this.blip(1250, 1250, 0.05, 'sine', 0.12); }
  boost() { this.noise(0.7, 0.5, 2600); this.blip(180, 720, 0.5, 'sawtooth', 0.25); }
  checkpoint() { this.blip(660, 660, 0.1, 'triangle', 0.35); this.blip(990, 990, 0.16, 'triangle', 0.35); }
  lap() { this.blip(523, 523, 0.12, 'square', 0.3); this.blip(784, 784, 0.2, 'square', 0.3); }
  crash() { this.noise(0.35, 0.8, 500); this.blip(220, 55, 0.4, 'sawtooth', 0.55); }
  finish() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.blip(f, f, 0.22, 'triangle', 0.4), i * 140);
    });
    this.noise(0.9, 0.25, 3200);
  }
}
