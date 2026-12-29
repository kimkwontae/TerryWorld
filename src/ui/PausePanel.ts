import { gameText } from './gameText';
import { FONT, UI } from './theme';
import Phaser from 'phaser';
import { Button } from './Button';
import { drawToyPanel } from './toyPanel';

export interface PausePanelOptions {
  autoPaused?: boolean;
  onResume: () => void;
  onSettings: () => void;
  onHome: () => void;
}

export class PausePanel extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene, options: PausePanelOptions) {
    super(scene, 640, 360);

    const panel = scene.add.graphics();
    drawToyPanel(panel, -320, -272, 640, 544, 34);

    const title = gameText(scene, 0, -211, '잠깐 쉬는 중', {
        fontFamily: FONT,
        fontSize: UI.title,
        color: '#14507a',
      })
      .setOrigin(0.5).fitTo(560, 82);

    const subtitle = gameText(scene, 0,
        -132,
        options.autoPaused
          ? '앱이 잠시 멈췄어요.\n준비되면 계속 놀아요!'
          : '숨을 고르고 다시 놀아요!',
        {
          fontFamily: FONT,
          fontSize: UI.body,
          color: '#475569',
          align: 'center',
          lineSpacing: 6,
        },
      )
      .setOrigin(0.5).fitTo(560, 82);

    const resumeButton = new Button(scene, 0, -25, 340, UI.actionHeight, '계속 놀기', options.onResume, {
      icon: 'play',
      fill: 0xa9e3bd,
      hoverFill: 0xcdf2d8,
      textColor: '#14532d',
      strokeColor: 0x6fae86,
      strokeWidth: 4,
    });

    const settingsButton = new Button(scene, 0, 78, 340, UI.actionHeight, '설정', options.onSettings, {
      icon: 'sound',
      fill: 0xffe5a6,
      hoverFill: 0xfff2ce,
      textColor: '#78350f',
      strokeColor: 0xd9ae5e,
      strokeWidth: 3,
    });

    const homeButton = new Button(scene, 0, 181, 340, UI.actionHeight, '지도', options.onHome, {
      icon: 'home',
      fill: 0xb9daf8,
      hoverFill: 0xd9ecfc,
      textColor: '#1e3a8a',
      strokeColor: 0x7da8cf,
      strokeWidth: 3,
    });

    this.add([panel, title, subtitle, resumeButton, settingsButton, homeButton]);
    this.setDepth(3000);
    scene.add.existing(this);
  }
}
