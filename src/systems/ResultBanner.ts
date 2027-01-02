import { Capacitor, registerPlugin } from '@capacitor/core';
import type Phaser from 'phaser';
import { language } from '../i18n/language';
import { GAME_EVENTS } from '../game/events';
import { ResultCounter } from './bannerPolicy';

interface BannerPlugin {
  show(options: { language: string }): Promise<void>;
  hide(): Promise<void>;
}

const banner = registerPlugin<BannerPlugin>('ResultBanner');
const results = new ResultCounter();
export const hasResultBanner = () => Capacitor.getPlatform() === 'android' && Capacitor.isPluginAvailable('ResultBanner');

// Never move controls after an ad response. Any interruption ends this slot.
export function requestResultBanner(scene: Phaser.Scene, result: object): void {
  if (!hasResultBanner() || !results.due(result)) return;
  if (!navigator.onLine || document.hidden || document.querySelector('.exit-overlay:not([hidden])')) return;
  let active = true;
  const end = () => {
    if (!active) return;
    active = false;
    window.removeEventListener('terri-native-back', end);
    window.removeEventListener('terri-exit-open', end);
    window.removeEventListener('offline', end);
    document.removeEventListener('visibilitychange', end);
    scene.events.off(GAME_EVENTS.VIEWPORT_RESIZED, end);
    scene.events.off('pause', end);
    scene.events.off('shutdown', end);
    void banner.hide().catch(() => {});
  };
  scene.events.once('shutdown', end);
  scene.events.once('pause', end);
  scene.events.once(GAME_EVENTS.VIEWPORT_RESIZED, end);
  window.addEventListener('terri-native-back', end);
  window.addEventListener('terri-exit-open', end);
  window.addEventListener('offline', end);
  document.addEventListener('visibilitychange', end);
  void banner.show({ language: language() }).catch(end);
}
