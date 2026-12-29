/**
 * Procedural Japanese Web Audio API synthesizer.
 * Zero external audio assets needed — crisp katana steel, taiko drums, and pentatonic chimes.
 */
class SamuraiAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  // Miyako-bushi Japanese scale
  private readonly scale = [293.66, 311.13, 392.0, 440.0, 523.25, 587.33, 622.25, 783.99, 880.0];

  public init(): void {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public playSwish(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.14);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2100, now);
    bp.frequency.exponentialRampToValueAtTime(480, now + 0.13);
    bp.Q.value = 1.6;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(bp).connect(gain).connect(this.ctx.destination);
    src.start(now);
  }

  public playParry(perfect = false): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = perfect ? [1568, 2349, 3136, 4186] : [1318, 1975, 2637];
    freqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + (perfect ? 0.45 : 0.3));
      const g = this.ctx.createGain();
      g.gain.setValueAtTime((perfect ? 0.14 : 0.1) / (idx + 1), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (perfect ? 0.48 : 0.32));
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + (perfect ? 0.5 : 0.34));
    });
  }

  public playSlice(combo = 1): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freq = this.scale[Math.min(Math.max(0, combo - 1), this.scale.length - 1)];
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.5, now + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playPostureBreak(): void {
    if (this.muted || !this.ctx) return;
    this.playTaiko();
    this.playParry(true);
  }

  public playDeathblow(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playTaiko();
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1600, now + 0.04);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.42);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    osc.connect(lp).connect(g).connect(this.ctx.destination);
    osc.start(now + 0.04);
    osc.stop(now + 0.46);
  }

  public playTaiko(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.46);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  public playHurt(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.3);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
  }
}

export const samuraiAudio = new SamuraiAudio();
