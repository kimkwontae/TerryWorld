import { Capacitor, registerPlugin } from '@capacitor/core';
import type Phaser from 'phaser';
import { language } from '../i18n/language';
import { GAME_EVENTS } from '../game/events';
import { bannerDue } from './bannerPolicy';

export type StoreState = 'free' | 'owned' | 'pending' | 'unavailable' | 'demo' | 'cancelled';
type Reply = { state: StoreState; price?: string };
interface StorePlugin {
  show(options: { placement: 'parent' | 'result'; language: string }): Promise<void>;
  hide(): Promise<void>;
  status(): Promise<Reply>;
  buy(options: { price: string }): Promise<Reply>;
}

const store = registerPlugin<StorePlugin>('FamilyStore');
export const hasStore = () => Capacitor.getPlatform() === 'android' && Capacitor.isPluginAvailable('FamilyStore');
let completions = 0;

export function resultBannerDue() {
  return hasStore() && bannerDue(++completions);
}

export function storeStatus(): Promise<Reply> {
  return hasStore() ? store.status().catch(() => ({ state: 'unavailable' })) : Promise.resolve({ state: 'demo' });
}

export function purchase(price: string): Promise<Reply> {
  return hasStore() ? store.buy({ price }).catch(() => ({ state: 'unavailable' })) : Promise.resolve({ state: 'demo' });
}

// Never move controls after an ad response. Any interruption ends this slot.
export function requestBanner(scene: Phaser.Scene, placement: 'parent' | 'result') {
  if (!hasStore() || document.hidden || document.querySelector('.exit-overlay:not([hidden])')) return;
  let active = true;
  const end = () => {
    if (!active) return;
    active = false;
    window.removeEventListener('terri-native-back', end);
    window.removeEventListener('terri-exit-open', end);
    document.removeEventListener('visibilitychange', end);
    scene.events.off(GAME_EVENTS.VIEWPORT_RESIZED, end);
    scene.events.off('pause', end);
    scene.events.off('shutdown', end);
    void store.hide().catch(() => {});
  };
  scene.events.once('shutdown', end);
  scene.events.once('pause', end);
  scene.events.once(GAME_EVENTS.VIEWPORT_RESIZED, end);
  window.addEventListener('terri-native-back', end);
  window.addEventListener('terri-exit-open', end);
  document.addEventListener('visibilitychange', end);
  void store.show({ placement, language: language() }).catch(end);
  return end;
}
