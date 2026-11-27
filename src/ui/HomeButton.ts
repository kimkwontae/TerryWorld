import Phaser from 'phaser';
import { Button } from './Button';

export class HomeButton extends Button {
  constructor(scene: Phaser.Scene, onClick: () => void) {
    super(scene, 78, 64, 108, 78, '🏠', onClick, {
      fill: 0xffffff,
      hoverFill: 0xe0f2fe,
      fontSize: 40,
      strokeColor: 0x0f172a,
      strokeWidth: 4,
    });
    this.setDepth(1000);
  }
}
