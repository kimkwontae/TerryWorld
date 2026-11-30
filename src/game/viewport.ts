import type Phaser from 'phaser';

export const BASE_WIDTH = 1280;
export const BASE_HEIGHT = 720;

export interface ViewportInfo {
  /** Full game width in design units. */
  width: number;
  /** Full game height in design units. */
  height: number;
  /** Extra world space on each side of the 1280-wide safe area. */
  padX: number;
  /** Extra world space above and below the 720-high safe area. */
  padY: number;
  /** World-space left edge of the full canvas. */
  left: number;
  /** World-space top edge of the full canvas. */
  top: number;
}

function readScreenSize(): { width: number; height: number } {
  const container = document.getElementById('game-container');
  const width = container?.clientWidth || window.innerWidth || BASE_WIDTH;
  const height = container?.clientHeight || window.innerHeight || BASE_HEIGHT;
  return { width: Math.max(1, width), height: Math.max(1, height) };
}

export const VIEW: ViewportInfo = {
  width: BASE_WIDTH,
  height: BASE_HEIGHT,
  padX: 0,
  padY: 0,
  left: 0,
  top: 0,
};

/**
 * Keep the original 1280x720 design fully visible, but grow the game world to
 * the device aspect ratio so there are never black letterbox bars.
 */
export function refreshViewport(): ViewportInfo {
  const screen = readScreenSize();
  const aspect = screen.width / screen.height;
  const baseAspect = BASE_WIDTH / BASE_HEIGHT;

  if (aspect >= baseAspect) {
    VIEW.width = Math.max(BASE_WIDTH, Math.round(BASE_HEIGHT * aspect));
    VIEW.height = BASE_HEIGHT;
  } else {
    VIEW.width = BASE_WIDTH;
    VIEW.height = Math.max(BASE_HEIGHT, Math.round(BASE_WIDTH / aspect));
  }

  VIEW.padX = (VIEW.width - BASE_WIDTH) / 2;
  VIEW.padY = (VIEW.height - BASE_HEIGHT) / 2;
  VIEW.left = -VIEW.padX;
  VIEW.top = -VIEW.padY;
  return VIEW;
}

refreshViewport();

/**
 * Centers the original 1280x720 safe area inside the wider/taller game world.
 * Scenes call this once in create() so all existing coordinates stay valid.
 */
export function applyViewportCamera(scene: Phaser.Scene): void {
  scene.cameras.main.setScroll(VIEW.left, VIEW.top);
}
