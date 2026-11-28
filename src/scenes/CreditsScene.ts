import Phaser from 'phaser';
import { SCENE_KEYS } from '../game/events';
import { AudioManager } from '../systems/AudioManager';
import { Button } from '../ui/Button';

interface CreditsSceneData {
  returnScene?: string;
}

export class CreditsScene extends Phaser.Scene {
  private returnScene: string = SCENE_KEYS.SETTINGS;

  constructor() {
    super('CreditsScene');
  }

  init(data: CreditsSceneData): void {
    this.returnScene = data.returnScene ?? SCENE_KEYS.SETTINGS;
  }

  create(): void {
    this.add.rectangle(640, 360, 1280, 720, 0x0f172a, 0.55);

    const panel = this.add.graphics();
    panel.fillStyle(0xfffdf5, 1);
    panel.fillRoundedRect(150, 70, 980, 580, 34);
    panel.lineStyle(5, 0xffffff, 0.9);
    panel.strokeRoundedRect(150, 70, 980, 580, 34);

    this.add
      .text(640, 120, '라이선스', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '40px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0.5);

    this.add
      .text(
        640,
        190,
        '그래픽\n' +
          '• Microsoft Fluent Emoji 3D — MIT\n' +
          '• Kenney Racing Pack — CC0 1.0\n' +
          '• Kenney Fish Pack — CC0 1.0\n' +
          '• 태리 놀이동산 원본 그래픽\n\n' +
          '소프트웨어\n' +
          '• Phaser — MIT\n' +
          '• Capacitor — MIT\n' +
          '• Vite — MIT\n' +
          '• TypeScript — Apache-2.0\n\n' +
          '전체 라이선스 원문은 앱 패키지의 public/licenses 폴더에 포함되어 있습니다.',
        {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '21px',
          color: '#334155',
          align: 'left',
          lineSpacing: 8,
          wordWrap: { width: 780 },
        },
      )
      .setOrigin(0.5, 0);

    new Button(this, 640, 600, 220, 68, '닫기', () => this.close(), {
      fill: 0x60a5fa,
      hoverFill: 0x93c5fd,
      textColor: '#ffffff',
      fontSize: 28,
      strokeColor: 0x1e3a8a,
      strokeWidth: 3,
    });
  }

  private close(): void {
    AudioManager.sfx('click');
    this.scene.resume(this.returnScene);
    this.scene.stop();
  }
}
