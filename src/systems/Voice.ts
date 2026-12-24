import { language, speechLocale, translate } from '../i18n/language';
import { SaveManager } from './SaveManager';
import { Capacitor } from '@capacitor/core';
import { AudioManager } from './AudioManager';
import { speechPath } from './speechPath';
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
    const voices = window.speechSynthesis.getVoices()
      .filter(voice => voice.lang.toLowerCase().startsWith(language()));
    const matchingVoice = voices.find(v => v.localService && v.lang === utterance.lang) ??
      voices.find(v => v.localService) ?? voices[0];
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    // The visual number badge still teaches the count when TTS is unavailable.
  }
}

// Vite bundles only files that exist. Missing phrases and variable amounts
// can use device speech without a failed network request or a silent pause.
const recordings = import.meta.glob<string>('./speech/*/*.mp3', {
  eager: true, import: 'default', query: '?url',
});
let playing: HTMLAudioElement | undefined;
let generation = 0;
let nativeSpeaking = false;

function releaseRecording() {
  if (!playing) return;
  playing.onended = playing.onerror = null;
  playing.pause();
  playing = undefined;
  AudioManager.setNarrating(false);
}

function stop() {
  ++generation;
  releaseRecording();
  if (nativeSpeaking) {
    nativeSpeaking = false;
    void TerriNative.stopSpeech().catch(() => {});
  }
  try { window.speechSynthesis?.cancel(); } catch { /* WebView may lack speech services. */ }
}

export const Voice = {
  stop,
  speak(source: string): void {
    stop();
    if (!SaveManager.getSettings().sfx) return;
    const token = generation;
    const text = translate(source);
    const locale = speechLocale();
    const current = () => token === generation && locale === speechLocale() && SaveManager.getSettings().sfx;
    const fallback = () => {
      if (!current()) return;
      if (Capacitor.getPlatform() === 'android') {
        nativeSpeaking = true;
        void TerriNative.speak({ text, locale }).catch(() => {
          if (current()) speakWithWeb(text);
        });
      } else speakWithWeb(text);
    };
    const url = recordings[speechPath(language(), text)];
    if (!url) return fallback();
    const clip = playing = new Audio(url);
    const finish = (failed: boolean) => {
      // A delayed error from an interrupted line must not restart old speech
      // or change the volume while a newer line is playing.
      if (playing !== clip) return;
      releaseRecording();
      if (failed) fallback();
    };
    clip.onended = () => finish(false);
    clip.onerror = () => finish(true);
    AudioManager.setNarrating(true);
    void clip.play().catch(() => finish(true));
  },
};
