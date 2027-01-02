import { restoreGarden } from '../games/garden/plants.ts';
import type { SaveData, SaveSettings } from '../types/index.ts';

export function cloneDefault(): SaveData {
  return JSON.parse(JSON.stringify(DEFAULT_SAVE)) as SaveData;
}

export const DEFAULT_SAVE: SaveData = {
  version: 2,
  settings: { levels: { music: 1, sfx: 1, voice: 1, ambience: 1 }, language: 'ko', music: true, sfx: true, voice: true },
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

  const levels = fallback.settings.levels;
  for (const channel of Object.keys(levels) as (keyof typeof levels)[]) {
    const level = settings?.levels?.[channel];
    if (typeof level === 'number' && Number.isFinite(level)) {
      levels[channel] = Math.min(1, Math.max(0, level));
    } else if (channel === 'ambience' && settings?.sfx === false) {
      levels.ambience = 0;
    }
  }

  const playedGames: Record<string, number> = {};
  if (value.playedGames && typeof value.playedGames === 'object') {
    for (const [id, count] of Object.entries(value.playedGames)) {
      if (typeof count === 'number' && Number.isFinite(count) && count >= 1 && count < Number.MAX_SAFE_INTEGER) {
        playedGames[id] = Math.floor(count);
      }
    }
  }
  const sfx = typeof settings?.sfx === 'boolean' ? settings.sfx : true;
  return {
    version: 2,
    settings: {
      levels,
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
      typeof value.updatedAt === 'number' && Number.isSafeInteger(value.updatedAt) && value.updatedAt >= 0 && value.updatedAt < Number.MAX_SAFE_INTEGER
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
  // A missed write or an IndexedDB timeout can leave the newer store with
  // only part of the album. Stickers and completion counts only ever grow.
  const newer = database.updatedAt === local.updatedAt ? null :
    (database.updatedAt > local.updatedAt ? database : local);
  const older = newer === local ? database : local;
  const missingSpecies = older.garden?.book.filter(id => !newer?.garden?.book.includes(id)) ?? [];
  if (newer && !missingSpecies.length && older.stickers.every(id => newer.stickers.includes(id))
    && Object.entries(older.playedGames).every(([id, n]) => (newer.playedGames[id] ?? 0) >= n)
    && (!older.garden || newer.garden)
    && (older.nextMartMission === undefined || newer.nextMartMission !== undefined)) {
    return { save: newer, source: newer === database ? 'db' : 'local' };
  }
  const stickers = Array.from(new Set([...(newer ?? database).stickers, ...older.stickers]));
  const playedGames: Record<string, number> = { ...database.playedGames };
  for (const [id, count] of Object.entries(local.playedGames)) {
    playedGames[id] = Math.max(playedGames[id] ?? 0, count);
  }
  const score = (save: SaveData) =>
    save.stickers.length * 100 +
    Object.values(save.playedGames).reduce((sum, count) => sum + count, 0);
  const preferred = newer ?? (score(local) >= score(database) ? local : database);
  const garden = preferred.garden ?? database.garden ?? local.garden;
  return {
    save: {
      ...preferred,
      version: 2,
      stickers,
      playedGames,
      nextMartMission: preferred.nextMartMission ?? database.nextMartMission ?? local.nextMartMission,
      garden: garden && {
        ...garden,
        book: Array.from(new Set([...garden.book, ...(database.garden?.book ?? []), ...(local.garden?.book ?? [])])),
      },
      updatedAt: Math.max(database.updatedAt, local.updatedAt),
    },
    source: 'merged',
  };
}
