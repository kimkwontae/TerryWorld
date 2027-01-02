import { UI } from '../../ui/theme';
import Phaser from 'phaser';
import { AudioManager } from '../../systems/AudioManager';
import { completeGame, getStickerForGame } from '../../systems/RewardManager';
import { SaveManager } from '../../systems/SaveManager';
import { WebAudioBus } from '../../systems/WebAudioBus';
import { Voice } from '../../systems/Voice';
import { arrow } from '../../ui/parkArt';
import { createStickerBadge, createStickerMarcher } from '../../ui/StickerCelebration';
import { RECIPES } from '../cooking/recipes';
import { MartStage, gold, mint } from './MartStage';
import { aisles, capacity, missions, products, section, Shopping, weights, won, type Product } from './shopping';

export class MartScene extends MartStage {
  private trip!: Shopping;
  private selected = 0;
  private aisle = 0;
  private fridgeOpen = false;

  constructor() {
    super('MartScene');
  }

  create(): void {
    this.setupMart();
    const save = SaveManager.get();
    this.selected = (save.nextMartMission ?? save.playedGames.mart ?? 0) % missions.length;
    this.intro();
  }

  private intro(): void {
    this.clearPage(true);
    this.family();
    const mission = missions[this.selected];
    const list = [...new Set(mission.list)];
    this.heading(mission.request, 145, 880);
    this.zone(640, 145, 880, 62).on('pointerdown', () => Voice.speak(mission.request));
    this.panel(640, 375, 618, 323);
    this.picture(640, 216, 'heart', 57);
    this.label(640, 271, mission.title, UI.title, 420, '#136459');
    for (const dir of [-1, 1]) {
      this.put(arrow(this, 640 + dir * 251, 270, dir, () => {
        this.selected = Phaser.Math.Wrap(this.selected + dir, 0, missions.length);
        this.intro();
      })).setScale(.76);
    }
    list.forEach((id, i) => {
      const x = 640 + (i - (list.length - 1) / 2) * 142;
      const n = mission.list.filter(item => item === id).length;
      this.picture(x, 372, products[id][2], 125);
      this.label(x, 450, products[id][0], 24, 128);
      if (n > 1) {
        this.put(this.add.circle(x + 40, 408, 22, gold));
        this.label(x + 40, 408, '×' + n, 22, 38);
      }
      this.zone(x, 390, 138, 169).on('pointerdown', () => Voice.feedback(products[id][0]));
    });
    for (let i = 0; i < 4; i++) {
      this.picture(510 + 39 * i, 499, 'star', 38).setAlpha(i < mission.level ? 1 : .17);
    }
    this.label(731, 499, (this.selected + 1) + ' / ' + missions.length, 23, 126);
    this.picture(261, 546, 'mart-wallet', 126).setAngle(-12);
    this.picture(990, 548, 'mart-icon', 172);
    const start = (free: boolean) => {
      this.trip = new Shopping(free ? undefined : mission);
      this.aisle = free ? 0 : section(mission.list[0]);
      this.fridgeOpen = false;
      this.shop();
      if (free) Voice.speakId('mart-free-play');
      else Voice.feedback(products[mission.list[0]][0]);
    };
    this.button(486, 624, UI.actionWidth, '자유 놀이', () => start(true), 0xbde7ff);
    const go = this.button(794, 624, UI.actionWidth, '장보러 가기', () => start(false), gold);
    this.hint(() => this.pulse(go));
    Voice.speak(mission.request);
  }

  private nextItem(): Product | undefined {
    return this.trip.mission?.list.find(id => this.trip.needed(id) > 0);
  }

  private shop(): void {
    this.clearPage();
    const { cart, mission, ready } = this.trip;
    const { name, stock } = aisles[this.aisle];
    const turn = (dir: number) => {
      this.aisle = Phaser.Math.Wrap(this.aisle + dir, 0, aisles.length);
      this.shop();
      Voice.feedback(aisles[this.aisle].name);
    };
    this.panel(445, 133, 552, 66, mint);
    this.label(445, 123, name, 28, 350);
    aisles.forEach((_, i) => this.put(this.add.circle(390 + i * 22, 151, 6,
      i === this.aisle ? 0x147369 : 0xffffff)));
    for (const dir of [-1, 1]) {
      this.put(arrow(this, 445 + dir * 282, 133, dir, () => turn(dir))).setScale(.82);
    }
    this.picture(445, 366, 'mart-shelf', 800, 400);
    this.zone(445, 366, 800, 400).on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const start = pointer.worldX;
      this.gesture.begin(pointer, {
        move: () => {}, cancel: () => {},
        release: p => { if (Math.abs(p.x - start) > 64) turn(p.x < start ? 1 : -1); },
      });
    });
    const pictures = new Map<Product, Phaser.GameObjects.Image>();
    const cols = Math.ceil(stock.length / 2);
    const rows = [stock.slice(0, cols), stock.slice(cols)];
    const note = this.trip.mission ? '엄마의 쪽지' : '자유 놀이';
    this.panel(1050, 329, 354, 440);
    this.picture(1050, 107, 'heart', 48);
    this.label(1050, 154, note, 31, 304, '#146c66');
    if (mission) this.zone(1050, 149, 320, 68).on('pointerdown', () => Voice.speak(mission.request));
    const items = mission ? [...new Set(mission.list)] : [...new Set(cart)];
    const spacing = Math.min(81, 337 / Math.max(1, items.length));
    const shortcuts = new Map<Product, Phaser.GameObjects.Image>();
    if (!items.length) {
      this.picture(1050, 314, 'mart-icon', 214);
      this.label(1050, 471, '마음껏 골라요!', 25, 306);
    }
    items.forEach((id, i) => {
      const y = 186 + spacing * (i + .5);
      const count = cart.filter(item => item === id).length;
      const needed = this.trip.needed(id);
      this.put(this.add.rectangle(1050, y + spacing / 2, 300, 2, 0xecdcbf));
      shortcuts.set(id, this.picture(936, y, products[id][2], spacing * .94));
      this.label(1047, y, products[id][0], 24, 133);
      if (!needed && mission) this.check(1170, y);
      else this.label(1167, y, mission ? count + '/' + (count + needed) : '×' + count, 25, 72);
      this.zone(1050, y, 326, spacing).on('pointerdown', () => {
        if (this.gesture.active) return;
        Voice.speak(products[id][0]);
        Voice.follow('여기서 찾아보자!');
        this.aisle = section(id);
        this.shop();
      });
    });

    this.panel(465, 630, 810, 115, 0xd4fbf1);
    const trolley = this.put(this.add.container(133, 618).setSize(150, 146));
    trolley.add(this.picture(0, 0, 'mart-cart', 155));
    cart.slice(0, 3).forEach((id, i) => {
      trolley.add(this.picture(-23 + i * 29, -33 - (i % 2) * 13, products[id][2], 51));
    });
    this.drag(trolley, () => false, () => turn(1), undefined, dx => {
      if (Math.abs(dx) > 36) turn(dx > 0 ? -1 : 1);
    });
    this.tweens.add({ targets: trolley, angle: 3, yoyo: true, repeat: -1, duration: 950, ease: 'Sine.inOut' });
    const slot = (i: number) => 266 + 101 * i;
    for (let i = 0; i < capacity; i++) {
      this.put(this.add.circle(slot(i), 631, 46, 0xffffff, .72));
      if (cart[i]) {
        this.picture(slot(i), 631, products[cart[i]][2], 99);
        this.put(this.add.circle(slot(i) + 32, 599, 16, 0xf87171))
          .setStrokeStyle(3, 0xffffff);
        this.put(this.label(slot(i) + 32, 598, '×', 20, 22, '#ffffff'));
        this.zone(slot(i), 631, 96, 96).on('pointerdown', () => {
          if (this.gesture.active) return;
          const removed = this.trip.remove(i);
          if (!removed) return;
          AudioManager.sfx('pop');
          Voice.feedback(products[removed][0]);
          if (mission) Voice.follow(mission.request);
          this.shop();
        });
      }
    }
    const checkout = this.button(1060, 630, 304, '계산하러 가기', () => this.scanPage(), gold);
    checkout.setEnabled(ready);
    const suggest = () => {
      if (ready) return this.pulse(checkout);
      const item = this.nextItem();
      const target = item ? pictures.get(item) ?? shortcuts.get(item) : pictures.get(stock[0]);
      if (target) this.pulse(target);
    };
    this.hint(suggest);
    this.idleHelp(suggest, () => {
      if (this.gesture.active) return;
      if (ready) {
        this.demoFinger({ x: 1060, y: 582 }, { x: 1060, y: 628 });
        return;
      }
      const item = this.nextItem();
      const target = item ? pictures.get(item) ?? shortcuts.get(item) : pictures.get(stock[0]);
      if (target) this.demoFinger({ x: target.x, y: target.y - 46 }, { x: 133, y: 618 });
    });

    const produce = this.aisle === section('apple') || this.aisle === section('carrot');
    const bakery = this.aisle === section('bread');
    const pick = new Map<Product, () => void>();
    rows.forEach((row, j) => row.forEach((id, i) => {
      const x = 445 + (i - (row.length - 1) / 2) * (row.length === 2 ? 310 : 225);
      const y = 259 + j * 178;
      const [label, price, texture] = products[id];
      this.put(this.add.ellipse(x, y + 53, 114, 20, 0x874c1b, .16));
      const pic = this.picture(x, y, texture, 141);
      pictures.set(id, pic);
      this.put(this.add.graphics()).fillStyle(0xfff9e6).fillRoundedRect(x - 103, y + 72, 206, 36, 11);
      this.label(x - 41, y + 90, label, 21, 106);
      this.label(x + 59, y + 90, won(price), 20, 79, '#a24c19');
      if (mission?.list.includes(id) && !this.trip.needed(id)) this.check(x + 63, y - 42);
      const select = () => {
        if (!this.trip.add(id)) {
          const next = this.nextItem();
          Voice.speak(next ? [label, '우리 쪽지를 다시 볼까?', products[next][0]].join('\n')
            : '다 담았다! 계산하러 가자.');
          suggest();
          return;
        }
        AudioManager.sfx('wood');
        Voice.feedback(label);
        if (this.trip.ready && (mission || cart.length === capacity)) Voice.follow('다 담았다! 계산하러 가자.');
        this.shop();
        this.fly(texture, x, y, slot(cart.length - 1), 631, 126);
        if (this.trip.ready) this.stars(1060, 627);
      };
      pick.set(id, select);
      this.drag(pic, p => p.y >= 545 && p.x < 930, select, undefined, (dx, dy) => {
        if (produce && y + dy < 106 && Math.abs(x + dx - 306) < 150) {
          weigh(id);
          return;
        }
        if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy)) turn(dx < 0 ? 1 : -1);
      });
    }));
    // These extra toys are optional: the normal tap and cart gestures always work.
    let reading: Phaser.GameObjects.Container | undefined;
    const weigh = (id: Product) => {
      const grams = weights[id];
      if (!grams) return;
      const key = products[id][2];
      reading?.destroy();
      reading = this.put(this.add.container());
      reading.add(this.put(this.add.rectangle(361, 52, 104, 49, 0xfff1cc)));
      reading.add(this.picture(251, 22, key, 51));
      reading.add(this.label(361, 52, grams + ' g', 24, 105));
      WebAudioBus.note(6);
      Voice.feedback(products[id][0] + '\n' + grams + ' g');
    };
    if (produce || bakery) {
      this.panel(304, 51, 254, 67, 0xfff1cc);
      const tool = this.picture(251, 54, produce ? 'mart-scale' : 'mart-tongs', 91);
      this.label(361, 52, produce ? '저울' : '집게', 23, 109);
      let target: Product | undefined;
      this.drag(tool, point => {
        target = stock.find(id => {
          const pic = pictures.get(id)!;
          return Math.abs(pic.x - point.x) <= 90 && Math.abs(pic.y - point.y) <= 85;
        });
        return !!target;
      }, () => {
        const id = target ?? stock.find(id => this.trip.needed(id)) ?? stock[0];
        target = undefined;
        if (bakery) pick.get(id)?.();
        else weigh(id);
      });
    }
    if (this.aisle === section('milk') && !this.fridgeOpen) this.fridge(turn, suggest);
  }

  private fridge(turn: (dir: number) => void, suggest: () => void): void {
    const door = this.put(this.add.container(75, 181).setSize(740, 358));
    const glass = this.add.graphics().fillStyle(0xbbefff, .42).fillRoundedRect(0, 0, 740, 358, 22);
    glass.lineStyle(10, 0xe8fbff).strokeRoundedRect(0, 0, 740, 358, 22);
    glass.fillStyle(0xffffff).fillRoundedRect(691, 98, 26, 150, 13);
    door.add(glass);
    const open = this.button(445, 355, 270, '냉장고 열기', () => reveal(), 0xaeebff);
    const reveal = () => {
      if (this.fridgeOpen) return;
      this.fridgeOpen = true;
      this.hint(suggest);
      open.destroy();
      AudioManager.sfx('latch');
      this.tweens.add({ targets: door, scaleX: 0, duration: 340, onComplete: () => door.destroy() });
    };
    const cover = this.zone(445, 360, 740, 358);
    cover.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const start = p.worldX;
      this.gesture.begin(p, {
        move: () => {}, cancel: () => {},
        release: point => {
          if (Math.abs(point.x - start) > 80) turn(point.x > start ? -1 : 1);
          else reveal();
        },
      });
    });
    door.once('destroy', () => cover.destroy());
    this.hint(() => this.pulse(open));
  }

  private scanPage(): void {
    this.clearPage();
    const { cart, scanned } = this.trip;
    const heading = this.heading('리더기를 옮기거나 물건을 눌러요');
    this.panel(640, 378, 1134, 239, 0x52ccb8, 55);
    const belt = this.put(this.add.graphics());
    belt.fillStyle(0x345772).fillRoundedRect(95, 278, 1090, 196, 41);
    for (let i = 0; i < 22; i++) {
      belt.fillStyle(0x446981).fillRoundedRect(115 + i * 48, 289, 43, 174, 16);
    }
    const total = this.register(640, 602, '합계', 0);
    const basket = this.picture(1071, 591, 'mart-cart', 174);
    const targets = cart.map((id, i) => {
      const x = 640 + (i - (cart.length - 1) / 2) * Math.min(220, 1000 / cart.length);
      const image = this.picture(x, 359, products[id][2], 151);
      this.tweens.add({ targets: image, x: { from: x - 120, to: x }, alpha: { from: 0, to: 1 },
        duration: 310, ease: 'Quad.out' });
      const barcode = this.put(this.add.graphics());
      barcode.fillStyle(0xffffff).fillRoundedRect(x - 48, 427, 96, 31, 6);
      for (let j = 0; j < 16; j++) {
        barcode.fillStyle(0x213e56).fillRect(x - 40 + 5 * j, 431, j % 3 + 1, 23);
      }
      const touch = this.zone(x, 374, 164, 209);
      return { x, image, barcode, touch };
    });
    const scanner = this.picture(233, 590, 'mart-scanner', 189);
    const scan = (index: number) => {
      if (!this.trip.scan(index)) return;
      const { x, image, barcode, touch } = targets[index];
      touch.disableInteractive();
      const [name, price, key] = products[cart[index]];
      WebAudioBus.beep();
      Voice.feedback(name + '\n' + won(price));
      const priceTag = this.label(x, 222, won(price), 24, 149, '#184c60').setStroke('#ffffff', 7);
      this.tweens.add({ targets: priceTag, y: 201, alpha: 0, delay: 800, duration: 360,
        onComplete: () => priceTag.destroy() });
      total.setText(won(this.trip.total));
      const light = this.put(this.add.rectangle(x, 442, 133, 7, 0xff3344));
      this.tweens.add({ targets: light, y: 310, duration: 185, onComplete: () => {
        light.destroy();
        image.setVisible(false);
        barcode.setVisible(false);
        this.check(x, 372);
        this.fly(key, x, 358, 1070, 598);
        this.later(350, () => {
          this.picture(1034 + index % 3 * 37, 551 - Math.floor(index / 3) * 23, key, 61);
          this.pulse(basket);
        });
      } });
      if (scanned.size === cart.length) {
        heading.setText('모두 찍었어요!');
        this.later(1350, () => this.payPage());
      }
    };
    targets.forEach(({ touch }, i) => touch.on('pointerdown', () => {
      if (this.gesture.active || scanned.has(i)) return;
      this.tweens.killTweensOf(scanner);
      scanner.setPosition(233, 590);
      this.tweens.add({ targets: scanner, x: targets[i].x + 44, y: 448, yoyo: true, duration: 184 });
      scan(i);
    }));
    const near = (p: Phaser.Math.Vector2) => {
      if (p.y < 219 || p.y > 523) return;
      const index = targets.findIndex(t => Math.abs(t.x - p.x) < 90);
      if (index >= 0) scan(index);
    };
    this.drag(scanner, p => { near(p); return false; }, () => {
      const i = cart.findIndex((_, n) => !scanned.has(n));
      if (i >= 0) scan(i);
    }, near);
    const nudge = () => {
      const next = targets.find((_, i) => !scanned.has(i));
      if (next) this.pulse(next.image);
    };
    this.hint(nudge);
    this.idleHelp(nudge, () => {
      if (this.gesture.active) return;
      const next = targets.find((_, i) => !scanned.has(i));
      if (next) this.demoFinger({ x: 233, y: 590 }, { x: next.x, y: 359 });
    });
    Voice.speak('물건을 톡 누르거나, 리더기로 찍어 볼까?');
  }

  private payPage(): void {
    this.clearPage();
    const { total, denominations, mission } = this.trip;
    const message = this.heading('돈을 눌러 보거나 계산대로 옮겨요');
    this.register(276, 267, '내야 할 돈', total, 328);
    const paid = this.register(640, 267, '낸 돈', 0, 328);
    const rest = this.register(1004, 267, '더 내야 할 돈', total, 328);
    this.panel(640, 424, 740, 107, mint);
    const tray = this.label(640, 425, '여기에 돈을 놓아요', 28, 483);
    this.panel(640, 599, 1124, 166, 0xffecbb);
    this.picture(185, 594, 'mart-wallet', 178);
    const guide = this.put(this.add.graphics());
    const pieces = denominations.map((amount, i) => {
      const x = 729 + (i - (denominations.length - 1) / 2) * 229;
      const piece = this.money(x, 592, amount);
      this.drag(piece, p => p.y < 496, () => {
        if (!this.trip.pay(amount)) return;
        const left = total - this.trip.paid;
        this.coinSound();
        const copy = this.money(x, 592, amount);
        this.tweens.add({ targets: copy, x: 640, y: 419, scale: .66, alpha: 0, duration: 400,
          onComplete: () => copy.destroy() });
        paid.setText(won(this.trip.paid));
        AudioManager.sfx('coin');
        rest.setText(won(Math.max(0, left)));
        guide.clear();
        if (left <= 0) {
          pieces.forEach(p => p.disableInteractive());
          if (left < 0) {
            message.setText('거스름돈을 돌려받았어요!');
            tray.setText(won(-left));
            Voice.speak('거스름돈이야.\n' + won(-left));
            this.returnChange();
          } else {
            message.setText('딱 맞게 냈어요!');
            tray.setText(won(total));
            Voice.speak('딱 맞네!');
            this.stars(640, 440);
          }
          this.later(1250, () => this.receipt());
        } else {
          Voice.feedback(won(this.trip.paid));
          suggest();
        }
      });
      return piece;
    });
    const nextAmount = () => {
      const choices = denominations.filter(n => n <= total - this.trip.paid);
      return choices[choices.length - 1] ?? denominations[0];
    };
    const suggest = () => {
      if (this.trip.paid >= total) return;
      const amount = nextAmount();
      const target = pieces[denominations.indexOf(amount)];
      if (!target || this.gesture.active) return;
      guide.clear().fillStyle(0xffcf30).fillRoundedRect(target.x - target.width / 2 - 9,
        target.y - target.height / 2 - 9, target.width + 18, target.height + 24, amount < 1000 ? target.width / 2 + 9 : 23);
      this.pulse(target);
    };
    if (mission?.level === 1) suggest();
    this.hint(suggest, mission?.level === 1 ? 1900 : 4200);
    this.idleHelp(suggest, () => {
      if (this.trip.paid >= total || this.gesture.active) return;
      const amount = nextAmount();
      if (amount === undefined) return;
      const target = pieces[denominations.indexOf(amount)];
      if (target) this.demoFinger({ x: target.x, y: target.y - 20 }, { x: 640, y: 425 });
    });
    Voice.follow(['모두 얼마일까?', won(total), '돈을 누르거나 여기로 옮겨 볼까?'].join('\n'));
  }

  private returnChange(): void {
    // Show the refund during the usual payment feedback, with no extra input.
    this.trip.change.forEach((amount, i) => {
      const piece = this.money(394, 420, amount, .62).setVisible(false);
      this.tweens.add({
        targets: piece, x: 185, y: 594, scale: .25, alpha: 0,
        delay: 180 + i * 65, duration: 430, ease: 'Quad.in',
        onStart: () => piece.setVisible(true),
        onComplete: () => piece.destroy(),
      });
    });
  }

  private receipt(): void {
    this.clearPage();
    this.heading('영수증을 아래로 당겨요');
    const { cart, total, paid } = this.trip;
    this.panel(640, 264, 640, 110, mint);
    this.put(this.add.rectangle(640, 252, 512, 22, 0x27445e));
    const paper = this.put(this.add.container(640, 454).setSize(448, 406));
    paper.add(this.add.rectangle(3, 5, 448, 406, 0x27445e, .16));
    paper.add(this.add.rectangle(0, 0, 448, 406, 0xfffefa));
    const line = (x: number, y: number, value: string, w: number, size = 22) =>
      paper.add(this.label(x, y, value, size, w));
    line(0, -173, '태리마트', 356, 29);
    cart.forEach((id, i) => {
      const [name, price, texture] = products[id];
      const row = Math.min(68, 204 / cart.length);
      const y = -42 + (i - (cart.length - 1) / 2) * row;
      paper.add(this.picture(-159, y, texture, row + 4));
      line(-35, y, name, 191);
      line(129, y, won(price), 148);
    });
    paper.add(this.add.rectangle(0, 73, 395, 3, 0xabc3ca));
    ['합계', '낸 돈', '거스름돈'].forEach((caption, i) => {
      line(-97, 97 + 38 * i, caption, 188, 24);
      line(108, 97 + 38 * i, won([total, paid, paid - total][i]), 190, 24);
    });
    const feed = this.tweens.add({ targets: paper, scaleY: { from: .06, to: 1 },
      y: { from: 265, to: 454 }, ease: 'Stepped', easeParams: [12], duration: 720 });
    AudioManager.sfx('printer');
    this.drag(paper, () => paper.y > 493, () => {
      feed.stop();
      paper.disableInteractive();
      WebAudioBus.wipe(.7);
      AudioManager.sfx('whoosh');
      if (this.trip.mission) this.selected = (this.selected + 1) % missions.length;
      const { isNew } = completeGame('mart', this.selected);
      this.tweens.add({ targets: paper, y: 960, angle: 8, duration: 340, onComplete: () => this.finish(isNew) });
    });
    this.hint(() => this.pulse(paper));
    Voice.follow('영수증을 아래로 쭉 당겨 봐.');
  }

  private finish(isNew: boolean): void {
    this.clearPage(true);
    this.family();
    this.heading('태리야, 장 봐 줘서 고마워!');
    this.panel(640, 365, 560, 329);
    const sticker = getStickerForGame('mart')!;
    const badge = createStickerBadge(this, sticker, 616, 316, 190);
    badge.setScale(0.2);
    this.put(badge);
    this.tweens.add({ targets: badge, scaleX: 1, scaleY: 1, duration: 440, ease: 'Back.easeOut' });
    this.tweens.add({ targets: badge, angle: { from: -4, to: 4 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const marcher = createStickerMarcher(this, sticker, 790, 378, 0.95);
    if (marcher) {
      marcher.setFlipX(true);
      this.put(marcher);
      this.tweens.add({ targets: marcher, y: marcher.y - 9, duration: 390, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    this.label(640, 448, '장보기 달인', 37, 485, '#146c66');
    this.label(640, 494, isNew ? '새 친구가 퍼레이드에 합류해요!' : '스티커를 또 만났어요!', 23, 496);
    this.stars(640, 300);
    AudioManager.sfx('success');
    Voice.speak('태리야, 장 봐 줘서 고마워!');
    const recipe = RECIPES.findIndex(r => r.ingredients.every(key =>
      this.trip.cart.some(id => products[id][2] === key)));
    this.button(recipe < 0 ? 486 : 332, 624, UI.actionWidth, '지도', () => this.goHome(), 0xbde7ff);
    this.button(recipe < 0 ? 794 : 640, 624, UI.actionWidth, '다시 장보기', () => {
      this.intro();
    }, gold);
    if (recipe >= 0) {
      this.button(948, 624, UI.actionWidth, '엄마랑 요리하기', () => {
        this.scene.start('CookingScene', { shoppingRecipe: recipe });
      });
    }
  }
}
