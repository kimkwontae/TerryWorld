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

export interface SaveSettings {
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
}
