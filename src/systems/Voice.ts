import { language, speechLocale, translate } from '../i18n/language';
import { SaveManager } from './SaveManager';
import { Capacitor } from '@capacitor/core';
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
    utterance.rate = 0.9;
    utterance.pitch = 1.15;
    const matchingVoice = window.speechSynthesis
      .getVoices()
      .find((voice) => voice.lang.toLowerCase().startsWith(language()));
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    // The visual number badge still teaches the count when TTS is unavailable.
  }
}

/**
 * Android uses the native TextToSpeech bridge because WebView
 * speechSynthesis is not guaranteed to be available there. Browser previews
 * fall back to the Web Speech API.
 */
export const Voice = {
  speak(text: string): void {
    if (!SaveManager.getSettings().sfx) return;
    text = translate(text);
    const locale = speechLocale();
    if (
      Capacitor.isNativePlatform() &&
      Capacitor.getPlatform() === 'android'
    ) {
      void TerriNative.speak({ text, locale }).catch(() => {
        if (locale === speechLocale()) speakWithWeb(text);
      });
      return;
    }
    speakWithWeb(text);
  },
};
