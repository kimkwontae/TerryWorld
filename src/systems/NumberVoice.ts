import { Capacitor, registerPlugin } from '@capacitor/core';

interface TerriVoicePlugin {
  speak(options: { text: string }): Promise<void>;
}

const TerriVoice = registerPlugin<TerriVoicePlugin>('TerriNative');
let nativeUnavailable = false;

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
    utterance.lang = 'ko-KR';
    utterance.rate = 0.9;
    utterance.pitch = 1.15;
    const koreanVoice = window.speechSynthesis
      .getVoices()
      .find((voice) => voice.lang.toLowerCase().startsWith('ko'));
    if (koreanVoice) {
      utterance.voice = koreanVoice;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    // The visual number badge still teaches the count when TTS is unavailable.
  }
}

/**
 * Korean counting voice. Android uses the native TextToSpeech bridge because
 * WebView speechSynthesis is not guaranteed to be available there. Browser
 * previews fall back to the Web Speech API.
 */
export const NumberVoice = {
  speak(text: string): void {
    if (
      Capacitor.isNativePlatform() &&
      Capacitor.getPlatform() === 'android' &&
      !nativeUnavailable
    ) {
      void TerriVoice.speak({ text }).catch(() => {
        nativeUnavailable = true;
        speakWithWeb(text);
      });
      return;
    }
    speakWithWeb(text);
  },
};
