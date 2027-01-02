import type { GardenSave } from '../games/garden/plants';

export interface GameResultData {
  gameId: string;
  title: string;
  message: string;
  emoji: string;
  accent?: number;
  awardSticker?: boolean;
}

export interface StickerDefinition {
  id: string;
  gameId: string;
  label: string;
  emoji: string;
  texture: string;
  color: number;
}

export type SoundChannel = 'music' | 'sfx' | 'voice' | 'ambience';
export type MixLevels = Record<SoundChannel, number>;

export interface SaveSettings {
  levels: MixLevels;
  language: 'ko' | 'en';
  music: boolean;
  sfx: boolean;
  voice: boolean;
}

export interface SaveData {
  version: number;
  settings: SaveSettings;
  playedGames: Record<string, number>;
  stickers: string[];
  lastGame?: string;
  nextMartMission?: number;
  garden?: GardenSave;
  /** Wall-clock time of the latest successful change; used to reconcile stores. */
  updatedAt: number;
}
