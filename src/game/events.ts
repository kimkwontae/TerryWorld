export const GAME_EVENTS = {
  APP_HIDDEN: 'app-hidden',
  APP_VISIBLE: 'app-visible',
  VIEWPORT_RESIZED: 'viewport-resized',
} as const;

export const SCENE_KEYS = {
  BOOT: 'BootScene',
  PRELOAD: 'PreloadScene',
  PARK: 'ParkScene',
  RESULT: 'ResultScene',
  PAUSE: 'PauseScene',
  SETTINGS: 'SettingsScene',
} as const;
