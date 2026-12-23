import { registerPlugin } from '@capacitor/core';

interface TerriNativePlugin {
  startPin(): Promise<{ pinned: boolean }>;
  stopPin(): Promise<{ pinned: boolean }>;
  isPinned(): Promise<{ pinned: boolean }>;
  exitApp(): Promise<void>;
  stopSpeech(): Promise<void>;
  speak(options: { text: string; locale: string }): Promise<void>;
}

export const TerriNative = registerPlugin<TerriNativePlugin>('TerriNative');
