import Phaser from 'phaser';
import { Button } from './Button';

export class HomeButton extends Button {
  constructor(scene: Phaser.Scene, onClick: () => void) {
    super(scene, 78, 64, 96, 78, '', onClick, {
      fill: 0xffffff,
      hoverFill: 0xe0f2fe,
      fontSize: 38,
      strokeColor: 0xbfe3f7,
      strokeWidth: 3,
      radius: 26,
    });

    // Simple vector house keeps the HUD in the same rounded pastel language
    // as the rest of the UI instead of a glossy emoji bitmap.
    const icon = scene.add.graphics();
    icon.fillStyle(0x8ecdf2, 1);
    icon.fillTriangle(-16, -3, 16, -3, 0, -21);
    icon.fillStyle(0xb9e3fb, 1);
    icon.fillRoundedRect(-13, -4, 26, 22, 5);
    icon.fillStyle(0xffffff, 1);
    icon.fillRoundedRect(-5, 6, 10, 12, 3);
    icon.fillStyle(0xffffff, 0.72);
    icon.fillRoundedRect(-10, -1, 6, 6, 2);
    this.add(icon);

    this.setDepth(1000);
  }
}
