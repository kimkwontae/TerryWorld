import { gameText } from '../ui/gameText';
import { UI, FONT } from '../ui/theme';
import Phaser from 'phaser';
import { GAME_EVENTS, SCENE_KEYS } from '../game/events';
import { AudioManager } from '../systems/AudioManager';
import { Button } from '../ui/Button';
import { drawToyPanel } from '../ui/toyPanel';
import { applyViewportCamera, VIEW } from '../game/viewport';

interface CreditsSceneData {
  returnScene?: string;
}

export class CreditsScene extends Phaser.Scene {
  private returnScene: string = SCENE_KEYS.SETTINGS;
  private closing = false;

  constructor() {
    super('CreditsScene');
  }

  init(data: CreditsSceneData): void {
    this.returnScene = data.returnScene ?? SCENE_KEYS.SETTINGS;
  }

  create(): void {
    applyViewportCamera(this);
    this.closing = false;
    const overlay = this.add.rectangle(
      640,
      360,
      VIEW.width,
      VIEW.height,
      0x0f172a,
      0.55,
    );
    const handleResize = (): void => {
      overlay.setSize(VIEW.width, VIEW.height);
    };
    this.game.events.on(GAME_EVENTS.VIEWPORT_RESIZED, handleResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(GAME_EVENTS.VIEWPORT_RESIZED, handleResize);
    });

    const panel = this.add.graphics();
    drawToyPanel(panel, 150, 42, 980, 636, 36);

    gameText(this, 640, 98, '라이선스', {
        fontFamily: FONT,
        fontSize: UI.title,
        color: '#14507a',
      })
      .setOrigin(0.5);

    gameText(this, 640,
        145,
        '그래픽\n' +
          '• 태리월드 장난감 모형과 배경 · 자체 제작\n' +
          '• 네이버 나눔스퀘어라운드 Bold (SIL OFL 1.1)\n\n' +
          '음악/효과음\n' +
          '• 배경음: OpenGameArt CC0 5종\n' +
          '• 효과음: Kenney Interface Sounds — CC0\n' +
          '• 효과음: OpenGameArt CC0 3종\n\n' +
          '소프트웨어\n' +
          '• Phaser — MIT\n' +
          '• Three.js — MIT\n' +
          '• Capacitor — MIT\n' +
          '• Vite — MIT\n' +
          '• TypeScript — Apache-2.0\n' +
          '전체 라이선스 원문은 앱 패키지의 public/licenses 폴더에 포함되어 있습니다.',
        {
          fontFamily: FONT,
          fontSize: UI.note,
          color: '#334155',
          align: 'left',
          lineSpacing: 1,
          wordWrap: { width: 820 },
        },
      )
      .setOrigin(0.5, 0).fitTo(888, 390);

    new Button(this, 640, 599, UI.actionWidth, UI.actionHeight, '닫기', () => this.close(), {
      fill: 0xb9daf8,
      hoverFill: 0x93c5fd,
      textColor: '#173559',
      fontSize: UI.action,
      strokeColor: 0x1e3a8a,
      strokeWidth: 3,
    });
  }

  private close(): void {
    if (this.closing) {
      return;
    }
    this.closing = true;
    AudioManager.sfx('click');
    this.scene.resume(this.returnScene);
    this.scene.stop();
  }
}
