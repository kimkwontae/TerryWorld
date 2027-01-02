import Phaser from 'phaser';
import { SCENE_KEYS } from '../game/events';
import { applyViewportCamera } from '../game/viewport';
import { SaveManager } from '../systems/SaveManager';
import { Button } from '../ui/Button';
import { gameText } from '../ui/gameText';
import { UI, INK } from '../ui/theme';
import { drawToyPanel } from '../ui/toyPanel';
import { translate } from '../i18n/language';

export class ParentsScene extends Phaser.Scene {
  constructor() { super('ParentsScene'); }

  create() {
    applyViewportCamera(this);
    this.add.rectangle(640, 360, 4096, 4096, 0x132e4c, .86).setInteractive();
    const gate = this.add.container(640, 360);
    const bg = this.add.graphics();
    drawToyPanel(bg, -398, -246, 796, 492, 34);
    const heading = gameText(this, 0, -190, '보호자가 풀어 주세요', { fontSize: UI.title, color: INK }).setOrigin(.5);
    const question = gameText(this, 0, -110, '', { fontSize: 46, color: '#14507a' }).setOrigin(.5);
    gate.add([bg, heading, question]);
    const challenge = () => {
      const a = Phaser.Math.Between(16, 59), b = Phaser.Math.Between(14, 37);
      question.setText(`${a} + ${b} = ?`);
      return a + b;
    };
    let answer = challenge();
    let tens = 0;
    for (let n = 0; n < 10; n++) {
      gate.add(new Button(this, (n % 5 - 2) * 134, n < 5 ? -12 : 80, 114, 74, String(n), () => {
        if (!gate.active) return;
        if (!tens && n > 0) {
          tens = n * 10;
          question.setText(question.text.replace('?', n + '_'));
        } else if (tens + n === answer) {
          gate.destroy(true);
          this.menu();
        } else {
          tens = 0;
          answer = challenge();
        }
      }, { fill: 0xd5efff }));
    }
    gate.add(new Button(this, 0, 178, 230, 64, '닫기', () => this.close(), { fill: 0xb6eace }));
  }

  private menu() {
    drawToyPanel(this.add.graphics(), 196, 108, 888, 504, 34);
    const label = (y: number, value: string, size = 28) =>
      gameText(this, 640, y, value, { fontSize: size, color: INK }).setOrigin(.5).fitTo(820, 58);
    label(172, '보호자 메뉴', UI.title);
    const saved = SaveManager.get();
    const total = Object.values(saved.playedGames).reduce((sum, n) => sum + n, 0);
    label(242, translate('완료한 놀이') + '  ' + total + '     ·     ' + translate('스티커') + '  ' + saved.stickers.length);
    label(308, '모든 놀이는 무료이며 인터넷 없이도 즐길 수 있어요.', 25);
    label(354, '일부 놀이 결과 화면에 배너 광고가 표시될 수 있어요.', 25);
    new Button(this, 640, 446, 370, 70, '개인정보 처리방침', () => {
      this.scene.launch('CreditsScene', { returnScene: this.scene.key, privacy: true });
      this.scene.bringToTop('CreditsScene');
      this.scene.pause();
    }, { fill: 0xc1efde });
    new Button(this, 640, 540, 258, 70, '닫기', () => this.close(), { fill: 0xbde5ff });
  }

  private close() {
    this.scene.resume(SCENE_KEYS.SETTINGS);
    this.scene.stop();
  }
}
