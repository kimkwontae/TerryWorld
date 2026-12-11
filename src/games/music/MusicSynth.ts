import { WebAudioBus } from '../../systems/WebAudioBus';

/** Thin scene-facing wrapper around the app-level Web Audio bus. */
export class MusicSynth {
  note(index: number): void {
    WebAudioBus.note(index);
  }

  drum(): void {
    WebAudioBus.drum();
  }

  tambourine(): void {
    WebAudioBus.tambourine();
  }

  close(): void {
    // The shared bus lives for the whole app; the scene must not close it.
  }
}
