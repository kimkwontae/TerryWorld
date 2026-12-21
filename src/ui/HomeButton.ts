import { actionIcon } from './actionIcon';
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
      radius: 36,
    });

    this.add(actionIcon(scene, 'home').setScale(1.25));
    this.setDepth(1000);
  }
}
