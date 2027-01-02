import type { MixLevels } from '../types';

type Ambience = 'parkday' | 'town' | 'night' | 'air' | 'track' | 'fizz' | 'gears';
type SfxName =
  | 'wood' | 'wood2' | 'wood3' | 'tower' | 'tumble' | 'snap' | 'coin' | 'latch'
  | 'servo' | 'bell' | 'hoof' | 'crunch' | 'seed' | 'soil' | 'pick' | 'water'
  | 'paddle' | 'bubble' | 'ripple' | 'mist' | 'scribble' | 'rub' | 'brush' | 'pot'
  | 'dish' | 'boil' | 'scoop' | 'motor' | 'bumper' | 'chain' | 'sizzle' | 'hose'
  | 'gear' | 'ding' | 'sprinkle' | 'plop' | 'printer' | 'stir' | 'siren' | 'radio'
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

const MUSIC_VOLUME = .31;
const SFX_VOLUME = 0.6;
const SFX_VOLUME_OVERRIDES: Partial<Record<SfxName, number>> = {
  motor: .38, hose: .45, siren: .38, chain: .4, mist: .4, scribble: .42, rub: .42,
  horn: .72, firework: .34, 'coaster-hill': .76, 'coaster-drop': .79, 'coaster-loop': .76,
};
const TEXTURES: Partial<Record<SfxName, SfxName[]>> = {
  wood: ['wood', 'wood2', 'wood3'],
  water: ['water', 'paddle', 'pick'],
};
const COOLDOWN: Partial<Record<SfxName, number>> = {
  motor: 1600, siren: 1600, success: 500, firework: 210, crunch: 420, hoof: 350,
  hose: 550, water: 230, wood: 90, scribble: 320, rub: 320, bubble: 90, bumper: 145,
};

// Repeated narration cancels an in-progress release instead of stacking fades.
const fades = new WeakMap<HTMLAudioElement, number>();
function gain(audio: HTMLAudioElement, value: number, ms = 0) {
  const frame = fades.get(audio);
  if (frame !== undefined) cancelAnimationFrame(frame);
  fades.delete(audio);
  if (!ms || audio.paused || typeof requestAnimationFrame !== 'function') {
    audio.volume = value;
    return;
  }
  const start = performance.now();
  const initial = audio.volume;
  const step = (now: number) => {
    const t = Math.max(0, Math.min(1, (now - start) / ms));
    audio.volume = initial + (value - initial) * t;
    if (t < 1) fades.set(audio, requestAnimationFrame(step));
    else fades.delete(audio);
  };
  fades.set(audio, requestAnimationFrame(step));
}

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
  private levels: MixLevels = { music: 1, sfx: 1, voice: 1, ambience: 1 };
  private background = false;
  private paused = false;
  private synthGain?: (level: number) => void;
  private readonly lastPlay = new Map<SfxName, number>();
  private readonly layers = new Map<Ambience, { audio: HTMLAudioElement; level: number }>();

  init(settings: { music: boolean; sfx: boolean; levels: MixLevels }): void {
    this.levels = settings.levels;
    this.musicMuted = !settings.music;
    this.sfxMuted = !settings.sfx;
    this.balanceMusic();
    this.preload();
  }

  async unlock(): Promise<void> {
    this.unlocked = true;
    this.playCurrentMusic();
    this.playLayers();
  }

  setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    if (muted) {
      this.currentMusic?.pause();
    } else {
      this.playCurrentMusic();
    }
  }

  get voiceLevel() { return this.levels.voice; }
  get effectLevel() { return this.levels.sfx * (this.narrating ? .48 : 1); }

  connectSynth(listener: (level: number) => void) {
    this.synthGain = listener;
    this.balanceMusic();
  }

  setLevels(levels: MixLevels) {
    this.levels = levels;
    this.balanceMusic();
    this.playLayers();
  }

  setNarrating(active: boolean) {
    if (this.narrating === active) return;
    this.narrating = active;
    this.balanceMusic();
  }

  private balanceMusic() {
    const ms = this.narrating ? 75 : 280;
    this.musicVolume = this.levels.music * MUSIC_VOLUME * (this.narrating ? .26 : this.riders ? .53 : 1);
    if (this.currentMusic) gain(this.currentMusic, this.musicVolume, ms);
    for (const [name, pool] of this.sfxCache) {
      for (const clip of pool) if (!clip.paused) gain(clip, this.sfxVolume(name), ms);
    }
    for (const { audio, level } of this.layers.values()) gain(audio, this.layerGain(level), ms);
    this.synthGain?.(this.sfxMuted || this.background || this.paused ? 0 : this.effectLevel);
  }

  private layerGain(level: number) {
    return level * this.levels.ambience * (this.narrating ? .24 : this.riders ? .5 : 1);
  }

  // Keep separate layers for map ambience and the passing train.
  layer(name: Ambience, level: number, rate = 1) {
    const current = this.layers.get(name);
    if (level <= 0) {
      current?.audio.pause();
      this.layers.delete(name);
      return;
    }
    if (current) {
      if (Math.abs(current.level - level) > .006) {
        current.level = level;
        gain(current.audio, this.layerGain(level), 100);
      }
      if (Math.abs(current.audio.playbackRate - rate) > .04) current.audio.playbackRate = rate;
      return;
    }
    const audio = new Audio(`assets/audio/ambience/${name}.ogg`);
    audio.loop = true;
    audio.playbackRate = rate;
    audio.volume = 0;
    this.layers.set(name, { audio, level });
    this.playLayers();
  }

  private playLayers() {
    for (const { audio, level } of this.layers.values()) {
      if (!this.unlocked || this.background || this.paused || !this.levels.ambience || document.hidden) {
        audio.pause();
      } else if (audio.paused) {
        audio.volume = 0;
        void audio.play().catch(() => {});
        gain(audio, this.layerGain(level), 300);
      }
    }
  }

  setBackground(hidden: boolean) {
    this.background = hidden;
    this.syncPlayback();
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.syncPlayback();
  }

  private syncPlayback() {
    if (this.background || this.paused) {
      this.stopEffects();
      this.currentMusic?.pause();
    } else this.playCurrentMusic();
    this.balanceMusic();
    this.playLayers();
  }

  leaveScene() {
    this.stopEffects();
    this.lastPlay.clear();
    for (const { audio } of this.layers.values()) {
      audio.pause();
      gain(audio, 0);
    }
    this.layers.clear();
    if (this.paused) this.setPaused(false);
  }

  setSfxMuted(muted: boolean): void {
    this.sfxMuted = muted;
    if (muted) this.stopEffects();
    this.balanceMusic();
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
    gain(this.currentMusic, this.musicVolume);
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
    const level = (SFX_VOLUME_OVERRIDES[name] ?? SFX_VOLUME) * this.levels.sfx;
    if (name === 'firework' && (this.narrating || this.riders)) return level * .4;
    if (name === 'whoosh' && this.riders) return level * .36;
    return this.narrating ? level * (name.startsWith('coaster-') ? .3 : .48) : level;
  }

  sfx(name: SfxName): HTMLAudioElement | undefined {
    if (this.sfxMuted || !this.levels.sfx || this.background || document.hidden || (this.paused && name !== 'click')) {
      return;
    }

    // Called from a tap/click handler; this is the first legal gesture.
    if (!this.unlocked) {
      this.unlocked = true;
      this.playCurrentMusic();
      this.playLayers();
    }

    const now = performance.now();
    if (now - (this.lastPlay.get(name) ?? -Infinity) < (COOLDOWN[name] ?? 65)) return;
    let active = 0;
    for (const pool of this.sfxCache.values()) {
      for (const clip of pool) if (!clip.paused) active++;
    }
    if (active >= 6 && name !== 'success' && !name.startsWith('coaster-')) return;
    this.lastPlay.set(name, now);
    const index = this.sfxCursor.get(name) ?? 0;
    this.sfxCursor.set(name, index + 1);
    const variants = TEXTURES[name];
    const file = variants ? variants[index % variants.length] : name;
    const audio = this.getEffect(file);
    try {
      audio.currentTime = 0;
      if (variants || name === 'pop' || name === 'bubble' || name === 'bumper' || name === 'crunch') {
        audio.preservesPitch = false;
        audio.playbackRate = [1, 1.055, .96][index % 3];
      }
      gain(audio, this.sfxVolume(file));
      void audio.play().catch(() => {
        // The WebView can reject the very first play before a gesture.
      });
      return audio;
    } catch {
      // Ignore stale audio elements.
    }
  }

  private playCurrentMusic(): void {
    if (document.hidden || this.background || this.paused || !this.unlocked || this.musicMuted || !this.currentMusic) {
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

  private getEffect(name: SfxName): HTMLAudioElement {
    const pool = this.sfxCache.get(name) ?? [];
    const idle = pool.find(a => a.paused);
    if (idle) return idle;
    if (pool.length >= (name.startsWith('coaster-') ? 1 : 2)) {
      const oldest = pool.shift()!;
      pool.push(oldest);
      return oldest;
    }
    const audio = new Audio(`assets/audio/sfx/${name}.ogg`);
    audio.preload = 'auto';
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
    this.sfxCache.set(name, pool);
    return audio;
  }

  private preload(): void {
    // Only warm the most frequent UI click sound. Music tracks and the other
    // SFX pools are created on first use so old tablets do not allocate dozens
    // of media elements during startup.
    this.getEffect('click');
  }

  private stopEffects(): void {
    for (const pool of this.sfxCache.values()) {
      for (const sound of pool) sound.pause();
    }
  }
}

export const AudioManager = new AudioManagerImpl();
