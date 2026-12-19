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

  note(index: number, volume = 1): void {
    if (!SaveManager.getSettings().sfx) {
      return;
    }
    const context = this.ensureContext();
    if (!context || !this.master) {
      return;
    }
    const now = context.currentTime;
    const gainScale = Math.max(0.001, Math.min(1, volume));
    const frequency = FREQUENCIES[index % FREQUENCIES.length];
    const oscillator = context.createOscillator();
    const harmonic = context.createOscillator();
    const shimmer = context.createOscillator();
    const gain = context.createGain();
    const harmonicGain = context.createGain();
    const shimmerGain = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.value = frequency;
    harmonic.type = 'sine';
    harmonic.frequency.value = frequency * 2;
    harmonicGain.gain.value = 0.11 * gainScale;
    shimmer.type = 'sine';
    shimmer.frequency.value = frequency * 3;
    shimmerGain.gain.value = 0.045 * gainScale;
    // A short, bright attack keeps the xylophone clear over phone speakers.
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.3 * gainScale, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    oscillator.connect(gain);
    harmonic.connect(harmonicGain).connect(gain);
    shimmer.connect(shimmerGain).connect(gain);
    gain.connect(this.master);
    oscillator.start(now);
    harmonic.start(now);
    shimmer.start(now);
    oscillator.stop(now + 0.5);
    harmonic.stop(now + 0.5);
    shimmer.stop(now + 0.5);
  }

  drum(volume = 1): void {
    if (!SaveManager.getSettings().sfx) {
      return;
    }
    const context = this.ensureContext();
    if (!context || !this.master || !this.noise) {
      return;
    }
    const now = context.currentTime;
    const gainScale = Math.max(0.001, Math.min(1, volume));

    // Low body: the part you feel on a larger speaker.
    const body = context.createOscillator();
    const bodyGain = context.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(175, now);
    body.frequency.exponentialRampToValueAtTime(82, now + 0.12);
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.5 * gainScale, now + 0.005);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    body.connect(bodyGain).connect(this.master);
    body.start(now);
    body.stop(now + 0.28);

    // Mid snap: makes the drum audible even on a tiny phone speaker.
    const snap = context.createOscillator();
    const snapGain = context.createGain();
    snap.type = 'triangle';
    snap.frequency.setValueAtTime(320, now);
    snap.frequency.exponentialRampToValueAtTime(180, now + 0.055);
    snapGain.gain.setValueAtTime(0.0001, now);
    snapGain.gain.exponentialRampToValueAtTime(0.17 * gainScale, now + 0.003);
    snapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    snap.connect(snapGain).connect(this.master);
    snap.start(now);
    snap.stop(now + 0.11);

    // Skin/click transient: gives the attack a crisp edge.
    const click = context.createBufferSource();
    click.buffer = this.noise;
    const clickFilter = context.createBiquadFilter();
    clickFilter.type = 'bandpass';
    clickFilter.frequency.value = 1400;
    clickFilter.Q.value = 0.8;
    const clickGain = context.createGain();
    clickGain.gain.setValueAtTime(0.0001, now);
    clickGain.gain.exponentialRampToValueAtTime(0.24 * gainScale, now + 0.002);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    click.connect(clickFilter).connect(clickGain).connect(this.master);
    click.start(now);
    click.stop(now + 0.07);
  }

  tambourine(volume = 1): void {
    if (!SaveManager.getSettings().sfx || !this.noise) {
      return;
    }
    const context = this.ensureContext();
    if (!context || !this.master) {
      return;
    }
    const now = context.currentTime;
    const gainScale = Math.max(0.001, Math.min(1, volume));
    const source = context.createBufferSource();
    source.buffer = this.noise;

    // Body of the jingles plus a high shimmer layer for clarity.
    const bodyFilter = context.createBiquadFilter();
    bodyFilter.type = 'highpass';
    bodyFilter.frequency.value = 3200;
    bodyFilter.Q.value = 0.7;
    const bodyGain = context.createGain();
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.26 * gainScale, now + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    const shimmerFilter = context.createBiquadFilter();
    shimmerFilter.type = 'bandpass';
    shimmerFilter.frequency.value = 6800;
    shimmerFilter.Q.value = 1.1;
    const shimmerGain = context.createGain();
    shimmerGain.gain.setValueAtTime(0.0001, now);
    shimmerGain.gain.exponentialRampToValueAtTime(0.14 * gainScale, now + 0.002);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    source.connect(bodyFilter).connect(bodyGain).connect(this.master);
    source.connect(shimmerFilter).connect(shimmerGain).connect(this.master);
    source.start(now);
    source.stop(now + 0.23);
  }

  /** Springy toy-button bounce for the imagination factory. */
  boing(volume = 1): void {
    if (!SaveManager.getSettings().sfx) {
      return;
    }
    const context = this.ensureContext();
    if (!context || !this.master) {
      return;
    }
    const now = context.currentTime;
    const gainScale = Math.max(0.001, Math.min(1, volume));
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(165, now);
    oscillator.frequency.exponentialRampToValueAtTime(430, now + 0.07);
    oscillator.frequency.exponentialRampToValueAtTime(245, now + 0.24);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.22 * gainScale, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    oscillator.connect(gain).connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + 0.28);
  }

  /** Small chirp for rabbits, sheep and floating rubber ducks. */
  squeak(volume = 1): void {
    if (!SaveManager.getSettings().sfx) {
      return;
    }
    const context = this.ensureContext();
    if (!context || !this.master) {
      return;
    }
    const now = context.currentTime;
    const gainScale = Math.max(0.001, Math.min(1, volume));
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(660, now);
    oscillator.frequency.exponentialRampToValueAtTime(1320, now + 0.085);
    oscillator.frequency.exponentialRampToValueAtTime(880, now + 0.16);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.15 * gainScale, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    oscillator.connect(gain).connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + 0.2);
  }

  /** Wet splat for flying cake and cream. */
  splat(volume = 1): void {
    if (!SaveManager.getSettings().sfx) {
      return;
    }
    const context = this.ensureContext();
    if (!context || !this.master) {
      return;
    }
    const now = context.currentTime;
    const gainScale = Math.max(0.001, Math.min(1, volume));
    if (this.noise) {
      const source = context.createBufferSource();
      source.buffer = this.noise;
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(760, now);
      filter.frequency.exponentialRampToValueAtTime(260, now + 0.16);
      filter.Q.value = 0.9;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.3 * gainScale, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      source.connect(filter).connect(gain).connect(this.master);
      source.start(now);
      source.stop(now + 0.22);
    }
    const thump = context.createOscillator();
    const thumpGain = context.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(120, now);
    thump.frequency.exponentialRampToValueAtTime(55, now + 0.16);
    thumpGain.gain.setValueAtTime(0.0001, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.2 * gainScale, now + 0.006);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    thump.connect(thumpGain).connect(this.master);
    thump.start(now);
    thump.stop(now + 0.2);
  }

  /** Comically large elephant sneeze. */
  sneeze(volume = 1): void {
    if (!SaveManager.getSettings().sfx) {
      return;
    }
    const context = this.ensureContext();
    if (!context || !this.master) {
      return;
    }
    const now = context.currentTime;
    const gainScale = Math.max(0.001, Math.min(1, volume));
    if (this.noise) {
      const source = context.createBufferSource();
      source.buffer = this.noise;
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1900, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.26);
      filter.Q.value = 0.7;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.29 * gainScale, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      source.connect(filter).connect(gain).connect(this.master);
      source.start(now);
      source.stop(now + 0.36);
    }
    const horn = context.createOscillator();
    const hornGain = context.createGain();
    horn.type = 'sawtooth';
    horn.frequency.setValueAtTime(480, now);
    horn.frequency.exponentialRampToValueAtTime(150, now + 0.24);
    hornGain.gain.setValueAtTime(0.0001, now);
    hornGain.gain.exponentialRampToValueAtTime(0.1 * gainScale, now + 0.01);
    hornGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    horn.connect(hornGain).connect(this.master);
    horn.start(now);
    horn.stop(now + 0.28);
  }

  /** Low rocket rumble while the cow rocket shakes on the pad. */
  rumble(volume = 1): void {
    if (!SaveManager.getSettings().sfx) {
      return;
    }
    const context = this.ensureContext();
    if (!context || !this.master) {
      return;
    }
    const now = context.currentTime;
    const gainScale = Math.max(0.001, Math.min(1, volume));
    if (this.noise) {
      const source = context.createBufferSource();
      source.buffer = this.noise;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 150;
      filter.Q.value = 0.8;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.24 * gainScale, now + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
      source.connect(filter).connect(gain).connect(this.master);
      source.start(now);
      source.stop(now + 1.08);
    }
    const low = context.createOscillator();
    const lowGain = context.createGain();
    low.type = 'sine';
    low.frequency.setValueAtTime(62, now);
    low.frequency.exponentialRampToValueAtTime(48, now + 0.9);
    lowGain.gain.setValueAtTime(0.0001, now);
    lowGain.gain.exponentialRampToValueAtTime(0.18 * gainScale, now + 0.18);
    lowGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.02);
    low.connect(lowGain).connect(this.master);
    low.start(now);
    low.stop(now + 1.05);
  }

  /** Friendly cow moo for the rocket launch. */
  moo(volume = 1): void {
    if (!SaveManager.getSettings().sfx) {
      return;
    }
    const context = this.ensureContext();
    if (!context || !this.master) {
      return;
    }
    const now = context.currentTime;
    const gainScale = Math.max(0.001, Math.min(1, volume));
    const oscillator = context.createOscillator();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(170, now);
    oscillator.frequency.exponentialRampToValueAtTime(120, now + 0.22);
    oscillator.frequency.exponentialRampToValueAtTime(145, now + 0.42);
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    filter.Q.value = 0.8;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.14 * gainScale, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
    oscillator.connect(filter).connect(gain).connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + 0.48);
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
        this.master.gain.value = 0.8;
        // Keep a direct path first, then insert the compressor when available.
        // Old WebViews that lack DynamicsCompressor still get sound.
        this.master.connect(this.context.destination);
        try {
          const compressor = this.context.createDynamicsCompressor();
          compressor.threshold.value = -16;
          compressor.knee.value = 20;
          compressor.ratio.value = 4;
          compressor.attack.value = 0.003;
          compressor.release.value = 0.18;
          compressor.connect(this.context.destination);
          this.master.connect(compressor);
          this.master.disconnect(this.context.destination);
        } catch {
        }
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
