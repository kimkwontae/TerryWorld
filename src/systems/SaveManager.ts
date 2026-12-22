import { restoreGarden, type GardenSave } from '../games/garden/plants';
import type { SaveData, SaveSettings } from '../types';

const DB_NAME = 'terri-amusement';
const DB_VERSION = 1;
const STORE_NAME = 'save';
const SAVE_KEY = 'profile';
const LOCAL_STORAGE_KEY = 'terri-amusement-save-v1';

const DEFAULT_SAVE: SaveData = {
  version: 1,
  settings: { language: 'ko', music: true, sfx: true },
  playedGames: {},
  stickers: [],
};

function cloneDefault(): SaveData {
  return JSON.parse(JSON.stringify(DEFAULT_SAVE)) as SaveData;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(message)), timeoutMs);

    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        window.clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function normalizeSave(raw: unknown): SaveData {
  const fallback = cloneDefault();
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const value = raw as Partial<SaveData>;
  const settings = value.settings as Partial<SaveSettings> | undefined;

  return {
    version: typeof value.version === 'number' ? value.version : 1,
    settings: {
      language: settings?.language === 'en' ? 'en' : 'ko',
      music: typeof settings?.music === 'boolean' ? settings.music : true,
      sfx: typeof settings?.sfx === 'boolean' ? settings.sfx : true,
    },
    playedGames:
      value.playedGames && typeof value.playedGames === 'object'
        ? { ...value.playedGames }
        : {},
    stickers: Array.isArray(value.stickers)
      ? value.stickers.filter((item): item is string => typeof item === 'string')
      : [],
    garden: restoreGarden(value.garden),
    lastGame: typeof value.lastGame === 'string' ? value.lastGame : undefined,
  };
}

class SaveManagerImpl {
  private data: SaveData = cloneDefault();
  private db: IDBDatabase | null = null;
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) {
      return;
    }

    let loaded: SaveData | null = null;

    try {
      this.db = await withTimeout(
        this.openDatabase(),
        1500,
        'IndexedDB open timed out.',
      );
      loaded = await withTimeout(
        this.readFromDatabase(this.db),
        1500,
        'IndexedDB read timed out.',
      );
    } catch (error) {
      console.warn('[SaveManager] IndexedDB unavailable, using localStorage.', error);
    }

    if (!loaded) {
      try {
        const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
        if (raw) {
          loaded = normalizeSave(JSON.parse(raw));
        }
      } catch (error) {
        console.warn('[SaveManager] localStorage read failed.', error);
      }
    }

    this.data = loaded ?? cloneDefault();
    this.initialized = true;
    this.mirrorToLocalStorage();

    if (!loaded) {
      this.persist();
    }
  }

  get(): Readonly<SaveData> {
    return this.data;
  }

  getSettings(): Readonly<SaveSettings> {
    return this.data.settings;
  }

  saveGarden(garden: GardenSave): void {
    this.data.garden = restoreGarden(garden);
    this.persist();
  }

  setSettings(patch: Partial<SaveSettings>): void {
    this.data.settings = { ...this.data.settings, ...patch };
    this.persist();
  }

  markGamePlayed(gameId: string): number {
    const nextCount = (this.data.playedGames[gameId] ?? 0) + 1;
    this.data.playedGames[gameId] = nextCount;
    this.data.lastGame = gameId;
    this.persist();
    return nextCount;
  }

  addSticker(stickerId: string): boolean {
    if (this.data.stickers.includes(stickerId)) {
      return false;
    }
    this.data.stickers = [...this.data.stickers, stickerId];
    this.persist();
    return true;
  }

  hasSticker(stickerId: string): boolean {
    return this.data.stickers.includes(stickerId);
  }

  private persist(): void {
    this.mirrorToLocalStorage();

    if (!this.db) {
      return;
    }

    this.writeToDatabase(this.db, this.data).catch((error: unknown) => {
      console.warn('[SaveManager] IndexedDB write failed.', error);
    });
  }

  private mirrorToLocalStorage(): void {
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(this.data));
    } catch (error) {
      console.warn('[SaveManager] localStorage write failed.', error);
    }
  }

  private openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      if (typeof window.indexedDB === 'undefined') {
        reject(new Error('IndexedDB is not available.'));
        return;
      }

      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME);
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed.'));
    });
  }

  private readFromDatabase(database: IDBDatabase): Promise<SaveData | null> {
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(SAVE_KEY);

      request.onsuccess = () => {
        resolve(request.result ? normalizeSave(request.result) : null);
      };
      request.onerror = () => reject(request.error ?? new Error('IndexedDB read failed.'));
    });
  }

  private writeToDatabase(database: IDBDatabase, value: SaveData): Promise<void> {
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      store.put(value, SAVE_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () =>
        reject(transaction.error ?? new Error('IndexedDB write failed.'));
    });
  }
}

export const SaveManager = new SaveManagerImpl();
