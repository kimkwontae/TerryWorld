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

    const pauseButton = new Button(scene, 1200, 64, 96, 78, '', onPause, {
      fill: 0xffffff,
      hoverFill: 0xe0f2fe,
      fontSize: 34,
      strokeColor: 0xbfe3f7,
      strokeWidth: 3,
      radius: 26,
    });
    const pauseIcon = scene.add.graphics();
    pauseIcon.fillStyle(0xf4a63c, 1);
    pauseIcon.fillRoundedRect(-12, -15, 9, 30, 4);
    pauseIcon.fillRoundedRect(3, -15, 9, 30, 4);
    pauseButton.add(pauseIcon);
    pauseButton.setDepth(1000);

    scene.add
      .text(640, 54, title, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '36px',
        fontStyle: 'bold',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 7,
      })
      .setOrigin(0.5)
      .setDepth(1000)
      .setShadow(0, 3, 'rgba(15, 23, 42, 0.18)', 4, true, true);
  }
}
