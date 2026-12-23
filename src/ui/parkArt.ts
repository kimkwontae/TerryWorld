import { LANGUAGE_CHANGED, language } from '../i18n/language';
import { gameText } from './gameText';
import Phaser from 'phaser';
import { Button } from './Button';
import { CREAM, FONT, TEAL } from './theme';

export function parkLogo(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const logo = scene.add.container(640, 70);
  const colors = ['#ff586e', '#ff9a28', '#0bb198', '#7162dc'];
  const korean = scene.add.container();
  const english = scene.add.container();
  for (const [group, parts, spacing, size] of [
    [korean, ['태', '리', '월', '드'], 83, 89],
    [english, ['Terri', 'World'], 175, 65],
  ] as const) {
    parts.forEach((part, i) => {
      const offset = i - (parts.length - 1) / 2;
      group.add(gameText(scene, offset * spacing, Math.abs(offset) * 8 - 6, part, {
        fontFamily: FONT, fontSize: `${size}px`, color: colors[i * (group === english ? 2 : 1)],
        stroke: '#fffdfa', strokeThickness: 9, padding: { y: 9 },
        shadow: { offsetY: 5, color: '#4493bd', fill: true, stroke: true },
      }).setOrigin(0.5).setAngle(offset * 5).fitTo(spacing + 8));
    });
  }
  logo.add([korean, english]);
  const refresh = () => {
    korean.setVisible(language() === 'ko');
    english.setVisible(language() === 'en');
  };
  refresh();
  scene.game.events.on(LANGUAGE_CHANGED, refresh);
  logo.once(Phaser.GameObjects.Events.DESTROY, () => scene.game.events.off(LANGUAGE_CHANGED, refresh));
  for (const side of [-1, 1]) {
    logo.add(scene.add.image(side * 204, 8, 'star').setAngle(side * 18).setDisplaySize(46, 46));
  }
  return logo;
}

export function arrow(scene: Phaser.Scene, x: number, y: number, dir: number, onTurn: () => void): Button {
  const button = new Button(scene, x, y, 92, 92, '', onTurn, {
    fill: CREAM, hoverFill: 0xfff1b8, radius: 46,
  });
  const icon = scene.add.graphics();
  icon.lineStyle(12, TEAL).beginPath().moveTo(-8 * dir, -19)
    .lineTo(11 * dir, 0).lineTo(-8 * dir, 19).strokePath();
  icon.fillStyle(TEAL).fillCircle(-8 * dir, -19, 6).fillCircle(-8 * dir, 19, 6);
  button.add(icon);
  return button;
}
