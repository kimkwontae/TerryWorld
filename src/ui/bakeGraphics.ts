import Phaser from 'phaser';
import { VIEW } from '../game/viewport';

/**
 * Bakes a static, full-screen Graphics layer into a single texture.
 *
 * Phaser's Graphics objects replay every vector command on each frame. Large
 * static backdrops (isometric playgrounds, clinic rooms, kitchens, etc.) are
 * hundreds of rounded rects and ellipses, which is expensive on old tablets.
 * Drawing them once to a Canvas texture keeps the exact same artwork while
 * reducing every frame to one textured quad.
 *
 * The layer must not contain a `fillGradientStyle` fill: Canvas textures do not
 * support Graphics gradients. Scenes that use a gradient keep using the shared
 * BackdropScene gradient behind their baked artwork instead.
 */
export function bakeSceneGraphics(
  scene: Phaser.Scene,
  graphics: Phaser.GameObjects.Graphics,
  name: string,
  depth?: number,
): Phaser.GameObjects.Image | null {
  const key = `baked-${scene.scene.key}-${name}`;
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }

  const order = scene.children.getIndex(graphics);
  const previousX = graphics.x;
  const previousY = graphics.y;
  const previousScrollX = graphics.scrollFactorX;
  const previousScrollY = graphics.scrollFactorY;
  const finalDepth = depth ?? graphics.depth;
  const finalAlpha = graphics.alpha;

  // generateTexture renders the Graphics at its own position, ignoring the
  // scene camera. Offset it by -VIEW.left / -VIEW.top so the full viewport is
  // captured, including the extra padding on wide or tall screens.
  graphics.setScrollFactor(0, 0);
  graphics.setPosition(-VIEW.left, -VIEW.top);
  graphics.generateTexture(key, VIEW.width, VIEW.height);
  graphics.setScrollFactor(previousScrollX, previousScrollY);
  graphics.setPosition(previousX, previousY);

  if (!scene.textures.exists(key)) {
    return null;
  }

  graphics.destroy();

  const image = scene.add
    .image(VIEW.left, VIEW.top, key)
    .setOrigin(0, 0)
    .setDepth(finalDepth)
    .setAlpha(finalAlpha);
  if (order >= 0) {
    scene.children.moveTo(image, order);
  }

  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    if (scene.textures.exists(key)) {
      scene.textures.remove(key);
    }
  });

  return image;
}
