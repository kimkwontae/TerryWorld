import Phaser from 'phaser';
import { AudioManager } from '../../systems/AudioManager';
import { completeGame } from '../../systems/RewardManager';
import { SaveManager } from '../../systems/SaveManager';
import { WebAudioBus } from '../../systems/WebAudioBus';
import { Voice } from '../../systems/Voice';
import { arrow } from '../../ui/parkArt';
import { RECIPES } from '../cooking/recipes';
import { MartStage, gold, mint, won } from './MartStage';
import { aisles, capacity, missions, products, section, Shopping, type Product } from './shopping';

const counts = ['하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'];
const weights: Partial<Record<Product, number>> = {
  apple: 200, banana: 150, strawberry: 30, orange: 180, pineapple: 950, lemon: 100,
  tomato: 150, carrot: 120, onion: 180, corn: 250,
};
const request = '태리야, 이걸 사다 줄래?';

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
    this.selected = (SaveManager.get().playedGames.mart ?? 0) % missions.length;
    this.intro();
  }

  private intro(): void {
    this.clearPage(true);
    this.family();
    const mission = missions[this.selected];
    const list = [...new Set(mission.list)];
    this.heading(request, 145, 616);
    this.panel(640, 375, 618, 323);
    this.picture(640, 216, 'heart', 57);
    this.label(640, 271, mission.title, 34, 420, '#136459');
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
      this.zone(x, 390, 138, 169).on('pointerdown', () => Voice.speak(products[id][0]));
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
      Voice.speak(free ? '마음껏 골라요!' : products[mission.list[0]][0]);
    };
    this.button(484, 626, 248, '자유 놀이', () => start(true), 0xbde7ff);
    const go = this.button(776, 626, 296, '장보러 가기', () => start(false), gold);
    this.hint(() => this.pulse(go));
    Voice.speak([request, ...mission.list.map(id => products[id][0])].join('\n'));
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
      Voice.speak(aisles[this.aisle].name);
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
        const key = products[cart[i]][2];
        this.picture(slot(i), 631, key, 99);
        this.zone(slot(i), 631, 98, 108).on('pointerdown', () => {
          if (this.gesture.active) return;
          this.trip.remove(i);
          this.shop();
          AudioManager.sfx('pop');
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
          Voice.speak(next ? [label, '다음 물건을 찾아봐요!', products[next][0]].join('\n')
            : '계산하러 가요!');
          suggest();
          return;
        }
        AudioManager.sfx('pop');
        Voice.speak(label);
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
      Voice.speak(products[id][0] + '\n' + grams + ' g');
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
      AudioManager.sfx('whoosh');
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
      Voice.speak(name + '\n' + won(price));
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
    this.hint(() => {
      const next = targets.find((_, i) => !scanned.has(i));
      if (next) this.pulse(next.image);
    });
    Voice.speak('리더기를 옮기거나 물건을 눌러요');
  }

  private payPage(): void {
    this.clearPage();
    const { total, denominations, mission } = this.trip;
    const message = this.heading('돈을 눌러 보거나 계산대로 옮겨요');
    this.register(276, 267, '내야 할 돈', total, 328);
    const paid = this.register(640, 267, '낸 돈', 0, 328);
    const rest = this.register(1004, 267, '더 내야 할 돈', total, 328);
    this.panel(640, 424, 740, 107, mint);
    this.label(640, 425, '여기에 돈을 놓아요', 28, 483);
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
        rest.setText(won(Math.max(0, left)));
        guide.clear();
        if (left <= 0) {
          pieces.forEach(p => p.disableInteractive());
          const text = left === 0 ? '딱 맞게 냈어요!' : '거스름돈을 받아요!';
          message.setText(text);
          Voice.speak(text);
          this.stars(640, 440);
          this.later(1250, () => left ? this.changePage() : this.receipt());
        } else {
          Voice.speak(won(this.trip.paid));
          suggest();
        }
      });
      return piece;
    });
    const suggest = () => {
      if (this.trip.paid >= total) return;
      const amount = denominations.filter(n => n <= total - this.trip.paid).at(-1)!;
      const target = pieces[denominations.indexOf(amount)];
      if (this.gesture.active) return;
      guide.clear().fillStyle(0xffcf30).fillRoundedRect(target.x - target.width / 2 - 9,
        target.y - target.height / 2 - 9, target.width + 18, target.height + 24, amount < 1000 ? target.width / 2 + 9 : 23);
      this.pulse(target);
    };
    if (mission?.level === 1) suggest();
    this.hint(suggest, mission?.level === 1 ? 1900 : 4200);
    Voice.speak('내야 할 돈' + '\n' + won(total));
  }

  private changePage(): void {
    this.clearPage();
    const { change, paid, total } = this.trip;
    this.heading('거스름돈을 지갑에 넣어요');
    this.register(640, 268, '거스름돈', paid - total);
    const wallet = this.picture(640, 604, 'mart-wallet', 198);
    let collected = 0;
    const pieces = change.map((amount, i) => {
      const x = 640 + (i - (change.length - 1) / 2) * Math.min(198, 1090 / change.length);
      const piece = this.money(x, 436, amount, Math.min(.86, 4.95 / change.length));
      this.drag(piece, p => p.y > 493, () => {
        this.tweens.killTweensOf(piece);
        piece.disableInteractive();
        this.coinSound();
        Voice.speak(counts[collected++]);
        this.tweens.add({ targets: piece, x: 640, y: 600, scale: .26, alpha: 0,
          duration: 320, onComplete: () => piece.destroy() });
        this.pulse(wallet);
        if (collected === change.length) this.later(820, () => this.receipt());
      });
      this.tweens.add({ targets: piece, y: { from: 320, to: 436 }, duration: 360,
        ease: 'Bounce.out', delay: i * 55 });
      return piece;
    });
    this.hint(() => {
      const next = pieces.find(piece => piece.input?.enabled);
      if (next) this.pulse(next);
    });
    Voice.speak('거스름돈' + '\n' + won(paid - total));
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
    WebAudioBus.wipe();
    this.drag(paper, () => paper.y > 493, () => {
      feed.stop();
      paper.disableInteractive();
      WebAudioBus.wipe(.7);
      AudioManager.sfx('whoosh');
      this.tweens.add({ targets: paper, y: 960, angle: 8, duration: 340, onComplete: () => this.unpack() });
    });
    this.hint(() => this.pulse(paper));
    Voice.speak('영수증을 아래로 당겨요');
  }

  private unpack(): void {
    this.clearPage(true);
    this.family();
    this.heading('산 물건을 식탁에 올려요');
    this.panel(640, 335, 621, 244, 0xffdb9b, 53);
    this.panel(640, 591, 762, 146, mint);
    this.picture(296, 565, 'mart-cart', 158);
    const { cart } = this.trip;
    let left = cart.length;
    const goods = cart.map((id, i) => {
      const x = 684 + (i - (cart.length - 1) / 2) * Math.min(128, 640 / cart.length);
      const item = this.picture(x, 589, products[id][2], 113);
      this.drag(item, p => p.y < 498, () => {
        item.disableInteractive();
        this.tweens.killTweensOf(item);
        const columns = Math.min(3, cart.length);
        const row = Math.floor(i / columns);
        const rowLength = Math.min(columns, cart.length - row * columns);
        const tx = 640 + ((i % columns) - (rowLength - 1) / 2) * 164;
        const ty = cart.length <= 3 ? 335 : 281 + row * 108;
        this.tweens.add({ targets: item, x: tx, y: ty, ease: 'Back.out', duration: 420 });
        AudioManager.sfx('pop');
        Voice.speak(products[id][0]);
        if (--left === 0) this.later(980, () => this.finish());
      });
      return item;
    });
    this.hint(() => {
      const next = goods.find(item => item.input?.enabled);
      if (next) this.pulse(next);
    });
    Voice.speak('산 물건을 식탁에 올려요');
  }

  private finish(): void {
    this.clearPage(true);
    const reward = completeGame('mart');
    this.family();
    this.heading('태리야, 도와줘서 고마워!');
    this.panel(640, 365, 560, 329);
    this.picture(640, 319, 'mart-icon', 210);
    this.label(640, 448, '장보기 달인', 37, 485, '#146c66');
    this.label(640, 494, reward.isNew ? '새 스티커를 받았어요!' : '스티커를 또 만났어요!', 23, 496);
    this.stars(640, 300);
    AudioManager.sfx('success');
    Voice.speak('태리야, 도와줘서 고마워!');
    const recipe = RECIPES.findIndex(r => r.ingredients.every(key =>
      this.trip.cart.some(id => products[id][2] === key)));
    this.button(recipe < 0 ? 482 : 342, 627, 262, '놀이동산으로', () => this.goHome(), 0xbde7ff);
    this.button(recipe < 0 ? 798 : 640, 627, 268, '다시 장보기', () => {
      this.selected = (this.selected + 1) % missions.length;
      this.intro();
    }, gold);
    if (recipe >= 0) {
      this.button(945, 627, 294, '엄마랑 요리하기', () => {
        this.scene.start('CookingScene', { shoppingRecipe: recipe });
      });
    }
  }
}
