import { language, speechLocale, translate } from '../i18n/language';
import { SaveManager } from './SaveManager';
import { Capacitor } from '@capacitor/core';
import { AudioManager } from './AudioManager';
import { speechSequence, voicePrompt } from './speechPath';
import { TerriNative } from './TerriNative';

function speakWithWeb(text: string): void {
  if (
    typeof window === 'undefined' ||
    typeof window.speechSynthesis === 'undefined' ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLocale();
    utterance.rate = 0.94;
    utterance.volume = AudioManager.voiceLevel;
    const voices = window.speechSynthesis.getVoices()
      .filter(voice => voice.lang.toLowerCase().startsWith(language()));
    const matchingVoice = voices.find(v => v.localService && v.lang === utterance.lang) ??
      voices.find(v => v.localService);
    if (!matchingVoice) return;
    utterance.voice = matchingVoice;
    window.speechSynthesis.speak(utterance);
  } catch {
    // The game can still show the visual cue on devices without speech services.
  }
}

const recordings = import.meta.glob<string>('./speech/*/*.mp3', {
  eager: true, import: 'default', query: '?url&no-inline',
});
let playing: HTMLAudioElement | undefined;
let nextPrompt: string | undefined;
let generation = 0;
let nativeSpeaking = false;
let keepAcrossNextSceneExit = false;
let lastPrompt: string | undefined;

function releaseRecording(keepQuiet = false) {
  if (!playing) return;
  playing.onended = playing.onerror = null;
  playing.pause();
  playing = undefined;
  if (!keepQuiet) AudioManager.setNarrating(false);
}

function stop() {
  ++generation;
  keepAcrossNextSceneExit = false;
  nextPrompt = undefined;
  releaseRecording();
  if (nativeSpeaking) {
    nativeSpeaking = false;
    void TerriNative.stopSpeech().catch(() => {});
  }
  try { window.speechSynthesis?.cancel(); } catch { /* WebView may lack speech services. */ }
}

export const Voice = {
  stop,
  /** Replay the most recent instruction so a child can listen again. */
  replay(): void {
    const prompt = nextPrompt ?? lastPrompt;
    if (prompt) Voice.speak(prompt);
  },
  // Names, prices and animal noises should not displace the current instruction.
  feedback(source: string): void {
    const guide = lastPrompt;
    Voice.speak(source);
    lastPrompt = guide;
  },
  /** Speak a stable catalog id without depending on its recording filename. */
  speakId(id: string): void {
    const source = voicePrompt(id);
    if (source) Voice.speak(source);
  },
  followId(id: string): void {
    const source = voicePrompt(id);
    if (source) Voice.follow(source);
  },
  /** Let the current success sentence finish while the game hands off to ResultScene. */
  keepForSceneChange(): void {
    keepAcrossNextSceneExit = true;
  },
  stopOnSceneExit(): void {
    lastPrompt = undefined;
    if (keepAcrossNextSceneExit) {
      keepAcrossNextSceneExit = false;
      return;
    }
    stop();
  },
  // Automatic scene changes can wait for a price or instruction. A new
  // touch still interrupts immediately and cancels any outdated prompt.
  follow(source: string): void {
    if (playing) nextPrompt = source;
    else Voice.speak(source);
  },
  speak(source: string): void {
    lastPrompt = source;
    stop();
    if (!SaveManager.getSettings().voice || !AudioManager.voiceLevel || document.hidden) return;
    const token = generation;
    const text = translate(source);
    const locale = speechLocale();
    const current = () => token === generation && locale === speechLocale() && SaveManager.getSettings().voice;
    const fallback = (remaining: string) => {
      if (!current()) return;
      if (Capacitor.getPlatform() === 'android') {
        nativeSpeaking = true;
        void TerriNative.speak({ text: remaining, locale }).catch(() => {
          if (current()) speakWithWeb(remaining);
        });
      } else speakWithWeb(remaining);
    };
    const clips = speechSequence(language(), text, recordings);
    if (!clips.length) return fallback(text);
    const play = (i: number) => {
      const clip = playing = new Audio(clips[i].url);
      clip.volume = AudioManager.voiceLevel;
      const finish = (failed: boolean) => {
        if (playing !== clip) return;
        const more = !failed && current() && i + 1 < clips.length;
        releaseRecording(more);
        if (more) return play(i + 1);
        const follow = nextPrompt;
        nextPrompt = undefined;
        if (!current()) return;
        if (failed) fallback(clips.slice(i).map(c => c.line).join('\n'));
        else if (follow) Voice.speak(follow);
      };
      clip.onended = () => finish(false);
      clip.onerror = () => finish(true);
      void clip.play().catch(() => finish(true));
    };
    AudioManager.setNarrating(true);
    play(0);
  },
};
