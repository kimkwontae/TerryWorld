import policy from '../../docs/PRIVACY.md?raw';
import { language } from '../i18n/language';
import { privacyPages } from '../i18n/privacyPages';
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
  privacy?: boolean;
}

export class CreditsScene extends Phaser.Scene {
  private returnScene: string = SCENE_KEYS.SETTINGS;
  private privacy = false;
  private closing = false;

  constructor() {
    super('CreditsScene');
  }

  init(data: CreditsSceneData): void {
    this.privacy = !!data.privacy;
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

    gameText(this, 640, 98, this.privacy ? '개인정보 처리방침' : '라이선스', {
        fontFamily: FONT,
        fontSize: UI.title,
        color: '#14507a',
      })
      .setOrigin(0.5);

    // Display the very same text as the public policy, without opening a browser.
    const pages = privacyPages(policy, language());
    const content = pages[0];
    const body = gameText(this, 640,
        141,
        this.privacy ? content : '그래픽\n' +
          '• 태리월드 장난감 모형과 배경 · 자체 제작\n' +
          '• 네이버 나눔스퀘어라운드 Bold (SIL OFL 1.1)\n\n' +
          '음악/효과음\n' +
          '• 배경음: OpenGameArt CC0 5종\n' +
          '• 효과음: Kenney Interface Sounds — CC0\n' +
          '• 효과음: OpenGameArt CC0 3종\n' +
          '• 롤러코스터 환호와 폭죽: OpenAI Sound\n\n' +
          '소프트웨어\n' +
          '• Phaser — MIT\n' +
          '• Three.js — MIT\n' +
          '• Capacitor — MIT\n' +
          '• Vite — MIT\n' +
          '• TypeScript — Apache-2.0\n' +
          '• Google Mobile Ads SDK · Google Play Billing Library\n' +
          '전체 라이선스 원문은 앱 패키지의 public/licenses 폴더에 포함되어 있습니다.',
        {
          fontFamily: FONT,
          fontSize: this.privacy ? 23 : UI.note,
          color: '#334155',
          align: 'left',
          lineSpacing: this.privacy ? 6 : 1,
          wordWrap: { width: 858 },
        },
      )
      .setOrigin(0.5, 0).fitTo(874, 401);

    if (this.privacy && pages.length > 1) {
      let index = 0;
      const counter = gameText(this, 1020, 98, '', { fontSize: UI.note, color: '#14507a' }).setOrigin(.5);
      const move = (n: number) => {
        index = (index + n + pages.length) % pages.length;
        counter.setText((index + 1) + ' / ' + pages.length);
        body.setText(pages[index]);
      };
      move(0);
      for (const step of [-1, 1]) {
        new Button(this, 640 + 285 * step, 599, 184, UI.actionHeight,
          step > 0 ? '다음' : '이전', () => move(step), { fill: 0xc1efde });
      }
    }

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
