export interface SavedDrawing {
  id: string;
  dataUrl: string;
  createdAt: number;
}

export const DRAWINGS_STORAGE_KEY = 'terri-amusement-drawings-v1';
export const MAX_DRAWINGS = 8;

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function defaultStorage(): StorageLike | undefined {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    // Storage can be unavailable in private or restricted WebViews.
  }
  return undefined;
}

const isDrawing = (value: string) => /^data:image\/(jpeg|png|webp);base64,[a-z0-9+/]+=*$/i.test(value);

export function parseDrawings(raw: unknown): SavedDrawing[] {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .flatMap((item) => {
      const { id, dataUrl, createdAt } = item;
      if (
        typeof id !== 'string' ||
        typeof dataUrl !== 'string' ||
        !isDrawing(dataUrl) ||
        typeof createdAt !== 'number' ||
        !Number.isFinite(createdAt)
      ) {
        return [];
      }
      return [{ id, dataUrl, createdAt }];
    })
    .slice(0, MAX_DRAWINGS);
}

export function addDrawing(
  drawings: SavedDrawing[],
  drawing: SavedDrawing,
  max = MAX_DRAWINGS,
): SavedDrawing[] {
  return [drawing, ...drawings.filter((item) => item.id !== drawing.id)].slice(0, max);
}

export function loadDrawings(storage: StorageLike | undefined = defaultStorage()): SavedDrawing[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(DRAWINGS_STORAGE_KEY);
    if (!raw) return [];
    return parseDrawings(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function storeDrawing(
  dataUrl: string,
  now = Date.now(),
  storage: StorageLike | undefined = defaultStorage(),
): SavedDrawing | undefined {
  if (!storage || !isDrawing(dataUrl)) return undefined;
  const drawing: SavedDrawing = {
    id: `drawing-${now}`,
    dataUrl,
    createdAt: now,
  };
  const next = addDrawing(loadDrawings(storage), drawing);
  try {
    storage.setItem(DRAWINGS_STORAGE_KEY, JSON.stringify(next));
    return drawing;
  } catch {
    return undefined;
  }
}
