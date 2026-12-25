import { LANGUAGE_CHANGED, language, updateDocumentLanguage } from '../i18n/language';
import { gameText } from './gameText';
import { FONT } from './theme';
import Phaser from 'phaser';
import { AudioManager } from '../systems/AudioManager';
import { KioskMode } from '../systems/KioskMode';
import { SaveManager } from '../systems/SaveManager';
import { Button } from './Button';
import { Voice } from '../systems/Voice';
import { drawToyPanel } from './toyPanel';

export class SettingsPanel extends Phaser.GameObjects.Container {
  private readonly musicButton: Button;
  private readonly sfxButton: Button;
  private readonly voiceButton: Button;
  private pinButton: Button | null = null;

  constructor(
    scene: Phaser.Scene,
    onClose: () => void,
    onLicenses: () => void,
  ) {
    super(scene, 640, 360);

    const panel = scene.add.graphics();
    drawToyPanel(panel, -363, -301, 726, 596, 34);

    const title = gameText(scene, 0, -246, '설정', {
        fontFamily: FONT,
        fontSize: '40px',
        color: '#14507a',
      })
      .setOrigin(0.5);

    const musicLabel = gameText(scene, -260, -178, '배경음악', {
        fontFamily: FONT,
        fontSize: '28px',
        color: '#334155',
      })
      .setOrigin(0, 0.5);

    const sfxLabel = gameText(scene, -260, -98, '효과음', {
        fontFamily: FONT,
        fontSize: '28px',
        color: '#334155',
      })
      .setOrigin(0, 0.5);

    const voiceLabel = gameText(scene, -260, -18, '안내 목소리', {
        fontFamily: FONT,
        fontSize: '28px',
        color: '#334155',
      })
      .setOrigin(0, 0.5);

    this.musicButton = new Button(scene, 210, -178, 190, 64, '', () => {
      this.toggleMusic();
    }, {
      fill: 0xa9e3bd,
      hoverFill: 0xcdf2d8,
      fontSize: 26,
      strokeColor: 0x6fae86,
      strokeWidth: 3,
    });

    this.sfxButton = new Button(scene, 210, -98, 190, 64, '', () => {
      this.toggleSfx();
    }, {
      fill: 0xa9e3bd,
      hoverFill: 0xcdf2d8,
      fontSize: 26,
      strokeColor: 0x6fae86,
      strokeWidth: 3,
    });

    this.voiceButton = new Button(scene, 210, -18, 190, 64, '', () => {
      this.toggleVoice();
    }, {
      fill: 0xa9e3bd,
      hoverFill: 0xcdf2d8,
      fontSize: 26,
      strokeColor: 0x6fae86,
      strokeWidth: 3,
    });

    const languageLabel = gameText(scene, -260, 62, '언어', {
      fontSize: '28px', color: '#334155',
    }).setOrigin(0, 0.5);
    const languageButton = new Button(scene, 210, 62, 190, 64,
      language() === 'ko' ? 'English' : '한국어', () => {
        AudioManager.sfx('click');
        SaveManager.setSettings({ language: language() === 'ko' ? 'en' : 'ko' });
        updateDocumentLanguage();
        languageButton.setLabel(language() === 'ko' ? 'English' : '한국어');
        scene.game.events.emit(LANGUAGE_CHANGED);
      }, {
        fill: 0xbde5ff, hoverFill: 0xdcf4ff, fontSize: 26,
        strokeColor: 0x74b2db, strokeWidth: 3,
      });

    const pinSupported = KioskMode.isSupported();
    const licenseX = pinSupported ? -230 : -105;
    const closeX = pinSupported ? 230 : 105;
    const bottomWidth = pinSupported ? 190 : 180;

    const licenseButton = new Button(scene, licenseX, 215, bottomWidth, 68, '라이선스', onLicenses, {
      fill: 0xffe5a6,
      hoverFill: 0xfff2ce,
      textColor: '#78350f',
      fontSize: 24,
      strokeColor: 0xd9ae5e,
      strokeWidth: 3,
    });

    const closeButton = new Button(scene, closeX, 215, bottomWidth, 68, '닫기', onClose, {
      fill: 0x96c6f2,
      hoverFill: 0xbcdcf8,
      textColor: '#1e3a8a',
      fontSize: 26,
      strokeColor: 0x6d9fce,
      strokeWidth: 3,
    });

    if (pinSupported) {
      this.pinButton = new Button(scene, 0, 215, 190, 68, '화면 고정', () => {
        void this.togglePin();
      }, {
        fill: 0xd9f0ff,
        hoverFill: 0xeaf8ff,
        textColor: '#1e3a8a',
        fontSize: 23,
        strokeColor: 0x7da8cf,
        strokeWidth: 3,
      });
    }

    const note = gameText(scene, 0,
        131,
        pinSupported
          ? '화면 고정은 부모님이 설정해 주세요'
          : '화면을 처음 누르면 소리가 나요',
        {
          fontFamily: FONT,
          fontSize: '18px',
          color: '#64748b',
        },
      )
      .setOrigin(0.5);

    const children: Phaser.GameObjects.GameObject[] = [
      panel,
      title,
      musicLabel,
      sfxLabel,
      voiceLabel,
      languageLabel,
      languageButton,
      this.musicButton,
      this.sfxButton,
      this.voiceButton,
    ];
    children.push(note, licenseButton, closeButton);
    this.add(children);

    if (this.pinButton) {
      this.add(this.pinButton);
    }

    this.setDepth(3000);
    this.updateLabels();
    if (this.pinButton) {
      void this.refreshPinLabel();
    }
    scene.add.existing(this);
  }

  private async togglePin(): Promise<void> {
    if (!this.pinButton) {
      return;
    }

    AudioManager.sfx('click');
    const pinned = await KioskMode.isPinned();
    if (pinned) {
      await KioskMode.stop();
      if (this.pinButton.active) {
        this.pinButton.setLabel('화면 고정');
        this.pinButton.setFill(0xd9f0ff);
      }
      return;
    }

    this.pinButton.setLabel('확인 중');
    this.pinButton.setFill(0xffe5a6);
    await KioskMode.start();

    // The system pin confirmation dialog is asynchronous. Poll briefly so the
    // label reflects the choice the parent made.
    for (let attempt = 0; attempt < 12; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      if (!this.pinButton.active) {
        return;
      }
      if (await KioskMode.isPinned()) {
        this.pinButton.setLabel('고정 해제');
        this.pinButton.setFill(0xffd6a5);
        return;
      }
    }

    if (this.pinButton.active) {
      this.pinButton.setLabel('화면 고정');
      this.pinButton.setFill(0xd9f0ff);
    }
  }

  private async refreshPinLabel(): Promise<void> {
    if (!this.pinButton) {
      return;
    }
    const pinned = await KioskMode.isPinned();
    if (!this.pinButton.active) {
      return;
    }
    this.pinButton.setLabel(pinned ? '고정 해제' : '화면 고정');
    this.pinButton.setFill(pinned ? 0xffd6a5 : 0xd9f0ff);
  }

  private toggleMusic(): void {
    const next = !SaveManager.getSettings().music;
    SaveManager.setSettings({ music: next });
    AudioManager.setMusicMuted(!next);
    AudioManager.sfx('click');
    this.updateLabels();
  }

  private toggleSfx(): void {
    const next = !SaveManager.getSettings().sfx;
    SaveManager.setSettings({ sfx: next });
    AudioManager.setSfxMuted(!next);
    AudioManager.sfx('click');
    this.updateLabels();
  }

  private toggleVoice(): void {
    const next = !SaveManager.getSettings().voice;
    SaveManager.setSettings({ voice: next });
    if (!next) Voice.stop();
    AudioManager.sfx('click');
    this.updateLabels();
  }


  private updateLabels(): void {
    const settings = SaveManager.getSettings();

    this.musicButton.setLabel(settings.music ? '켜짐' : '꺼짐');
    this.musicButton.setFill(settings.music ? 0x86efac : 0xe5e7eb);

    this.sfxButton.setLabel(settings.sfx ? '켜짐' : '꺼짐');
    this.sfxButton.setFill(settings.sfx ? 0x86efac : 0xe5e7eb);

    this.voiceButton.setLabel(settings.voice ? '켜짐' : '꺼짐');
    this.voiceButton.setFill(settings.voice ? 0x86efac : 0xe5e7eb);
  }
}
