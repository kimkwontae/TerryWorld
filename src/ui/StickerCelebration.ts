import Phaser from 'phaser';
import type { StickerDefinition } from '../types';
import { marchers } from '../data/parkMap';
import { AudioManager } from '../systems/AudioManager';
import { canNavigate, lockNavigation } from '../systems/NavigationGuard';
import { Button } from './Button';
import { gameText } from './gameText';
import { FONT } from './theme';
import { drawToyPanel } from './toyPanel';

export interface StickerCardOptions {
  x?: number;
  y?: number;
  depth?: number;
}

export interface StickerOverlayOptions {
  sticker: StickerDefinition;
  isNew: boolean;
  title?: string;
  message?: string;
  continueLabel?: string;
  onContinue?: () => void;
  onHome: () => void;
  depth?: number;
}

function marcherKey(gameId: string): string | undefined {
  const actor = marchers[gameId];
  return actor ? `march-${actor}` : undefined;
}

/** The shared big sticker medal used by results and reward overlays. */
export function createStickerBadge(
  scene: Phaser.Scene,
  sticker: StickerDefinition,
  x: number,
  y: number,
  size = 120,
): Phaser.GameObjects.Container {
  const badge = scene.add.container(x, y);
  const ring = scene.add
    .circle(0, 0, size * 0.57, 0xfffbe8)
    .setStrokeStyle(Math.max(4, size * 0.055), 0xffc02b);
  const tint = scene.add.circle(0, 0, size * 0.46, sticker.color, 0.18);
  const icon = scene.add
    .image(0, 0, sticker.texture)
    .setDisplaySize(size * 0.8, size * 0.8);
  badge.add([ring, tint, icon]);
  return badge;
}

/** Sticker's parade character; returns undefined when that sheet is unavailable. */
export function createStickerMarcher(
  scene: Phaser.Scene,
  sticker: StickerDefinition,
  x: number,
  y: number,
  scale = 1,
): Phaser.GameObjects.Sprite | undefined {
  const key = marcherKey(sticker.gameId);
  if (!key || !scene.textures.exists(key)) return undefined;
  return scene.add
    .sprite(x, y, key, 8)
    .setOrigin(0.5, 0.91)
    .setDisplaySize(96 * scale, 115 * scale);
}

function addSparkles(
  scene: Phaser.Scene,
  parent: Phaser.GameObjects.Container,
  x: number,
  y: number,
  color: number,
): void {
  const colors = [color, 0xffc02b, 0xf472b6, 0x60a5fa];
  for (let index = 0; index < 10; index += 1) {
    const angle = (index / 10) * Math.PI * 2;
    const star = scene.add
      .image(x, y, 'star')
      .setDisplaySize(26, 26)
      .setTint(colors[index % colors.length])
      .setAlpha(0.95);
    parent.add(star);
    scene.tweens.add({
      targets: star,
      x: x + Math.cos(angle) * (112 + (index % 3) * 24),
      y: y + Math.sin(angle) * (86 + (index % 3) * 18),
      angle: 140,
      alpha: 0,
      scaleX: 0.4,
      scaleY: 0.4,
      duration: 680 + index * 22,
      delay: 120,
      ease: 'Quad.out',
      onComplete: () => star.destroy(),
    });
  }
}

/**
 * Shared result-row sticker card: medal, label, parade friend and pop-in
 * animation. Callers add the returned container automatically to the scene.
 */
export function createStickerCard(
  scene: Phaser.Scene,
  sticker: StickerDefinition,
  isNew: boolean,
  options: StickerCardOptions = {},
): Phaser.GameObjects.Container {
  const card = scene.add
    .container(options.x ?? 640, options.y ?? 438)
    .setDepth(options.depth ?? 5);

  const background = scene.add.graphics();
  drawToyPanel(background, -270, -70, 540, 140, 34, 0xffffff);
  background.lineStyle(5, sticker.color, 0.48);
  background.strokeRoundedRect(-260, -60, 520, 120, 28);

  const badge = createStickerBadge(scene, sticker, -182, 0, 88);
  const marcher = createStickerMarcher(scene, sticker, 182, 38, 0.94);
  if (marcher) marcher.setFlipX(true);

  const title = gameText(scene, 4, -18, sticker.label, {
      fontFamily: FONT,
      fontSize: '28px',
      color: '#1e293b',
    })
    .setOrigin(0.5)
    .fitTo(218);
  const subtitle = gameText(
    scene,
    4,
    24,
    isNew ? '새 친구가 퍼레이드에 합류해요!' : '스티커를 또 만났어요!',
    {
      fontFamily: FONT,
      fontSize: '18px',
      color: isNew ? '#0f766e' : '#64748b',
    },
  )
    .setOrigin(0.5)
    .fitTo(236);

  card.add([background, badge]);
  if (marcher) card.add(marcher);
  card.add([title, subtitle]);

  if (isNew) {
    badge.setScale(0.2);
    scene.tweens.add({
      targets: badge,
      scaleX: 1,
      scaleY: 1,
      duration: 440,
      delay: 180,
      ease: 'Back.easeOut',
    });
    if (marcher) {
      marcher.setAlpha(0).setX(240);
      scene.tweens.add({
        targets: marcher,
        x: 182,
        alpha: 1,
        duration: 440,
        delay: 280,
        ease: 'Back.easeOut',
      });
      scene.tweens.add({
        targets: marcher,
        y: marcher.y - 11,
        duration: 240,
        delay: 760,
        yoyo: true,
        repeat: 2,
        ease: 'Quad.easeOut',
      });
    }
    addSparkles(scene, card, -182, 0, sticker.color);
  } else {
    card.setScale(0.96);
    scene.tweens.add({
      targets: card,
      scaleX: 1,
      scaleY: 1,
      duration: 300,
      ease: 'Back.easeOut',
    });
  }
  scene.tweens.add({
    targets: badge,
    angle: { from: -4, to: 4 },
    duration: 900,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.inOut',
  });
  return card;
}

/**
 * Shared first-sticker celebration: praise title, huge animated sticker,
 * the parade marcher joining, and replay/home choices.
 */
export function showStickerCelebrationOverlay(
  scene: Phaser.Scene,
  options: StickerOverlayOptions,
): Phaser.GameObjects.Container {
  const depth = options.depth ?? 2500;
  const layer = scene.add.container(0, 0).setDepth(depth);
  const dim = scene.add
    .rectangle(640, 360, 4096, 4096, 0x0f172a, 0.48)
    .setInteractive();
  const card = scene.add.container(640, 360);

  const panel = scene.add.graphics();
  drawToyPanel(panel, -340, -232, 680, 464, 40, 0xfffaf0);
  panel.lineStyle(6, options.sticker.color, 0.7);
  panel.strokeRoundedRect(-324, -216, 648, 432, 30);

  const title = gameText(
    scene,
    0,
    -186,
    options.title ?? (options.isNew ? '새 스티커를 받았어요!' : '스티커를 만났어요!'),
    { fontFamily: FONT, fontSize: '36px', color: '#14507a' },
  )
    .setOrigin(0.5)
    .fitTo(608);

  const badge = createStickerBadge(scene, options.sticker, -112, -48, 174);
  const marcher = createStickerMarcher(scene, options.sticker, 128, 58, 1.45);
  if (marcher) marcher.setFlipX(true);

  const join = options.isNew
    ? gameText(scene, 0, 74, '새 친구가 퍼레이드에 합류해요!', {
        fontFamily: FONT,
        fontSize: '21px',
        color: '#0f766e',
      })
        .setOrigin(0.5)
        .fitTo(560)
    : null;
  const label = gameText(scene, 0, join ? 108 : 92, options.sticker.label, {
      fontFamily: FONT,
      fontSize: '32px',
      color: '#1e293b',
    })
    .setOrigin(0.5)
    .fitTo(570);
  const message = options.message
    ? gameText(scene, 0, join ? 142 : 130, options.message, {
        fontFamily: FONT,
        fontSize: '19px',
        color: '#475569',
      })
        .setOrigin(0.5)
        .fitTo(580)
    : null;

  card.add([panel, title, badge]);
  if (marcher) card.add(marcher);
  if (join) card.add(join);
  card.add(label);
  if (message) card.add(message);

  const run = (action: () => void) => () => {
    if (!canNavigate()) return;
    lockNavigation();
    AudioManager.sfx('click');
    action();
  };

  if (options.onContinue) {
    const again = new Button(
      scene,
      -142,
      options.message ? 196 : 188,
      262,
      62,
      options.continueLabel ?? '다시 놀기',
      run(options.onContinue),
      {
        icon: 'replay',
        fill: 0xa9e3bd,
        hoverFill: 0xcdf2d8,
        textColor: '#14532d',
        fontSize: 24,
        strokeColor: 0x6fae86,
        strokeWidth: 3,
        radius: 22,
      },
    );
    const home = new Button(
      scene,
      142,
      options.message ? 196 : 188,
      262,
      62,
      '놀이동산으로',
      run(options.onHome),
      {
        icon: 'home',
        fill: 0xbfdbfe,
        hoverFill: 0xdbeafe,
        textColor: '#1e3a8a',
        fontSize: 23,
        strokeColor: 0x93c5fd,
        strokeWidth: 3,
        radius: 22,
      },
    );
    card.add([again, home]);
  } else {
    const home = new Button(
      scene,
      0,
      options.message ? 196 : 188,
      280,
      62,
      '놀이동산으로',
      run(options.onHome),
      {
        icon: 'home',
        fill: 0xbfdbfe,
        hoverFill: 0xdbeafe,
        textColor: '#1e3a8a',
        fontSize: 25,
        strokeColor: 0x93c5fd,
        strokeWidth: 3,
        radius: 22,
      },
    );
    card.add(home);
  }

  layer.add([dim, card]);
  dim.setAlpha(0);
  card.setScale(0.86);
  scene.tweens.add({ targets: dim, alpha: 0.48, duration: 180 });
  scene.tweens.add({
    targets: card,
    scaleX: 1,
    scaleY: 1,
    duration: 360,
    ease: 'Back.easeOut',
  });
  badge.setScale(0.2);
  scene.tweens.add({
    targets: badge,
    scaleX: 1,
    scaleY: 1,
    duration: 460,
    delay: 160,
    ease: 'Back.easeOut',
  });
  if (marcher) {
    marcher.setAlpha(0).setX(250);
    scene.tweens.add({
      targets: marcher,
      x: 128,
      alpha: 1,
      duration: 460,
      delay: 300,
      ease: 'Back.easeOut',
    });
    scene.tweens.add({
      targets: marcher,
      y: marcher.y - 12,
      duration: 240,
      delay: 820,
      yoyo: true,
      repeat: 3,
      ease: 'Quad.easeOut',
    });
  }
  addSparkles(scene, card, -112, -48, options.sticker.color);
  scene.tweens.add({
    targets: badge,
    angle: { from: -4, to: 4 },
    duration: 950,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.inOut',
  });
  return layer;
}
