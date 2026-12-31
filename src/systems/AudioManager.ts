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
  | 'whoosh';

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
};

const MUSIC_VOLUME = 0.35;
const SFX_VOLUME = 0.6;
const SFX_VOLUME_OVERRIDES: Partial<Record<SfxName, number>> = { horn: 1 };
const SFX_POOL_SIZE = 3;

class AudioManagerImpl {
  private musicMuted = false;
  private musicVolume = MUSIC_VOLUME;
  private sfxMuted = false;
  private unlocked = false;
  private currentTrack: string | null = null;
  private currentFile: string | null = null;
  private currentMusic: HTMLAudioElement | null = null;
  private readonly musicCache = new Map<string, HTMLAudioElement>();
  private readonly sfxCache = new Map<string, HTMLAudioElement[]>();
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
    this.musicVolume = active ? MUSIC_VOLUME * 0.32 : MUSIC_VOLUME;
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

  sfx(name: SfxName): void {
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

    const pool = this.getSfxPool(file);
    if (pool.length === 0) {
      return;
    }

    const index = this.sfxCursor.get(file) ?? 0;
    const audio = pool[index % pool.length];
    this.sfxCursor.set(file, index + 1);

    try {
      audio.currentTime = 0;
      audio.volume = SFX_VOLUME_OVERRIDES[name] ?? SFX_VOLUME;
      void audio.play().catch(() => {
        // The WebView can reject the very first play before a gesture.
      });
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

  private getSfxPool(file: string): HTMLAudioElement[] {
    const cached = this.sfxCache.get(file);
    if (cached) {
      return cached;
    }

    const pool: HTMLAudioElement[] = [];
    for (let index = 0; index < SFX_POOL_SIZE; index += 1) {
      const audio = new Audio(`assets/audio/sfx/${file}.ogg`);
      audio.preload = 'auto';
      const name = (Object.keys(SFX_FILES) as SfxName[]).find((key) => SFX_FILES[key] === file);
      audio.volume = (name && SFX_VOLUME_OVERRIDES[name]) ?? SFX_VOLUME;
      pool.push(audio);
    }
    this.sfxCache.set(file, pool);
    return pool;
  }

  private preload(): void {
    // Only warm the most frequent UI click sound. Music tracks and the other
    // SFX pools are created on first use so old tablets do not allocate dozens
    // of media elements during startup.
    this.getSfxPool(SFX_FILES.click);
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
