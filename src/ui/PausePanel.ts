import Phaser from 'phaser';
import { Button } from './Button';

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
    panel.fillStyle(0x0f172a, 0.25);
    panel.fillRoundedRect(-282, -250, 564, 500, 34);
    panel.fillStyle(0xfffdf5, 1);
    panel.fillRoundedRect(-270, -262, 540, 500, 34);
    panel.lineStyle(5, 0xffffff, 0.9);
    panel.strokeRoundedRect(-270, -262, 540, 500, 34);

    const title = scene.add
      .text(0, -190, '잠깐 쉬는 중', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '42px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0.5);

    const subtitle = scene.add
      .text(
        0,
        -128,
        options.autoPaused
          ? '앱이 잠시 멈췄어요.\n준비되면 계속 놀아요!'
          : '숨을 고르고 다시 놀아요!',
        {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '22px',
          color: '#475569',
          align: 'center',
          lineSpacing: 6,
        },
      )
      .setOrigin(0.5);

    const resumeButton = new Button(scene, 0, -30, 300, 82, '계속 놀기', options.onResume, {
      fill: 0x4ade80,
      hoverFill: 0x86efac,
      textColor: '#14532d',
      fontSize: 32,
      strokeColor: 0x166534,
      strokeWidth: 4,
    });

    const settingsButton = new Button(scene, 0, 68, 300, 76, '소리 설정', options.onSettings, {
      fill: 0xfde68a,
      hoverFill: 0xfef3c7,
      textColor: '#78350f',
      fontSize: 28,
      strokeColor: 0xb45309,
      strokeWidth: 3,
    });

    const homeButton = new Button(scene, 0, 164, 300, 76, '놀이동산으로', options.onHome, {
      fill: 0xbfdbfe,
      hoverFill: 0xdbeafe,
      textColor: '#1e3a8a',
      fontSize: 28,
      strokeColor: 0x1e40af,
      strokeWidth: 3,
    });

    this.add([panel, title, subtitle, resumeButton, settingsButton, homeButton]);
    this.setDepth(3000);
    scene.add.existing(this);
  }
}
