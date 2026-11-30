type SfxName =
  | 'click'
  | 'pop'
  | 'happy'
  | 'reject'
  | 'neutral'
  | 'bump'
  | 'splash'
  | 'success'
  | 'horn'
  | 'whoosh';

interface TrackDefinition {
  bpm: number;
  leadType: OscillatorType;
  leadGain: number;
  leadFilter?: number;
  lead: Array<number | null>;
  bassType: OscillatorType;
  bassGain: number;
  bass: Array<number | null>;
  chords: Array<number[] | null>;
  chordGain: number;
  kick: number[];
  snare: number[];
  hat: number[];
}

function drumPattern(value: string): number[] {
  return value.split('').map((char) => (char === 'x' ? 1 : 0));
}

const TRACKS: Record<string, TrackDefinition> = {
  park: {
    bpm: 132,
    leadType: 'triangle',
    leadGain: 0.042,
    lead: [72, 76, 79, 84, 79, 76, 72, 76, 74, 77, 81, 86, 81, 77, 74, 77],
    bassType: 'triangle',
    bassGain: 0.045,
    bass: [48, null, 48, null, 55, null, 55, null, 50, null, 50, null, 57, null, 57, null],
    chords: [
      [60, 64, 67], null, null, null,
      [60, 64, 67], null, null, null,
      [50, 53, 57], null, null, null,
      [50, 53, 57], null, null, null,
    ],
    chordGain: 0.016,
    kick: drumPattern('x...x...x...x...'),
    snare: drumPattern('....x.......x...'),
    hat: drumPattern('..x...x...x...x.'),
  },
  farm: {
    bpm: 124,
    leadType: 'triangle',
    leadGain: 0.042,
    lead: [67, 71, 74, 79, 74, 71, 67, 71, 69, 72, 76, 81, 76, 72, 69, 72],
    bassType: 'triangle',
    bassGain: 0.045,
    bass: [43, null, 43, null, 50, null, 50, null, 45, null, 45, null, 52, null, 52, null],
    chords: [
      [55, 59, 62], null, null, null,
      [55, 59, 62], null, null, null,
      [45, 48, 52], null, null, null,
      [45, 48, 52], null, null, null,
    ],
    chordGain: 0.016,
    kick: drumPattern('x...x...x...x...'),
    snare: drumPattern('....x.......x...'),
    hat: drumPattern('..x...x...x...x.'),
  },
  bumper: {
    bpm: 152,
    leadType: 'square',
    leadGain: 0.021,
    leadFilter: 2600,
    lead: [69, 72, 76, 81, 76, 72, 69, 72, 67, 71, 74, 79, 74, 71, 67, 71],
    bassType: 'triangle',
    bassGain: 0.05,
    bass: [45, 45, 45, 45, 45, 45, 45, 45, 43, 43, 43, 43, 43, 43, 43, 43],
    chords: [
      [57, 60, 64], null, null, null,
      [57, 60, 64], null, null, null,
      [55, 59, 62], null, null, null,
      [55, 59, 62], null, null, null,
    ],
    chordGain: 0.014,
    kick: drumPattern('x..x..x...x..x..'),
    snare: drumPattern('....x.......x...'),
    hat: drumPattern('x.x.x.x.x.x.x.x.'),
  },
  train: {
    bpm: 140,
    leadType: 'triangle',
    leadGain: 0.042,
    lead: [64, 67, 71, 76, 71, 67, 64, 67, 62, 66, 69, 74, 69, 66, 62, 66],
    bassType: 'triangle',
    bassGain: 0.048,
    bass: [40, null, 40, 40, 47, null, 47, null, 38, null, 38, 38, 45, null, 45, null],
    chords: [
      [52, 55, 59], null, null, null,
      [52, 55, 59], null, null, null,
      [50, 54, 57], null, null, null,
      [50, 54, 57], null, null, null,
    ],
    chordGain: 0.015,
    kick: drumPattern('x...x...x...x...'),
    snare: drumPattern('....x.......x...'),
    hat: drumPattern('x.x.x.x.x.x.x.x.'),
  },
  aquarium: {
    bpm: 116,
    leadType: 'sine',
    leadGain: 0.04,
    lead: [72, 76, 79, 76, 69, 72, 76, 72, 65, 69, 72, 69, 67, 71, 74, 71],
    bassType: 'triangle',
    bassGain: 0.04,
    bass: [48, null, 48, null, 45, null, 45, null, 41, null, 41, null, 43, null, 43, null],
    chords: [
      [60, 64, 67], null, null, null,
      [57, 60, 64], null, null, null,
      [53, 57, 60], null, null, null,
      [55, 59, 62], null, null, null,
    ],
    chordGain: 0.014,
    kick: drumPattern('x.......x.......'),
    snare: drumPattern('........x.......'),
    hat: drumPattern('..x...x...x...x.'),
  },
  claw: {
    bpm: 132,
    leadType: 'square',
    leadGain: 0.02,
    leadFilter: 3000,
    lead: [67, 72, 76, 79, 76, 72, 67, 72, 69, 74, 77, 81, 77, 74, 69, 74],
    bassType: 'triangle',
    bassGain: 0.046,
    bass: [43, null, 43, null, 48, null, 48, null, 50, null, 50, null, 43, null, 43, null],
    chords: [
      [55, 59, 62], null, null, null,
      [48, 52, 55], null, null, null,
      [50, 54, 57], null, null, null,
      [55, 59, 62], null, null, null,
    ],
    chordGain: 0.015,
    kick: drumPattern('x...x...x...x...'),
    snare: drumPattern('....x.......x...'),
    hat: drumPattern('..x...x...x...x.'),
  },
  result: {
    bpm: 140,
    leadType: 'triangle',
    leadGain: 0.046,
    lead: [72, 76, 79, 84, 79, 84, 88, 84, 79, 76, 72, 76, 79, 84, 88, 91],
    bassType: 'triangle',
    bassGain: 0.048,
    bass: [48, null, 48, null, 55, null, 55, null, 48, null, 48, null, 55, null, 55, null],
    chords: [
      [60, 64, 67], null, null, null,
      [55, 59, 62], null, null, null,
      [53, 57, 60], null, null, null,
      [55, 59, 62], null, null, null,
    ],
    chordGain: 0.018,
    kick: drumPattern('x...x...x...x...'),
    snare: drumPattern('....x.......x...'),
    hat: drumPattern('x.x.x.x.x.x.x.x.'),
  },
};

function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class AudioManagerImpl {
  private context: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private musicMuted = false;
  private sfxMuted = false;
  private currentTrack: string | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private nextNoteTime = 0;

  init(settings: { music: boolean; sfx: boolean }): void {
    this.musicMuted = !settings.music;
    this.sfxMuted = !settings.sfx;
  }

  async unlock(): Promise<void> {
    if (!this.context) {
      const AudioContextConstructor =
        window.AudioContext ??
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

      if (!AudioContextConstructor) {
        return;
      }

      this.context = new AudioContextConstructor();
      this.musicGain = this.context.createGain();
      this.sfxGain = this.context.createGain();
      this.musicGain.gain.value = 0.8;
      this.sfxGain.gain.value = 0.9;

      const compressor = this.context.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.25;

      this.musicGain.connect(compressor);
      this.sfxGain.connect(compressor);
      compressor.connect(this.context.destination);
    }

    if (this.context.state === 'suspended') {
      try {
        await this.context.resume();
      } catch (error) {
        console.warn('[AudioManager] Audio resume failed.', error);
        return;
      }
    }

    if (this.currentTrack && !this.musicMuted) {
      if (this.musicTimer === null) {
        this.startMusicTimer();
      } else {
        this.nextNoteTime = this.context.currentTime + 0.05;
      }
    }
  }

  setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    if (muted) {
      this.stopMusicTimer();
    } else if (this.currentTrack) {
      this.startMusicTimer();
    }
  }

  setSfxMuted(muted: boolean): void {
    this.sfxMuted = muted;
  }

  playMusic(track: string): void {
    if (this.currentTrack === track && (this.musicTimer !== null || this.musicMuted)) {
      return;
    }

    this.currentTrack = track;
    this.stopMusicTimer();

    if (!this.musicMuted) {
      this.startMusicTimer();
    }
  }

  stopMusic(): void {
    this.currentTrack = null;
    this.stopMusicTimer();
  }

  sfx(name: SfxName): void {
    if (this.sfxMuted) {
      return;
    }

    if (!this.context || this.context.state !== 'running') {
      void this.unlock().then(() => {
        if (this.context?.state === 'running') {
          this.playSfx(name);
        }
      });
      return;
    }

    this.playSfx(name);
  }

  private startMusicTimer(): void {
    if (this.musicTimer !== null || this.musicMuted || !this.currentTrack) {
      return;
    }

    const track = TRACKS[this.currentTrack];
    if (!track) {
      return;
    }

    this.musicStep = 0;
    if (this.context) {
      this.nextNoteTime = this.context.currentTime + 0.06;
    }
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 25);
  }

  private stopMusicTimer(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private scheduleMusic(): void {
    if (!this.context || !this.musicGain || this.context.state !== 'running' || !this.currentTrack) {
      return;
    }

    const track = TRACKS[this.currentTrack];
    if (!track) {
      return;
    }

    const now = this.context.currentTime;
    if (this.nextNoteTime < now - 0.1) {
      this.nextNoteTime = now + 0.05;
    }

    const stepSeconds = 60 / track.bpm / 2;
    while (this.nextNoteTime < now + 0.12) {
      this.scheduleStep(track, this.musicStep % 16, this.nextNoteTime, stepSeconds);
      this.nextNoteTime += stepSeconds;
      this.musicStep += 1;
    }
  }

  private scheduleStep(
    track: TrackDefinition,
    step: number,
    when: number,
    stepSeconds: number,
  ): void {
    if (!this.context || !this.musicGain) {
      return;
    }

    const lead = track.lead[step];
    if (lead !== null && Number.isFinite(lead)) {
      this.playTone(
        midiToFrequency(lead),
        stepSeconds * 0.86,
        when,
        track.leadGain,
        track.leadType,
        this.musicGain,
        track.leadFilter,
      );
    }

    const bass = track.bass[step];
    if (bass !== null && Number.isFinite(bass)) {
      this.playTone(
        midiToFrequency(bass),
        stepSeconds * 0.9,
        when,
        track.bassGain,
        track.bassType,
        this.musicGain,
      );
    }

    const chord = track.chords[step];
    if (chord) {
      this.playChord(chord, when, stepSeconds * 1.45, track.chordGain, this.musicGain);
    }

    if (track.kick[step]) {
      this.playKick(when, 0.085, this.musicGain);
    }
    if (track.snare[step]) {
      this.playSnare(when, 0.032, this.musicGain);
    }
    if (track.hat[step]) {
      this.playHat(when, 0.016, this.musicGain);
    }
  }

  private playSfx(name: SfxName): void {
    if (!this.context || !this.sfxGain) {
      return;
    }

    const now = this.context.currentTime;
    const destination = this.sfxGain;

    switch (name) {
      case 'click':
        this.playTone(880, 0.05, now, 0.055, 'sine', destination);
        this.playTone(1320, 0.06, now + 0.04, 0.04, 'triangle', destination);
        break;
      case 'pop':
        this.playSweep(520, 1100, 0.08, now, 0.06, 'triangle', destination);
        this.playNoise(now, 0.03, 0.015, 'highpass', 3000, destination);
        break;
      case 'happy':
        this.playSequence([523, 659, 784, 1047], 0.07, 0.12, 'triangle', 0.06, destination);
        this.playSparkle(now + 0.28, destination);
        break;
      case 'reject':
        this.playSweep(392, 294, 0.18, now, 0.055, 'triangle', destination);
        this.playTone(196, 0.12, now + 0.16, 0.035, 'sine', destination);
        break;
      case 'neutral':
        this.playSequence([523, 587], 0.07, 0.1, 'sine', 0.045, destination);
        break;
      case 'bump':
        this.playKick(now, 0.12, destination);
        this.playNoise(now, 0.07, 0.04, 'bandpass', 900, destination);
        this.playTone(220, 0.06, now + 0.02, 0.025, 'square', destination);
        break;
      case 'splash':
        this.playNoiseSweep(now, 0.22, 0.05, 'lowpass', 1800, 350, destination);
        this.playSweep(700, 300, 0.15, now + 0.04, 0.035, 'sine', destination);
        this.playTone(1200, 0.05, now + 0.12, 0.02, 'sine', destination);
        break;
      case 'success':
        this.playSequence([523, 659, 784, 1047], 0.085, 0.13, 'triangle', 0.07, destination);
        this.playChord([84, 88, 91], now + 0.35, 0.35, 0.03, destination);
        this.playSparkle(now + 0.4, destination);
        break;
      case 'horn':
        this.playTone(220, 0.2, now, 0.045, 'square', destination);
        this.playTone(277, 0.2, now + 0.01, 0.035, 'square', destination);
        this.playTone(220, 0.12, now + 0.26, 0.035, 'square', destination);
        this.playTone(277, 0.12, now + 0.27, 0.028, 'square', destination);
        break;
      case 'whoosh':
        this.playNoiseSweep(now, 0.3, 0.045, 'bandpass', 300, 2400, destination);
        break;
    }
  }

  private playSequence(
    notes: number[],
    spacing: number,
    duration: number,
    type: OscillatorType,
    gain: number,
    destination: GainNode,
  ): void {
    if (!this.context) {
      return;
    }

    const start = this.context.currentTime;
    notes.forEach((frequency, index) => {
      this.playTone(frequency, duration, start + index * spacing, gain, type, destination);
    });
  }

  private playChord(
    notes: number[],
    when: number,
    duration: number,
    volume: number,
    destination: GainNode,
  ): void {
    const perNote = volume / Math.max(notes.length, 1);
    notes.forEach((note, index) => {
      this.playTone(
        midiToFrequency(note),
        duration,
        when + index * 0.006,
        perNote,
        'triangle',
        destination,
      );
    });
  }

  private playSparkle(when: number, destination: GainNode): void {
    [1568, 1976, 2637].forEach((frequency, index) => {
      this.playTone(frequency, 0.07, when + index * 0.035, 0.018, 'sine', destination);
    });
    this.playNoise(when, 0.1, 0.01, 'highpass', 6000, destination);
  }

  private playTone(
    frequency: number,
    duration: number,
    when: number,
    volume: number,
    type: OscillatorType,
    destination: GainNode,
    filterFrequency?: number,
  ): void {
    if (!this.context) {
      return;
    }

    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, when);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), when + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    if (filterFrequency) {
      const filter = this.context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFrequency, when);
      oscillator.connect(filter);
      filter.connect(gain);
    } else {
      oscillator.connect(gain);
    }

    gain.connect(destination);

    oscillator.start(when);
    oscillator.stop(when + duration + 0.05);
  }

  private playSweep(
    startFrequency: number,
    endFrequency: number,
    duration: number,
    when: number,
    volume: number,
    type: OscillatorType,
    destination: GainNode,
  ): void {
    if (!this.context) {
      return;
    }

    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(startFrequency, when);
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(endFrequency, 20),
      when + duration,
    );

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), when + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    oscillator.connect(gain);
    gain.connect(destination);

    oscillator.start(when);
    oscillator.stop(when + duration + 0.05);
  }

  private getNoiseBuffer(): AudioBuffer | null {
    if (!this.context) {
      return null;
    }
    if (!this.noiseBuffer) {
      const length = Math.floor(this.context.sampleRate * 0.25);
      const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let index = 0; index < length; index += 1) {
        data[index] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.noiseBuffer;
  }

  private playNoise(
    when: number,
    duration: number,
    volume: number,
    filterType: BiquadFilterType,
    frequency: number,
    destination: GainNode,
  ): void {
    if (!this.context) {
      return;
    }

    const buffer = this.getNoiseBuffer();
    if (!buffer) {
      return;
    }

    const source = this.context.createBufferSource();
    source.buffer = buffer;

    const filter = this.context.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(frequency, when);

    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), when + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(destination);

    source.start(when);
    source.stop(when + duration + 0.02);
  }

  private playNoiseSweep(
    when: number,
    duration: number,
    volume: number,
    filterType: BiquadFilterType,
    startFrequency: number,
    endFrequency: number,
    destination: GainNode,
  ): void {
    if (!this.context) {
      return;
    }

    const buffer = this.getNoiseBuffer();
    if (!buffer) {
      return;
    }

    const source = this.context.createBufferSource();
    source.buffer = buffer;

    const filter = this.context.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(startFrequency, when);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(endFrequency, 20),
      when + duration,
    );

    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(destination);

    source.start(when);
    source.stop(when + duration + 0.02);
  }

  private playKick(when: number, volume: number, destination: GainNode): void {
    if (!this.context) {
      return;
    }

    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(150, when);
    oscillator.frequency.exponentialRampToValueAtTime(48, when + 0.12);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), when + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.16);

    oscillator.connect(gain);
    gain.connect(destination);

    oscillator.start(when);
    oscillator.stop(when + 0.18);
  }

  private playSnare(when: number, volume: number, destination: GainNode): void {
    this.playNoise(when, 0.11, volume, 'highpass', 1500, destination);
    if (!this.context) {
      return;
    }

    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();

    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(180, when);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(volume * 0.5, 0.0002), when + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.08);

    oscillator.connect(gain);
    gain.connect(destination);

    oscillator.start(when);
    oscillator.stop(when + 0.1);
  }

  private playHat(when: number, volume: number, destination: GainNode): void {
    this.playNoise(when, 0.035, volume, 'highpass', 7000, destination);
  }
}

export const AudioManager = new AudioManagerImpl();
