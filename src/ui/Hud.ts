import Phaser from 'phaser';
import { Button } from './Button';
import { HomeButton } from './HomeButton';

export class Hud {
  constructor(
    scene: Phaser.Scene,
    title: string,
    onHome: () => void,
    onPause: () => void,
  ) {
    new HomeButton(scene, onHome);

    new Button(scene, 1202, 64, 108, 78, '⏸️', onPause, {
      fill: 0xffffff,
      hoverFill: 0xe0f2fe,
      fontSize: 36,
      strokeColor: 0x0f172a,
      strokeWidth: 4,
    }).setDepth(1000);

    scene.add
      .text(640, 54, title, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '38px',
        fontStyle: 'bold',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(1000)
      .setShadow(0, 3, 'rgba(15, 23, 42, 0.25)', 4, true, true);
  }
}
