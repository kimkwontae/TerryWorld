import Phaser from 'phaser';
import { AudioManager } from '../../systems/AudioManager';
import { getStickerForGame } from '../../systems/RewardManager';
import { Button } from '../../ui/Button';
import { gameText } from '../../ui/gameText';
import { UI, FONT } from '../../ui/theme';
import { drawToyPanel } from '../../ui/toyPanel';
import { createStickerBadge, createStickerMarcher } from '../../ui/StickerCelebration';
import { VIEW } from '../../game/viewport';

export const PARTICLE_COLORS = [
  0xff7185,
  0xf97316,
  0xfacc15,
  0x22c55e,
  0x38bdf8,
  0xa855f7,
  0xf472b6,
  0xffffff,
];

export function createHospitalRewardOverlay(
  scene: Phaser.Scene,
  onContinue: () => void,
  onHome: () => void,
): {
  overlay: Phaser.GameObjects.Container;
  fxLayer: Phaser.GameObjects.Container;
} {

    const overlay = scene.add.container(0, 0).setDepth(1500);
    const dim = scene.add
      .rectangle(640, 360, VIEW.width + 240, VIEW.height + 240, 0x0f172a, 0.42)
      .setInteractive();
    const card = scene.add.container(640, 360);

    const graphics = scene.add.graphics();
    drawToyPanel(graphics, -360, -266, 720, 532, 36, 0xfffaf0);
    graphics.lineStyle(6, 0x14b8a6, 0.7);
    graphics.strokeRoundedRect(-344, -250, 688, 500, 30);

    const title = gameText(scene, 0, -203, '동물 의사 선생님!', {
        fontFamily: FONT,
        fontSize: UI.title,
        color: '#14507a',
      })
      .setOrigin(0.5).fitTo(624);

    const sticker = getStickerForGame('animal-hospital')!;
    const badge = createStickerBadge(scene, sticker, -76, -76, 142);
    badge.setScale(0.2);
    scene.tweens.add({
      targets: badge,
      scaleX: 1,
      scaleY: 1,
      duration: 420,
      delay: 140,
      ease: 'Back.easeOut',
    });
    scene.tweens.add({
      targets: badge,
      angle: { from: -4, to: 4 },
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    });
    const marcher = createStickerMarcher(scene, sticker, 110, -8, 1.17);
    if (marcher) {
      marcher.setFlipX(true).setAlpha(0).setX(250);
      scene.tweens.add({ targets: marcher, x: 110, alpha: 1, duration: 420, delay: 260, ease: 'Back.easeOut' });
      scene.tweens.add({ targets: marcher, y: marcher.y - 7, duration: 300, delay: 720, yoyo: true, repeat: 4, ease: 'Sine.inOut' });
    }
    const label = gameText(scene, 0, 33, '동물 의사 스티커를 받았어요!', {
        fontFamily: FONT,
        fontSize: UI.body,
        color: '#0f766e',
      })
      .setOrigin(0.5).fitTo(624);
    const message = gameText(scene, 0, 83, '동물 친구를 돌봐 줘서 고마워요!', {
        fontFamily: FONT,
        fontSize: UI.body,
        color: '#475569',
      })
      .setOrigin(0.5).fitTo(624);

    const continueButton = new Button(
      scene,
      -154,
      174,
      UI.actionWidth,
      UI.actionHeight,
      '계속 놀기',
      onContinue,
      {
        fill: 0xa9e3bd,
        hoverFill: 0xcdf2d8,
        textColor: '#14532d',
        strokeColor: 0x6fae86,
        strokeWidth: 3,
        radius: 22,
      },
    );
    const homeButton = new Button(
      scene,
      154,
      174,
      UI.actionWidth,
      UI.actionHeight,
      '지도',
      onHome,
      {
        fill: 0xbfdbfe,
        hoverFill: 0xdbeafe,
        textColor: '#1e3a8a',
        strokeColor: 0x93c5fd,
        strokeWidth: 3,
        radius: 22,
      },
    );

    card.add([graphics, title, badge]);
    if (marcher) card.add(marcher);
    card.add([label, message, continueButton, homeButton]);
    overlay.add([dim, card]);

    const fx = scene.add.container(0, 0).setDepth(1550);
    const keys = ['star', 'heart', 'spark'] as const;
    for (let index = 0; index < 24; index += 1) {
      const piece = scene.add
        .image(
          640 + Phaser.Math.Between(-300, 300),
          360 + Phaser.Math.Between(-210, 210),
          keys[index % keys.length],
        )
        .setTint(PARTICLE_COLORS[index % PARTICLE_COLORS.length] ?? 0xffd93d)
        .setAlpha(0.95);
      const scale = Phaser.Math.Between(18, 34) / piece.width;
      piece.setScale(scale * .2);
      fx.add(piece);
      scene.tweens.add({
        targets: piece,
        x: piece.x + Phaser.Math.Between(-80, 80),
        y: piece.y + Phaser.Math.Between(-80, 80),
        scaleX: scale,
        scaleY: scale,
        angle: Phaser.Math.Between(-220, 220),
        alpha: 0,
        duration: Phaser.Math.Between(700, 1300),
        ease: 'Quad.easeOut',
        onComplete: () => piece.destroy(),
      });
    }
    AudioManager.sfx('success');
    return { overlay, fxLayer: fx };
}
