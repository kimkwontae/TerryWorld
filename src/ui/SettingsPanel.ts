import { LANGUAGE_CHANGED, language, updateDocumentLanguage } from '../i18n/language';
import { gameText } from './gameText';
import { FONT, UI } from './theme';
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
    onLicenses: (privacy: boolean) => void,
    onParents: () => void,
  ) {
    super(scene, 640, 360);

    const panel = scene.add.graphics();
    drawToyPanel(panel, -380, -315, 760, 630, 34);

    const title = gameText(scene, 0, -260, '설정', {
        fontFamily: FONT,
        fontSize: UI.title,
        color: '#14507a',
      })
      .setOrigin(0.5);

    const parents = new Button(scene, 229, -260, 180, 58, '보호자', onParents, {
      fill: 0xd9f0ff, strokeColor: 0x7da8cf, strokeWidth: 3,
    });

    const musicLabel = gameText(scene, -304, -178, '배경음악', {
        fontFamily: FONT,
        fontSize: UI.body,
        color: '#334155',
      })
      .setOrigin(0, 0.5);

    const sfxLabel = gameText(scene, -304, -98, '효과음', {
        fontFamily: FONT,
        fontSize: UI.body,
        color: '#334155',
      })
      .setOrigin(0, 0.5);

    const voiceLabel = gameText(scene, -304, -18, '안내 목소리', {
        fontFamily: FONT,
        fontSize: UI.body,
        color: '#334155',
      })
      .setOrigin(0, 0.5);

    this.musicButton = new Button(scene, 210, -178, 200, UI.toolHeight, '', () => {
      this.toggleMusic();
    }, {
      fill: 0xa9e3bd,
      hoverFill: 0xcdf2d8,
      fontSize: UI.tool,
      strokeColor: 0x6fae86,
      strokeWidth: 3,
    });

    this.sfxButton = new Button(scene, 210, -98, 200, UI.toolHeight, '', () => {
      this.toggleSfx();
    }, {
      fill: 0xa9e3bd,
      hoverFill: 0xcdf2d8,
      fontSize: UI.tool,
      strokeColor: 0x6fae86,
      strokeWidth: 3,
    });

    this.voiceButton = new Button(scene, 210, -18, 200, UI.toolHeight, '', () => {
      this.toggleVoice();
    }, {
      fill: 0xa9e3bd,
      hoverFill: 0xcdf2d8,
      fontSize: UI.tool,
      strokeColor: 0x6fae86,
      strokeWidth: 3,
    });

    const languageLabel = gameText(scene, -304, 62, '언어', {
      fontSize: UI.body, color: '#334155',
    }).setOrigin(0, 0.5);
    const languageButton = new Button(scene, 210, 62, 200, UI.toolHeight,
      language() === 'ko' ? 'English' : '한국어', () => {
        AudioManager.sfx('click');
        Voice.stop();
        SaveManager.setSettings({ language: language() === 'ko' ? 'en' : 'ko' });
        updateDocumentLanguage();
        languageButton.setLabel(language() === 'ko' ? 'English' : '한국어');
        scene.game.events.emit(LANGUAGE_CHANGED);
      }, {
        fill: 0xbde5ff, hoverFill: 0xdcf4ff, fontSize: UI.tool,
        strokeColor: 0x74b2db, strokeWidth: 3,
      });

    const pinSupported = KioskMode.isSupported();
    const bottomWidth = 202;
    const closeX = 225;
    const licenseButton = new Button(scene, -225, 225, bottomWidth, UI.actionHeight, '라이선스', () => onLicenses(false), {
      fill: 0xffe5a6,
      hoverFill: 0xfff2ce,
      textColor: '#78350f',
      fontSize: UI.action,
      strokeColor: 0xd9ae5e,
      strokeWidth: 3,
    });

    const closeButton = new Button(scene, closeX, 225, bottomWidth, UI.actionHeight, '닫기', onClose, {
      fill: 0x96c6f2,
      hoverFill: 0xbcdcf8,
      textColor: '#1e3a8a',
      fontSize: UI.action,
      strokeColor: 0x6d9fce,
      strokeWidth: 3,
    });

    if (pinSupported) {
      this.pinButton = new Button(scene, 210, 142, 200, UI.toolHeight, '화면 고정', () => {
        void this.togglePin();
      }, {
        fill: 0xd9f0ff,
        hoverFill: 0xeaf8ff,
        textColor: '#1e3a8a',
        fontSize: UI.action,
        strokeColor: 0x7da8cf,
        strokeWidth: 3,
      });
    }

    const privacy = new Button(scene, 0, 225, bottomWidth, UI.actionHeight, '개인정보 처리방침',
      () => onLicenses(true), { fill: 0xc1efde, strokeColor: 0x64bda4, strokeWidth: 3 });
    const note = gameText(scene, pinSupported ? -304 : 0,
        143,
        pinSupported
          ? '화면 고정은 부모님이 설정해 주세요'
          : '화면을 처음 누르면 소리가 나요',
        {
          fontFamily: FONT,
          fontSize: UI.note,
          color: '#64748b',
        },
      )
      .setOrigin(pinSupported ? 0 : .5, .5).fitTo(pinSupported ? 400 : 654);

    const children: Phaser.GameObjects.GameObject[] = [
      panel,
      title,
      parents,
      musicLabel,
      sfxLabel,
      voiceLabel,
      languageLabel,
      languageButton,
      this.musicButton,
      this.sfxButton,
      this.voiceButton,
    ];
    children.push(note, licenseButton, privacy, closeButton);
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

  private pinBusy = false;

  private async togglePin(): Promise<void> {
    if (this.pinBusy) return;
    this.pinBusy = true;
    try {
      await this.changePin();
    } finally {
      this.pinBusy = false;
    }
  }

  private async changePin(): Promise<void> {
    if (!this.pinButton) {
      return;
    }

    AudioManager.sfx('click');
    const pinned = await KioskMode.isPinned();
    if (!this.pinButton.active) return;
    if (pinned) {
      await KioskMode.stop();
      await this.refreshPinLabel();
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
      if (await KioskMode.isPinned() && this.pinButton.active) {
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
