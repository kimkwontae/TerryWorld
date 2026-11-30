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
  tempo: number;
  notes: Array<number | null>;
  type: OscillatorType;
  gain: number;
}

const TRACKS: Record<string, TrackDefinition> = {
  park: {
    tempo: 420,
    type: 'sine',
    gain: 0.05,
    notes: [72, 76, 79, 84, 79, 76, 72, 76, 74, 77, 81, 86, 81, 77, 74, 77],
  },
  farm: {
    tempo: 380,
    type: 'triangle',
    gain: 0.045,
    notes: [67, 71, 74, 79, 74, 71, 67, 71, 69, 72, 76, 81, 76, 72, 69, 72],
  },
  bumper: {
    tempo: 240,
    type: 'square',
    gain: 0.028,
    notes: [60, 64, 67, 72, 67, 64, 60, 64, 62, 65, 69, 74, 69, 65, 62, 65],
  },
  train: {
    tempo: 300,
    type: 'triangle',
    gain: 0.04,
    notes: [57, 60, 64, 69, 64, 60, 57, 60, 55, 59, 62, 67, 62, 59, 55, 59],
  },
  aquarium: {
    tempo: 520,
    type: 'sine',
    gain: 0.04,
    notes: [72, 76, 79, 76, 72, 74, 77, 74, 69, 72, 76, 72, 69, 71, 74, 71],
  },
  claw: {
    tempo: 460,
    type: 'triangle',
    gain: 0.042,
    notes: [67, 72, 76, 79, 76, 72, 67, 72, 69, 74, 77, 81, 77, 74, 69, 74],
  },
  result: {
    tempo: 300,
    type: 'sine',
    gain: 0.05,
    notes: [72, 76, 79, 84, 79, 84, 88, 84, 79, 76, 72, 76, 79, 84, 88, 91],
  },
};

function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class AudioManagerImpl {
  private context: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicMuted = false;
  private sfxMuted = false;
  private currentTrack: string | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;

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
      this.musicGain.gain.value = 1;
      this.sfxGain.gain.value = 1;
      this.musicGain.connect(this.context.destination);
      this.sfxGain.connect(this.context.destination);
    }

    if (this.context.state === 'suspended') {
      try {
        await this.context.resume();
      } catch (error) {
        console.warn('[AudioManager] Audio resume failed.', error);
        return;
      }
    }

    if (this.currentTrack && !this.musicMuted && this.musicTimer === null) {
      this.startMusicTimer();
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

    if (!this.context) {
      void this.unlock().then(() => this.playSfx(name));
      return;
    }

    if (this.context.state !== 'running') {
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
    this.playMusicStep(track);
    this.musicTimer = window.setInterval(() => this.playMusicStep(track), track.tempo);
  }

  private stopMusicTimer(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playMusicStep(track: TrackDefinition): void {
    if (!this.context || !this.musicGain || this.context.state !== 'running') {
      return;
    }

    const note = track.notes[this.musicStep % track.notes.length];
    this.musicStep += 1;

    if (note === null) {
      return;
    }

    const now = this.context.currentTime;
    this.playTone(
      midiToFrequency(note),
      track.tempo / 1000,
      now,
      track.gain,
      track.type,
      this.musicGain,
    );
  }

  private playSfx(name: SfxName): void {
    if (!this.context || !this.sfxGain) {
      return;
    }

    const now = this.context.currentTime;

    switch (name) {
      case 'click':
        this.playTone(660, 0.06, now, 0.08, 'sine', this.sfxGain);
        this.playTone(990, 0.08, now + 0.05, 0.07, 'sine', this.sfxGain);
        break;
      case 'pop':
        this.playTone(880, 0.05, now, 0.08, 'triangle', this.sfxGain);
        this.playTone(1320, 0.08, now + 0.04, 0.06, 'triangle', this.sfxGain);
        break;
      case 'happy':
        this.playSequence([523, 659, 784, 1047], 0.08, 0.16, 'sine', 0.08, this.sfxGain);
        break;
      case 'reject':
        this.playSequence([392, 330], 0.12, 0.2, 'triangle', 0.07, this.sfxGain);
        break;
      case 'neutral':
        this.playSequence([523, 587], 0.08, 0.12, 'sine', 0.06, this.sfxGain);
        break;
      case 'bump':
        this.playTone(120, 0.12, now, 0.12, 'square', this.sfxGain);
        this.playTone(80, 0.16, now + 0.04, 0.08, 'square', this.sfxGain);
        break;
      case 'splash':
        this.playTone(900, 0.08, now, 0.08, 'sawtooth', this.sfxGain);
        this.playTone(300, 0.2, now + 0.04, 0.06, 'sawtooth', this.sfxGain);
        break;
      case 'success':
        this.playSequence(
          [523, 659, 784, 1047, 1319],
          0.1,
          0.22,
          'sine',
          0.09,
          this.sfxGain,
        );
        break;
      case 'horn':
        this.playTone(220, 0.18, now, 0.06, 'square', this.sfxGain);
        this.playTone(277, 0.18, now + 0.02, 0.05, 'square', this.sfxGain);
        break;
      case 'whoosh':
        this.playTone(300, 0.18, now, 0.05, 'sine', this.sfxGain);
        this.playTone(700, 0.14, now + 0.08, 0.04, 'sine', this.sfxGain);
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

  private playTone(
    frequency: number,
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
    oscillator.frequency.setValueAtTime(frequency, when);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), when + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

    oscillator.connect(gain);
    gain.connect(destination);

    oscillator.start(when);
    oscillator.stop(when + duration + 0.05);
  }
}

export const AudioManager = new AudioManagerImpl();
