import { Capacitor, registerPlugin } from '@capacitor/core';

interface TerriNativePlugin {
  startPin(): Promise<{ pinned: boolean }>;
  stopPin(): Promise<{ pinned: boolean }>;
  isPinned(): Promise<{ pinned: boolean }>;
}

const TerriNative = registerPlugin<TerriNativePlugin>('TerriNative');

function supported(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

/**
 * Android screen pinning ("화면 고정") bridge.
 *
 * A normal Android app cannot disable the system home gesture. Screen pinning
 * is the supported way to lock the user into the game until it is unpinned.
 */
export const KioskMode = {
  isSupported(): boolean {
    return supported();
  },

  async isPinned(): Promise<boolean> {
    if (!supported()) {
      return false;
    }
    try {
      return (await TerriNative.isPinned()).pinned;
    } catch {
      return false;
    }
  },

  async start(): Promise<boolean> {
    if (!supported()) {
      return false;
    }
    try {
      return (await TerriNative.startPin()).pinned;
    } catch {
      return false;
    }
  },

  async stop(): Promise<boolean> {
    if (!supported()) {
      return false;
    }
    try {
      return (await TerriNative.stopPin()).pinned;
    } catch {
      return false;
    }
  },
};
