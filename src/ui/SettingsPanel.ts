import Phaser from 'phaser';
import { AudioManager } from '../systems/AudioManager';
import { SaveManager } from '../systems/SaveManager';
import { Button } from './Button';

export class SettingsPanel extends Phaser.GameObjects.Container {
  private readonly musicButton: Button;
  private readonly sfxButton: Button;

  constructor(
    scene: Phaser.Scene,
    onClose: () => void,
    onLicenses: () => void,
  ) {
    super(scene, 640, 360);

    const panel = scene.add.graphics();
    panel.fillStyle(0x0f172a, 0.22);
    panel.fillRoundedRect(-372, -232, 744, 464, 34);
    panel.fillStyle(0xfffdf5, 1);
    panel.fillRoundedRect(-360, -244, 720, 464, 34);
    panel.lineStyle(5, 0xffffff, 0.9);
    panel.strokeRoundedRect(-360, -244, 720, 464, 34);

    const title = scene.add
      .text(0, -178, '소리 설정', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '40px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0.5);

    const musicLabel = scene.add
      .text(-260, -62, '🎵 배경음악', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#334155',
      })
      .setOrigin(0, 0.5);

    const sfxLabel = scene.add
      .text(-260, 42, '🔔 효과음', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#334155',
      })
      .setOrigin(0, 0.5);

    this.musicButton = new Button(scene, 210, -62, 190, 72, '', () => {
      this.toggleMusic();
    }, {
      fill: 0x86efac,
      hoverFill: 0xbbf7d0,
      fontSize: 28,
      strokeColor: 0x166534,
      strokeWidth: 3,
    });

    this.sfxButton = new Button(scene, 210, 42, 190, 72, '', () => {
      this.toggleSfx();
    }, {
      fill: 0x86efac,
      hoverFill: 0xbbf7d0,
      fontSize: 28,
      strokeColor: 0x166534,
      strokeWidth: 3,
    });

    const licenseButton = new Button(scene, -105, 160, 180, 68, '라이선스', onLicenses, {
      fill: 0xfde68a,
      hoverFill: 0xfef3c7,
      textColor: '#78350f',
      fontSize: 24,
      strokeColor: 0xb45309,
      strokeWidth: 3,
    });

    const closeButton = new Button(scene, 105, 160, 180, 68, '닫기', onClose, {
      fill: 0x60a5fa,
      hoverFill: 0x93c5fd,
      textColor: '#ffffff',
      fontSize: 26,
      strokeColor: 0x1e3a8a,
      strokeWidth: 3,
    });

    const note = scene.add
      .text(0, 112, '소리는 화면을 처음 누른 뒤에 재생돼요', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '18px',
        color: '#64748b',
      })
      .setOrigin(0.5);

    this.add([
      panel,
      title,
      musicLabel,
      sfxLabel,
      this.musicButton,
      this.sfxButton,
      note,
      licenseButton,
      closeButton,
    ]);

    this.setDepth(3000);
    this.updateLabels();
    scene.add.existing(this);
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

  private updateLabels(): void {
    const settings = SaveManager.getSettings();

    this.musicButton.setLabel(settings.music ? '켜짐' : '꺼짐');
    this.musicButton.setFill(settings.music ? 0x86efac : 0xe5e7eb);

    this.sfxButton.setLabel(settings.sfx ? '켜짐' : '꺼짐');
    this.sfxButton.setFill(settings.sfx ? 0x86efac : 0xe5e7eb);
  }
}
