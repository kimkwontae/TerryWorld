import { Capacitor, registerPlugin } from '@capacitor/core';
import { SaveManager } from './SaveManager';

interface TerriTtsPlugin {
  speak(options: { text: string }): Promise<{ spoken: boolean }>;
  stop(): Promise<void>;
  isAvailable(): Promise<{ available: boolean }>;
}

const TerriTts = registerPlugin<TerriTtsPlugin>('TerriTts');

function supported(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

class VoiceManagerImpl {
  isSupported(): boolean {
    return supported();
  }

  speak(text: string): void {
    if (!supported() || !SaveManager.getSettings().voice) {
      return;
    }
    void TerriTts.speak({ text }).catch(() => {
      // A device without a Korean TTS voice simply stays silent.
    });
  }

  stop(): void {
    if (!supported()) {
      return;
    }
    void TerriTts.stop().catch(() => {
      // Ignore stop failures.
    });
  }
}

export const VoiceManager = new VoiceManagerImpl();
