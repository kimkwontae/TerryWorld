import { WebAudioBus } from '../../systems/WebAudioBus';

/** Thin scene-facing wrapper around the app-level Web Audio bus. */
export class MusicSynth {
  note(index: number, volume = 1): void {
    WebAudioBus.note(index, volume);
  }

  drum(volume = 1): void {
    WebAudioBus.drum(volume);
  }

  tambourine(volume = 1): void {
    WebAudioBus.tambourine(volume);
  }

  close(): void {
    // The shared bus lives for the whole app; the scene must not close it.
  }
}
