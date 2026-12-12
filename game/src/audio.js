// audio.js — small WebAudio chimes drawn from oscillators: a footstep tick, a
// lantern lighting, oil glugging, the gate opening. No audio files, ever.

export class SoundKit {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  wake() {
    if (!this.context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) this.context = new AudioCtor();
    }
    if (this.context && this.context.state === 'suspended') this.context.resume();
  }

  tone(freq, seconds, type = 'sine', gain = 0.08, delay = 0) {
    if (this.muted) return;
    this.wake();
    if (!this.context) return;
    const t0 = this.context.currentTime + delay;
    const osc = this.context.createOscillator();
    const amp = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(amp).connect(this.context.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  step() { this.tone(190, 0.05, 'triangle', 0.025); }
  bump() { this.tone(90, 0.09, 'square', 0.04); }
  chalk() { this.tone(880, 0.06, 'triangle', 0.05); }
  lantern() { this.tone(659, 0.35, 'sine', 0.09); this.tone(988, 0.45, 'sine', 0.07, 0.09); }
  oil() { this.tone(392, 0.18, 'sine', 0.07); this.tone(523, 0.22, 'sine', 0.07, 0.1); }
  pulse() { this.tone(1175, 0.5, 'sine', 0.05); }
  gateOpen() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.08, i * 0.11)); }
  win() { [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.55, 'sine', 0.09, i * 0.14)); }
}
