import { SaveManager } from '../../systems/SaveManager';

const FREQUENCIES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

/** Tiny Web Audio xylophone/drum synth; no external audio assets. */
export class MusicSynth {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;

  note(index: number): void {
    const ctx = this.ensure();
    if (!ctx || !this.master) {
      return;
    }
    const frequency = FREQUENCIES[index % FREQUENCIES.length];
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.48);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.52);
  }

  drum(): void {
    const ctx = this.ensure();
    if (!ctx || !this.master) {
      return;
    }
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(110, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(62, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.22);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.24);
  }

  tambourine(): void {
    const ctx = this.ensure();
    if (!ctx || !this.master || !this.noise) {
      return;
    }
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 3200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start();
    source.stop(ctx.currentTime + 0.2);
  }

  close(): void {
    void this.context?.close();
    this.context = null;
    this.master = null;
    this.noise = null;
  }

  private ensure(): AudioContext | null {
    if (!SaveManager.getSettings().sfx) {
      return null;
    }
    if (!this.context) {
      try {
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.gain.value = 0.55;
        this.master.connect(this.context.destination);
        this.noise = this.createNoise(this.context);
      } catch {
        return null;
      }
    }
    if (this.context.state === 'suspended') {
      void this.context.resume();
    }
    return this.context;
  }

  private createNoise(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) {
      data[index] = Math.random() * 2 - 1;
    }
    return buffer;
  }
}
