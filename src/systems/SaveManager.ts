import { restoreGarden, type GardenSave } from '../games/garden/plants';
import type { SaveData, SaveSettings } from '../types';
import { cloneDefault, normalizeSave, reconcileSaves } from './saveData';

const DB_NAME = 'terri-amusement';
const DB_VERSION = 1;
const STORE_NAME = 'save';
const SAVE_KEY = 'profile';
const LOCAL_STORAGE_KEY = 'terri-amusement-save-v1';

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

class SaveManagerImpl {
  private data: SaveData = cloneDefault();
  private db: IDBDatabase | null = null;
  private initialized = false;
  private dbWriteInFlight = false;
  private dbDirty = false;
  private retryTimer: number | null = null;
  private retryDelay = 1000;

  async init(): Promise<void> {
    if (this.initialized) {
      return;
    }

    let database: SaveData | null = null;
    let local: SaveData | null = null;

    try {
      this.db = await withTimeout(
        this.openDatabase(),
        1500,
        'IndexedDB open timed out.',
      );
      database = await withTimeout(
        this.readFromDatabase(this.db),
        1500,
        'IndexedDB read timed out.',
      );
    } catch (error) {
      console.warn('[SaveManager] IndexedDB unavailable, using localStorage.', error);
      this.db = null;
    }

    try {
      const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        local = normalizeSave(JSON.parse(raw));
      }
    } catch (error) {
      console.warn('[SaveManager] localStorage read failed.', error);
    }

    const reconciled = reconcileSaves(database, local);
    this.data = reconciled.save;
    this.initialized = true;

    // Do not timestamp a stale or empty local copy when the database timed out.
    if (this.db && (reconciled.source === 'merged' || reconciled.source === 'local')) {
      this.persist();
    } else if (database) {
      this.mirrorToLocalStorage();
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

  recordCompletion(gameId: string, stickerId?: string, nextMartMission?: number) {
    const nextCount = (this.data.playedGames[gameId] ?? 0) + 1;
    this.data.playedGames[gameId] = nextCount;
    this.data.lastGame = gameId;
    if (gameId === 'mart') this.data.nextMartMission = nextMartMission;
    const isNew = !!stickerId && !this.data.stickers.includes(stickerId);
    if (isNew) this.data.stickers = [...this.data.stickers, stickerId];
    this.persist();
    return { playCount: nextCount, isNew };
  }

  hasSticker(stickerId: string): boolean {
    return this.data.stickers.includes(stickerId);
  }

  private persist(): void {
    this.data.updatedAt = Math.max(Date.now(), this.data.updatedAt + 1);
    this.mirrorToLocalStorage();
    if (!this.db) {
      return;
    }
    this.dbDirty = true;
    if (!this.dbWriteInFlight) {
      void this.flushToDatabase();
    }
  }

  private async flushToDatabase(): Promise<void> {
    if (!this.db || !this.dbDirty || this.dbWriteInFlight) {
      return;
    }
    this.dbWriteInFlight = true;
    this.dbDirty = false;
    try {
      await this.writeToDatabase(this.db, this.data);
      this.retryDelay = 1000;
      if (this.retryTimer !== null) {
        window.clearTimeout(this.retryTimer);
        this.retryTimer = null;
      }
    } catch (error) {
      console.warn('[SaveManager] IndexedDB write failed; retrying.', error);
      this.dbDirty = true;
      this.scheduleRetry();
    } finally {
      this.dbWriteInFlight = false;
      if (this.dbDirty && this.retryTimer === null) {
        void this.flushToDatabase();
      }
    }
  }

  private scheduleRetry(): void {
    if (this.retryTimer !== null) {
      return;
    }
    this.retryTimer = window.setTimeout(() => {
      this.retryTimer = null;
      void this.flushToDatabase();
    }, this.retryDelay);
    this.retryDelay = Math.min(this.retryDelay * 2, 8000);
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
      transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB read aborted.'));
      request.onerror = () => reject(request.error ?? new Error('IndexedDB read failed.'));
    });
  }

  private writeToDatabase(database: IDBDatabase, value: SaveData): Promise<void> {
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      // put() snapshots synchronously via the structured clone algorithm.
      store.put(value, SAVE_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onabort = transaction.onerror = () =>
        reject(transaction.error ?? new Error('IndexedDB write failed.'));
    });
  }
}

export const SaveManager = new SaveManagerImpl();
