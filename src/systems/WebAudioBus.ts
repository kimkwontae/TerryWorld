import { SaveManager } from './SaveManager';

// 도레미파솔라시도 (C4–C5) so each bar maps to one scale step.
const FREQUENCIES = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25];

/**
 * One app-level Web Audio context, unlocked by the same first gesture as the
 * music player. Keeping it outside individual scenes avoids Android WebView
 * rejecting a freshly-created context when a game starts.
 */
class WebAudioBusImpl {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private unlocked = false;

  /** Called from the first real pointer/key gesture in main.ts. */
  unlock(): void {
    const context = this.ensureContext();
    if (!context) {
      return;
    }
    void context.resume();
    if (this.unlocked) {
      return;
    }
    this.unlocked = true;
    // A one-sample silent source marks the context as gesture-unlocked on
    // WebViews that otherwise keep it suspended.
    const source = context.createBufferSource();
    source.buffer = context.createBuffer(1, 1, context.sampleRate);
    source.connect(context.destination);
    source.start(0);
  }

  resume(): void {
    const context = this.context ?? this.ensureContext();
    if (context?.state === 'suspended') {
      void context.resume();
    }
  }

  get state(): AudioContextState | 'missing' {
    return this.context?.state ?? 'missing';
  }

  note(index: number): void {
    if (!SaveManager.getSettings().sfx) {
      return;
    }
    const context = this.ensureContext();
    if (!context || !this.master) {
      return;
    }
    const oscillator = context.createOscillator();
    const harmonic = context.createOscillator();
    const gain = context.createGain();
    const harmonicGain = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.value = FREQUENCIES[index % FREQUENCIES.length];
    harmonic.type = 'sine';
    harmonic.frequency.value = FREQUENCIES[index % FREQUENCIES.length] * 2;
    harmonicGain.gain.value = 0.18;
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.22, context.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.55);
    oscillator.connect(gain);
    harmonic.connect(harmonicGain).connect(gain);
    gain.connect(this.master);
    oscillator.start();
    harmonic.start();
    oscillator.stop(context.currentTime + 0.6);
    harmonic.stop(context.currentTime + 0.6);
  }

  drum(): void {
    if (!SaveManager.getSettings().sfx) {
      return;
    }
    const context = this.ensureContext();
    if (!context || !this.master) {
      return;
    }
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(112, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(58, context.currentTime + 0.13);
    gain.gain.setValueAtTime(0.34, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.24);
    oscillator.connect(gain).connect(this.master);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.26);
  }

  tambourine(): void {
    if (!SaveManager.getSettings().sfx || !this.noise) {
      return;
    }
    const context = this.ensureContext();
    if (!context || !this.master) {
      return;
    }
    const source = context.createBufferSource();
    source.buffer = this.noise;
    const filter = context.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2800;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.2, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.2);
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
    source.stop(context.currentTime + 0.22);
  }

  private ensureContext(): AudioContext | null {
    if (!this.context) {
      const Ctor = window.AudioContext
        ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) {
        return null;
      }
      try {
        this.context = new Ctor();
        this.master = this.context.createGain();
        this.master.gain.value = 0.65;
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

  private createNoise(context: AudioContext): AudioBuffer {
    const length = Math.floor(context.sampleRate * 0.25);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) {
      data[index] = Math.random() * 2 - 1;
    }
    return buffer;
  }
}

export const WebAudioBus = new WebAudioBusImpl();
