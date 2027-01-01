type SfxName =
  | 'moo' | 'oink' | 'wool' | 'cluck' | 'bleat' | 'quack' | 'clunk'
  | 'click'
  | 'pop'
  | 'happy'
  | 'reject'
  | 'neutral'
  | 'bump'
  | 'splash'
  | 'success'
  | 'horn'
  | 'coaster-hill' | 'coaster-drop' | 'coaster-loop'
  | 'firework' | 'whoosh';

const MUSIC_FILES: Record<string, string> = {
  park: 'park',
  farm: 'farm',
  bumper: 'bumper',
  train: 'train',
  aquarium: 'aquarium',
  claw: 'bumper',
  result: 'park',
};

const SFX_FILES: Record<SfxName, string> = {
  moo: 'moo', oink: 'oink', wool: 'wool', cluck: 'cluck',
  bleat: 'bleat', quack: 'quack', clunk: 'clunk',
  click: 'click',
  pop: 'pop',
  happy: 'happy',
  reject: 'reject',
  neutral: 'neutral',
  bump: 'bump',
  splash: 'splash',
  success: 'success',
  horn: 'horn',
  whoosh: 'whoosh',
  firework: 'firework',
  'coaster-hill': 'coaster-hill',
  'coaster-drop': 'coaster-drop',
  'coaster-loop': 'coaster-loop',
};

const MUSIC_VOLUME = 0.35;
const SFX_VOLUME = 0.6;
const SFX_VOLUME_OVERRIDES: Partial<Record<SfxName, number>> = {
  horn: 1, firework: .34, 'coaster-hill': .76, 'coaster-drop': .79, 'coaster-loop': .76,
};
const SFX_POOL_SIZE = 3;

class AudioManagerImpl {
  private narrating = false;
  private riders?: HTMLAudioElement;
  private musicMuted = false;
  private musicVolume = MUSIC_VOLUME;
  private sfxMuted = false;
  private unlocked = false;
  private currentTrack: string | null = null;
  private currentFile: string | null = null;
  private currentMusic: HTMLAudioElement | null = null;
  private readonly musicCache = new Map<string, HTMLAudioElement>();
  private readonly sfxCache = new Map<SfxName, HTMLAudioElement[]>();
  private readonly sfxCursor = new Map<string, number>();
  private visibilityBound = false;

  init(settings: { music: boolean; sfx: boolean }): void {
    this.musicMuted = !settings.music;
    this.sfxMuted = !settings.sfx;
    this.bindVisibility();
    this.preload();
  }

  async unlock(): Promise<void> {
    this.unlocked = true;
    this.playCurrentMusic();
  }

  setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    if (muted) {
      this.currentMusic?.pause();
    } else {
      this.playCurrentMusic();
    }
  }

  setNarrating(active: boolean): void {
    this.narrating = active;
    for (const [name, pool] of this.sfxCache) {
      if (name.startsWith('coaster-')) pool[0].volume = this.sfxVolume(name);
    }
    this.balanceMusic();
  }

  private balanceMusic() {
    this.musicVolume = MUSIC_VOLUME * (this.narrating ? .32 : this.riders ? .53 : 1);
    if (this.currentMusic) this.currentMusic.volume = this.musicVolume;
  }

  setSfxMuted(muted: boolean): void {
    this.sfxMuted = muted;
    if (muted) this.stopEffects();
  }

  playMusic(track: string): void {
    const file = MUSIC_FILES[track];
    if (!file) {
      return;
    }

    if (this.currentTrack === track) {
      this.playCurrentMusic();
      return;
    }

    // park and result share the same file, as do claw and bumper.
    if (this.currentFile === file && this.currentMusic) {
      this.currentTrack = track;
      this.playCurrentMusic();
      return;
    }

    this.currentMusic?.pause();
    if (this.currentMusic) {
      this.currentMusic.currentTime = 0;
    }

    this.currentTrack = track;
    this.currentFile = file;
    this.currentMusic = this.getMusic(file);
    this.currentMusic.currentTime = 0;
    this.currentMusic.volume = this.musicVolume;
    this.playCurrentMusic();
  }

  stopMusic(): void {
    this.currentMusic?.pause();
    if (this.currentMusic) {
      this.currentMusic.currentTime = 0;
    }
    this.currentTrack = null;
    this.currentFile = null;
    this.currentMusic = null;
  }

  private sfxVolume(name: SfxName) {
    const level = SFX_VOLUME_OVERRIDES[name] ?? SFX_VOLUME;
    if (name === 'firework' && (this.narrating || this.riders)) return level * .4;
    if (name === 'whoosh' && this.riders) return level * .36;
    return this.narrating && name.startsWith('coaster-') ? level * .3 : level;
  }

  sfx(name: SfxName): HTMLAudioElement | undefined {
    if (this.sfxMuted || document.hidden) {
      return;
    }

    // Called from a tap/click handler; this is the first legal gesture.
    if (!this.unlocked) {
      this.unlocked = true;
      this.playCurrentMusic();
    }

    const file = SFX_FILES[name];
    if (!file) {
      return;
    }

    const pool = this.getSfxPool(name);
    if (pool.length === 0) {
      return;
    }

    const index = this.sfxCursor.get(file) ?? 0;
    const audio = pool[index % pool.length];
    this.sfxCursor.set(file, index + 1);

    try {
      audio.currentTime = 0;
      audio.volume = this.sfxVolume(name);
      void audio.play().catch(() => {
        // The WebView can reject the very first play before a gesture.
      });
      return audio;
    } catch {
      // Ignore stale audio elements.
    }
  }

  private playCurrentMusic(): void {
    if (document.hidden || !this.unlocked || this.musicMuted || !this.currentMusic) {
      return;
    }
    void this.currentMusic.play().catch(() => {
      // Autoplay can be blocked until the first user gesture.
    });
  }

  private getMusic(file: string): HTMLAudioElement {
    const cached = this.musicCache.get(file);
    if (cached) {
      return cached;
    }

    const audio = new Audio(`assets/audio/music/${file}.ogg`);
    audio.preload = 'auto';
    audio.loop = true;
    audio.volume = MUSIC_VOLUME;
    this.musicCache.set(file, audio);
    return audio;
  }

  private getSfxPool(name: SfxName): HTMLAudioElement[] {
    const cached = this.sfxCache.get(name);
    if (cached) {
      return cached;
    }

    const pool: HTMLAudioElement[] = [];
    const file = SFX_FILES[name];
    const size = name.startsWith('coaster-') ? 1 : SFX_POOL_SIZE;
    for (let index = 0; index < size; index += 1) {
      const audio = new Audio(`assets/audio/sfx/${file}.ogg`);
      audio.preload = 'auto';
      audio.volume = this.sfxVolume(name);
      if (name.startsWith('coaster-')) {
        audio.onplaying = () => {
          if (audio.paused) return;
          this.riders = audio;
          this.balanceMusic();
        };
        audio.onpause = audio.onended = audio.onerror = () => {
          if (this.riders !== audio) return;
          this.riders = undefined;
          this.balanceMusic();
        };
      }
      pool.push(audio);
    }
    this.sfxCache.set(name, pool);
    return pool;
  }

  private preload(): void {
    // Only warm the most frequent UI click sound. Music tracks and the other
    // SFX pools are created on first use so old tablets do not allocate dozens
    // of media elements during startup.
    this.getSfxPool('click');
  }

  private stopEffects(): void {
    for (const pool of this.sfxCache.values()) {
      for (const sound of pool) sound.pause();
    }
  }

  private bindVisibility(): void {
    if (this.visibilityBound || typeof document === 'undefined') {
      return;
    }
    this.visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.stopEffects();
        this.currentMusic?.pause();
      } else {
        this.playCurrentMusic();
      }
    });
  }
}

export const AudioManager = new AudioManagerImpl();
