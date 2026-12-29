import { LANGUAGE_CHANGED } from '../i18n/language';
import { gameText } from './gameText';
import { findGameByScene } from '../game/GameRegistry';
import { drawToyPanel } from './toyPanel';
import { FONT, INK, TEAL } from './theme';
import Phaser from 'phaser';
import { Button } from './Button';
import { HomeButton } from './HomeButton';
import { AudioManager } from '../systems/AudioManager';
import { Voice } from '../systems/Voice';
import { actionIcon } from './actionIcon';

export class Hud {
  constructor(
    scene: Phaser.Scene,
    title: string,
    onHome: () => void,
    onPause: () => void,
  ) {
    new HomeButton(scene, onHome);

    const voiceButton = new Button(scene, 1096, 60, 88, 80, '', () => {
      AudioManager.sfx('click');
      Voice.replay();
    }, {
      fill: 0xffffff,
      hoverFill: 0xe0f2fe,
      fontSize: 34,
      strokeColor: 0xbfe3f7,
      strokeWidth: 3,
      radius: 36,
    });
    voiceButton.add(actionIcon(scene, 'sound').setScale(1.15));
    voiceButton.setDepth(1000);

    const pauseButton = new Button(scene, 1204, 60, 88, 80, '', onPause, {
      fill: 0xffffff,
      hoverFill: 0xe0f2fe,
      fontSize: 34,
      strokeColor: 0xbfe3f7,
      strokeWidth: 3,
      radius: 36,
    });
    const pauseIcon = scene.add.graphics();
    pauseIcon.fillStyle(TEAL, 1);
    pauseIcon.fillRoundedRect(-12, -15, 9, 30, 4);
    pauseIcon.fillRoundedRect(3, -15, 9, 30, 4);
    pauseButton.add(pauseIcon.setScale(1.18));
    pauseButton.setDepth(1000);

    const game = findGameByScene(scene.scene.key);
    const label = gameText(scene, 668, 55, title, {
      fontFamily: FONT, fontSize: '34px', color: INK,
    }).setOrigin(0.5).fitTo(308, 50).setDepth(1000);
    const panel = scene.add.graphics().setDepth(999);
    const icon = game && scene.add.image(0, 53, game.iconTexture)
      .setDisplaySize(52, 52).setDepth(1000);
    const layout = () => {
      const width = label.displayWidth + 114;
      drawToyPanel(panel.clear(), 640 - width / 2, 23, width, 64, 32, game?.color);
      icon?.setX(680 - width / 2);
    };
    layout();
    scene.game.events.on(LANGUAGE_CHANGED, layout);
    panel.once(Phaser.GameObjects.Events.DESTROY, () => scene.game.events.off(LANGUAGE_CHANGED, layout));
  }
}
