import Phaser from 'phaser';
import { SCENE_KEYS } from '../game/events';
import { applyViewportCamera } from '../game/viewport';
import { SaveManager } from '../systems/SaveManager';
import { purchase, requestBanner, storeStatus } from '../systems/FamilyStore';
import { Button } from '../ui/Button';
import { gameText } from '../ui/gameText';
import { UI, INK } from '../ui/theme';
import { drawToyPanel } from '../ui/toyPanel';
import { translate } from '../i18n/language';

export class ParentsScene extends Phaser.Scene {
  private revision = 0;

  constructor() { super('ParentsScene'); }

  create() {
    applyViewportCamera(this);
    this.events.once('shutdown', () => { this.revision++; });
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
    drawToyPanel(this.add.graphics(), 196, 28, 888, 487, 34);
    const label = (y: number, value: string, size = 28) =>
      gameText(this, 640, y, value, { fontSize: size, color: INK }).setOrigin(.5).fitTo(820, 58);
    label(88, '보호자 메뉴', UI.title);
    const saved = SaveManager.get();
    const total = Object.values(saved.playedGames).reduce((sum, n) => sum + n, 0);
    label(157, translate('완료한 놀이') + '  ' + total + '     ·     ' + translate('스티커') + '  ' + saved.stickers.length);
    label(214, '광고를 보지 않아도 모든 놀이를 할 수 있어요.', 25);
    const message = label(278, '확인 중', 26);
    let price = '';
    let busy = false;
    let end: (() => void) | undefined;
    const refresh = async (pay: boolean) => {
      if (busy) return;
      busy = true;
      const token = ++this.revision;
      message.setText('확인 중');
      buy.setEnabled(false);
      if (pay) end?.();
      const result = await (pay ? purchase(price) : storeStatus());
      if (this.revision !== token) return;
      busy = false;
      price = result.price ?? '';
      const messages = {
        demo: '테스트 광고 전용 · 결제는 꺼져 있습니다.',
        owned: '광고 제거가 적용되었습니다.',
        free: '한 번 구매하면 광고가 사라집니다.',
        pending: '결제 확인 중입니다. 잠시 후 다시 확인해 주세요.',
        unavailable: 'Google Play에 연결한 뒤 구매 복원을 눌러 주세요.',
        cancelled: '결제가 완료되지 않았습니다. 구매 복원으로 다시 확인할 수 있어요.',
      };
      message.setText(messages[result.state]);
      const canBuy = result.state === 'free' && !!price;
      buy.setLabel(translate('광고 제거') + (canBuy ? '  ' + price : ''));
      buy.setVisible(canBuy).setEnabled(canBuy);
      restore.setVisible(result.state !== 'demo' && result.state !== 'owned').setX(canBuy ? 840 : 640);
    };
    const buy = new Button(this, 470, 354, 358, 72, '광고 제거', () => void refresh(true),
      { fill: 0xffe29b }).setVisible(false);
    const restore = new Button(this, 840, 354, 286, 72, '구매 복원', () => void refresh(false),
      { fill: 0xc1efde }).setVisible(false);
    new Button(this, 640, 451, 258, 70, '닫기', () => this.close(), { fill: 0xbde5ff });
    end = requestBanner(this, 'parent');
    void refresh(false);
  }

  private close() {
    this.scene.resume(SCENE_KEYS.SETTINGS);
    this.scene.stop();
  }
}
