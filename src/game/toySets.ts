import Phaser from 'phaser';
import { GAME_EVENTS } from './events';
import { VIEW } from './viewport';

export function loadSet(scene: Phaser.Scene, key: string): void {
  if (!scene.textures.exists(key)) scene.load.image(key, `assets/toy/${key}.webp`);
  // Only the hub set is shared with the loading and results scenes.
  if (key !== 'scene-park') {
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.textures.remove(key));
  }
}

// Preserve the play surface and hit areas in the center. On extra-wide phones
// or unfolded tablets, stretch only the painted margins outside 1280 x 720.
export function showSet(scene: Phaser.Scene, key: string) {
  const set = scene.add.image(640, 360, key).setDepth(-10);
  const edges = [-1, 1].map(side => ({
    side,
    strip: scene.add.image(0, 0, key).setOrigin(0).setDepth(-9),
  }));
  const resize = () => {
    const w = (set.width - 1280) / 2;
    const h = (set.height - 720) / 2;
    for (const { side, strip } of edges) {
      if (!set.visible) {
        strip.setVisible(false);
      } else if (VIEW.padX > w) {
        const x = side < 0 ? 0 : set.width - w;
        const scale = VIEW.padX / w;
        strip.setVisible(true).setCrop(x, 0, w, set.height).setScale(scale, 1)
          .setPosition(side < 0 ? VIEW.left : 1280 - x * scale, -h);
      } else if (VIEW.padY > h) {
        const y = side < 0 ? 0 : set.height - h;
        const scale = VIEW.padY / h;
        strip.setVisible(true).setCrop(0, y, set.width, h).setScale(1, scale)
          .setPosition(-w, side < 0 ? VIEW.top : 720 - y * scale);
      } else {
        strip.setVisible(false);
      }
    }
  };
  resize();
  scene.events.on(GAME_EVENTS.VIEWPORT_RESIZED, resize);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(GAME_EVENTS.VIEWPORT_RESIZED, resize);
  });
  return (visible: boolean, alpha = 1) => {
    set.setVisible(visible).setAlpha(alpha);
    for (const { strip } of edges) strip.setAlpha(alpha);
    resize();
  };
}
