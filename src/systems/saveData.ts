import { restoreGarden } from '../games/garden/plants.ts';
import type { SaveData, SaveSettings } from '../types/index.ts';

export function cloneDefault(): SaveData {
  return JSON.parse(JSON.stringify(DEFAULT_SAVE)) as SaveData;
}

export const DEFAULT_SAVE: SaveData = {
  version: 2,
  settings: { language: 'ko', music: true, sfx: true, voice: true },
  playedGames: {},
  stickers: [],
  updatedAt: 0,
};

export function normalizeSave(raw: unknown): SaveData {
  const fallback = cloneDefault();
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const value = raw as Partial<SaveData>;
  const settings = value.settings as Partial<SaveSettings> | undefined;

  const playedGames: Record<string, number> = {};
  if (value.playedGames && typeof value.playedGames === 'object') {
    for (const [id, count] of Object.entries(value.playedGames)) {
      if (typeof count === 'number' && Number.isFinite(count) && count > 0) {
        playedGames[id] = Math.floor(count);
      }
    }
  }
  const sfx = typeof settings?.sfx === 'boolean' ? settings.sfx : true;
  return {
    version: 2,
    settings: {
      language: settings?.language === 'en' ? 'en' : 'ko',
      music: typeof settings?.music === 'boolean' ? settings.music : true,
      sfx,
      // Older saves used the sfx flag for both effects and voice.
      voice: typeof settings?.voice === 'boolean' ? settings.voice : sfx,
    },
    playedGames,
    stickers: Array.isArray(value.stickers)
      ? Array.from(new Set(value.stickers.filter((item): item is string => typeof item === 'string')))
      : [],
    garden: restoreGarden(value.garden),
    lastGame: typeof value.lastGame === 'string' ? value.lastGame : undefined,
    nextMartMission: typeof value.nextMartMission === 'number' && Number.isSafeInteger(value.nextMartMission)
      && value.nextMartMission >= 0 ? value.nextMartMission : undefined,
    updatedAt:
      typeof value.updatedAt === 'number' && Number.isFinite(value.updatedAt)
        ? value.updatedAt
        : 0,
  };
}

export interface ReconcileResult {
  save: SaveData;
  source: 'db' | 'local' | 'merged' | 'none';
}

/**
 * Reconcile the two offline stores without throwing newer progress away.
 * Timestamped saves pick the newest copy. Legacy saves (before updatedAt) are
 * merged conservatively so stickers and play counts are never lost.
 */
export function reconcileSaves(
  database: SaveData | null,
  local: SaveData | null,
): ReconcileResult {
  if (!database && !local) {
    return { save: cloneDefault(), source: 'none' };
  }
  if (!database) {
    return { save: local!, source: 'local' };
  }
  if (!local) {
    return { save: database, source: 'db' };
  }
  if (database.updatedAt > local.updatedAt) {
    return { save: database, source: 'db' };
  }
  if (local.updatedAt > database.updatedAt) {
    return { save: local, source: 'local' };
  }
  // Legacy saves and multiple writes within a millisecond can tie.
  // Merge progress and prefer settings from the more active copy.
  const stickers = Array.from(new Set([...database.stickers, ...local.stickers]));
  const playedGames: Record<string, number> = { ...database.playedGames };
  for (const [id, count] of Object.entries(local.playedGames)) {
    playedGames[id] = Math.max(playedGames[id] ?? 0, count);
  }
  const score = (save: SaveData) =>
    save.stickers.length * 100 +
    Object.values(save.playedGames).reduce((sum, count) => sum + count, 0);
  const preferred = score(local) >= score(database) ? local : database;
  return {
    save: {
      ...preferred,
      version: 2,
      stickers,
      playedGames,
      garden: preferred.garden ?? database.garden ?? local.garden,
      updatedAt: Math.max(database.updatedAt, local.updatedAt),
    },
    source: 'merged',
  };
}

