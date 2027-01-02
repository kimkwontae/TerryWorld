import Phaser from 'phaser';
import { Voice } from '../../systems/Voice';
import { stageGameReward } from '../../systems/RewardManager';
import { gameText } from '../../ui/gameText';
import { INK, UI } from '../../ui/theme';
import { SCENE_KEYS } from '../../game/events';
import { AudioManager } from '../../systems/AudioManager';
import { BaseGameScene } from '../BaseGameScene';
import { applyViewportCamera } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { SaveManager } from '../../systems/SaveManager';
import { firstStickerCount } from '../../game/firstSticker';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { CATEGORIES } from './clawData';
import { Crane, slots, chute, shelfSwipe, type ShelfDirection } from './crane';

const total = CATEGORIES.reduce((n, category) => n + category.items.length, 0);
const lever = { x: 216, y: 613 };
const red = { x: 1064, y: 597 };

export class ClawMachineScene extends BaseGameScene {
  protected readonly toySet = 'scene-claw';
  private crane!: Crane;
  private prizes: Phaser.GameObjects.Image[] = [];
  private shelfName!: Phaser.GameObjects.Text;
  private pages!: Phaser.GameObjects.Graphics;
  private arrows: Phaser.GameObjects.Graphics[] = [];
  private head!: Phaser.GameObjects.Image;
  private arm!: Phaser.GameObjects.Graphics;
  private guide!: Phaser.GameObjects.Graphics;
  private stick!: Phaser.GameObjects.Image;
  private button!: Phaser.GameObjects.Image;
  private hand!: Phaser.GameObjects.Image;
  private count!: Phaser.GameObjects.Text;
  private word!: Phaser.GameObjects.Text;
  private picture!: Phaser.GameObjects.Image;
  private card!: Phaser.GameObjects.Container;
  private misses = 0;
  private hint!: Phaser.GameObjects.Text;
  private gesture!: ScenePointerGesture;
  private readonly tilt = new Phaser.Math.Vector2();
  private goal = 3;
  private elapsed = 0;
  private idle = 0;
  private focus = -2;

  constructor() { super('ClawMachineScene'); }

  create() {
    AudioManager.playMusic('claw');
    applyViewportCamera(this);
    setBackdrop(this, 0xffe4ec, 0xfff5d8);
    this.setupCommonUi('인형뽑기');
    this.crane = new Crane();
    this.goal = firstStickerCount('claw-machine', total, SaveManager.hasSticker('sticker-claw-machine'));
    this.idle = this.elapsed = 0;
    this.tilt.set(0);
    this.gesture = new ScenePointerGesture(this);
    this.guide = this.add.graphics();
    this.prizes = slots.map(({ x, y }, i) => {
      this.add.ellipse(x, y + 48, 98, 19, 0x356d93, .21).setDepth(1);
      return this.add.image(x, y, this.crane.items[i].texture).setDepth(2);
    });
    this.arm = this.add.graphics().setDepth(8);
    this.head = this.add.image(0, 0, 'crane-head').setDisplaySize(94, 66).setDepth(9);
    this.stick = this.add.image(0, 0, 'crane-stick').setDisplaySize(78, 78).setDepth(9);
    this.button = this.add.image(red.x, red.y, 'crane-button').setDepth(8);
    this.hand = this.add.image(0, 0, 'help-hand').setDisplaySize(78, 91).setOrigin(.32, .04).setAngle(-14).setDepth(15);
    this.createCard();
    this.add.graphics().fillStyle(0xfffef2, .96)
      .fillRoundedRect(156, 26, 256, 58, 29).fillRoundedRect(855, 26, 152, 58, 29);
    this.shelfName = this.caption(230, 56, '', 125);
    this.pages = this.add.graphics();
    this.count = this.caption(931, 56, '', 130);
    this.misses = 0;
    this.showShelf(0);
    this.add.zone(710, 331, 905, 372).setInteractive().on('pointerdown',
      (p: Phaser.Input.Pointer) => this.touchShelf(p));
    this.add.zone(lever.x, 603, 210, 168).setInteractive().on('pointerdown', this.moveLever, this);
    this.add.zone(red.x, red.y, 211, 149).setInteractive().on('pointerdown', () => {
      if (this.crane.phase !== 'aim') return;
      this.gesture.cancel();
      this.crane.grab();
      this.idle = 0;
      this.hint.setText('집게가 내려가요!');
      AudioManager.sfx('click');
    });
    Voice.speakId('start-claw-machine');
    this.readTarget(true);
    this.update(0, 0);
  }

  private createCard() {
    const panel = this.add.graphics()
      .fillStyle(0xc85938).fillRoundedRect(-213, -65, 426, 140, 32)
      .fillStyle(0xffb72b).fillRoundedRect(-213, -71, 426, 140, 32)
      .fillStyle(0xfffefa).fillRoundedRect(-207, -65, 414, 128, 27)
      .fillStyle(0xffefc3).fillCircle(-139, -1, 60)
      .fillStyle(0xd9f7f0).fillRoundedRect(-61, -52, 248, 41, 20);
    this.picture = this.add.image(-139, -1, this.crane.items[0].texture);
    this.hint = gameText(this, 63, -31, '', { fontSize: 24, color: '#096764' }).setOrigin(.5).fitTo(228, 36);
    this.word = gameText(this, 63, 23, '', { fontSize: 51, color: INK }).setOrigin(.5).fitTo(262, 64);
    this.card = this.add.container(640, 599, [panel, this.picture, this.hint, this.word])
      .setSize(426, 146).setDepth(12).setInteractive();
    this.card.on('pointerdown', (p: Phaser.Input.Pointer) => this.touchShelf(p, true));

    this.arrows = ([-1, 1] as const).map(direction => {
      const x = 640 + direction * 268;
      const button = this.add.graphics().setPosition(x, 599).setDepth(10)
        .fillStyle(0x177788).fillCircle(0, 6, 42)
        .fillStyle(0x20bdae).fillCircle(0, 0, 42)
        .lineStyle(4, 0x9ff8e4).strokeCircle(0, -1, 38)
        .lineStyle(11, 0xffffff).beginPath()
        .moveTo(-7 * direction, -18).lineTo(10 * direction, -1).lineTo(-7 * direction, 16).strokePath();
      this.add.zone(x, 600, 104, 130).setInteractive().on('pointerdown', () => this.turnShelf(direction));
      return button;
    });
  }

  private turnShelf(direction: ShelfDirection) {
    const c = this.crane;
    if (c.phase !== 'aim' || this.gesture.active) return;
    const index = c.adjacentShelf(direction);
    if (index === c.category) return;
    AudioManager.sfx('gear');
    this.showShelf(index);
    this.readTarget();
    this.prizes.forEach((image, i) => {
      if (!image.visible) return;
      image.setX(slots[i].x + direction * 48).setAlpha(.3);
      this.tweens.add({ targets: image, x: slots[i].x, alpha: 1, duration: 185, ease: 'Quad.easeOut' });
    });
  }

  private pulseCard() {
    this.tweens.killTweensOf(this.card);
    this.card.setScale(1);
    this.tweens.add({ targets: this.card, scale: 1.035, yoyo: true, duration: 190, ease: 'Sine.easeOut' });
  }

  private readTarget(afterGuide = false) {
    const label = this.crane.target?.label;
    if (!label) return;
    if (afterGuide) Voice.follow(label);
    else Voice.speak(label);
  }

  private caption(x: number, y: number, text: string, width: number) {
    return gameText(this, x, y, text, { fontSize: UI.body, color: INK,
      stroke: '#fffdf2', strokeThickness: 8 }).setOrigin(.5).fitTo(width).setDepth(12);
  }

  private showShelf(index: number) {
    const c = this.crane;
    c.select(index);
    if (!c.target) return;
    if (this.picture.texture.key !== c.target.texture || !this.word.text) {
      this.misses = 0;
      this.word.setText(c.target.label);
      this.picture.setTexture(c.target.texture).setDisplaySize(132, 132);
      this.pulseCard();
    }
    this.idle = 0;
    this.focus = -2;
    this.shelfName.setText(CATEGORIES[c.category].title);
    this.pages.clear();
    CATEGORIES.forEach((category, i) => {
      const done = category.items.every(item => c.won.has(item));
      this.pages.fillStyle(done ? 0xffb72b : i === c.category ? 0x10ad9f : 0xc4d5dd)
        .fillCircle(316 + i * 23, 55, i === c.category ? 9 : 6);
    });
    const canTurn = c.adjacentShelf(1) !== c.category;
    this.arrows.forEach(button => button.setAlpha(canTurn ? 1 : .28));
    this.prizes.forEach((image, i) => {
      this.tweens.killTweensOf(image);
      image.setAlpha(1).setTexture(c.items[i].texture).setDisplaySize(123, 123).setDepth(2)
        .setPosition(slots[i].x, slots[i].y).setAngle(0).setVisible(!c.won.has(c.items[i]));
    });
    this.count.setText(c.won.size + ' / ' + this.goal);
  }

  private touchShelf(pointer: Phaser.Input.Pointer, card = false) {
    const c = this.crane;
    if (c.phase !== 'aim') return;
    const start = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const oldX = c.x, oldY = c.y;
    const aim = (p: Phaser.Math.Vector2) => {
      if (!card) c.aim(p.x, p.y);
    };
    const restore = () => c.aim(oldX, oldY);
    const release = (p: Phaser.Math.Vector2) => {
      const dx = p.x - start.x, dy = p.y - start.y;
      // Slow drags on the glass still steer the crane. The card always pages.
      const direction = shelfSwipe(dx, dy);
      if (direction && (card || pointer.getDuration() < 650) && c.adjacentShelf(direction) !== c.category) {
        restore();
        this.turnShelf(direction);
      } else if (card) {
        if (Math.hypot(dx, dy) < 40) {
          this.readTarget();
          this.pulseCard();
        }
      } else {
        aim(p);
        const slot = slots[c.nearest];
        if (slot) c.aim(slot.x, slot.y);
      }
    };
    if (this.gesture.begin(pointer, { move: aim, release, cancel: restore })) aim(start);
  }

  private moveLever(pointer: Phaser.Input.Pointer) {
    if (this.crane.phase !== 'aim') return;
    const stop = () => { this.tilt.set(0); };
    const deadZone = (d: number) => Math.sign(d) * Math.max(0, Math.abs(d) - 14);
    const move = (p: Phaser.Math.Vector2) => {
      this.tilt.set(deadZone(p.x - lever.x) / 52, deadZone(p.y - 591) / 38).limit(1);
    };
    if (this.gesture.begin(pointer, { move, release: stop, cancel: stop }))
      move(this.cameras.main.getWorldPoint(pointer.x, pointer.y));
  }

  update(_time: number, delta: number) {
    const c = this.crane, dt = Math.min(delta, 80) / 1000;
    this.elapsed += dt;
    if (this.gesture.active) {
      this.idle = 0;
      c.aim(c.x + this.tilt.x * 393 * dt, c.y + this.tilt.y * 165 * dt);
    }
    const phase = c.phase;
    c.step(dt);
    if (phase !== c.phase) this.transition();
    this.drawRig();
    if (c.phase === 'aim') this.showAim(dt);
    else this.hand.setVisible(false);
  }

  private transition() {
    const c = this.crane;
    switch (c.phase) {
      case 'grip':
        AudioManager.sfx('snap');
        if (c.prize) {
          this.misses = 0;
          this.readTarget();
          this.pulseCard();
        } else {
          this.misses++;
          const missed = this.prizes[c.chosen];
          if (missed) this.tweens.add({
            targets: missed, angle: 6, duration: 90, yoyo: true, repeat: 1,
          });
          this.hint.setText('그림을 다시 볼까?');
          this.pulseCard();
          Voice.speakId('claw-machine-retry');
          this.readTarget(true);
        }
        break;
      case 'carry':
        AudioManager.sfx('servo');
        this.hint.setText('인형을 옮겨요!');
        break;
      case 'release':
        if (!c.prize) AudioManager.sfx('neutral');
        else AudioManager.sfx('plop');
        break;
      case 'reset':
        if (c.prize) {
          this.count.setText(c.won.size + ' / ' + this.goal);
          this.hint.setText('뽑기 성공!');
          AudioManager.sfx('happy');
          for (let j = 0; j < 7; j++) {
            const angle = (j / 7 - .25) * Math.PI * 2;
            const x = Math.cos(angle), y = Math.sin(angle);
            const star = this.add.image(chute.x + 64 * x, chute.y + 64 * y, 'star')
              .setDisplaySize(32, 32).setDepth(10);
            this.tweens.add({ targets: star, x: chute.x + 100 * x,
              y: chute.y - 42 + 92 * y, angle: 90, alpha: 0,
              duration: 650, ease: 'Quad.easeOut', onComplete: () => star.destroy() });
          }
          if (c.won.size === this.goal) stageGameReward('claw-machine');
        }
        break;
      case 'aim': {
        if (c.won.size === this.goal) {
          Voice.keepForSceneChange();
          this.scene.start(SCENE_KEYS.RESULT, {
            gameId: 'claw-machine', title: '인형뽑기', emoji: '🧸', accent: 0xf59e0b,
            message: this.goal < total ? '인형을 뽑았어요!' : '인형을 모두 뽑았어요!',
          });
          return;
        }
        this.showShelf(c.target ? c.category : c.adjacentShelf(1));
        if (!this.misses) this.readTarget();
        break;
      }
    }
  }

  private showAim(dt: number) {
    const c = this.crane, i = c.nearest;
    const slot = slots[i];
    const answer = c.target ? c.items.indexOf(c.target) : -1;
    const match = !!slot && i === answer;
    this.idle += dt;
    if (i !== this.focus) {
      this.focus = i;
      this.hint.setText(match
        ? '빨간 버튼을 눌러 봐!' : '이 인형을 찾아 봐!');
    }
    const g = this.guide, x = slot?.x ?? c.x, y = slot?.y ?? c.y;
    const outline = match ? 0x00a97d : 0x4489b1;
    g.lineStyle(7, 0xffffff, .92).strokeEllipse(x, y + 43, 144, 37);
    g.lineStyle(5, outline).strokeEllipse(x, y + 43, 144, 37);
    if (match) {
      g.fillStyle(0x68ffb9, .4).fillRoundedRect(x - 68, y - 62, 136, 115, 40);
      g.lineStyle(6, outline).strokeRoundedRect(x - 68, y - 62, 136, 115, 40);
    }
    for (let j = c.headY + 26; j < y - 38; j += 15)
      g.fillStyle(0x137897, .74).fillCircle(c.x, j, 3);
    const target = match ? red : slots[answer];
    const delay = match ? .65 : this.misses >= 2 ? 1.3 : 5;
    this.hand.setVisible(!!target && this.idle > delay);
    if (target) {
      const bob = 6 * Math.sin(this.elapsed * 5);
      this.hand.setAngle(match ? -14 : -42)
        .setPosition(target.x + (match ? 0 : 30), target.y + (match ? -8 : -4) + bob);
    }
  }

  private drawRig() {
    const c = this.crane, p = c.progress;
    const g = this.arm.clear();
    this.guide.clear();
    this.button.setY(red.y + (c.phase === 'align' ? 9 : 0));
    this.stick.setPosition(lever.x + this.tilt.x * 53, 579 + this.tilt.y * 34);
    const x = c.headX, y = c.headY;
    g.lineStyle(23, 0x284d69).lineBetween(lever.x, 622, this.stick.x, this.stick.y);
    g.lineStyle(12, 0xc4e4f5).lineBetween(lever.x, 620, this.stick.x, this.stick.y);
    g.fillStyle(0x25486b).fillRoundedRect(x - 34, 128, 68, 24, 9);
    for (const side of [-1, 1]) {
      g.fillStyle(0x90bad4).fillCircle(x + side * 22, 140, 8);
      g.lineStyle(5, 0x395270).lineBetween(x + side * 6, 144, x + side * 6, y);
      const elbow = x + side * (69 - 17 * c.grip);
      const tip = x + side * (62 - 42 * c.grip);
      for (const [width, color] of [[16, 0x315070], [10, 0x98bdd3], [4, 0xe8ffff]]) {
        g.lineStyle(width, color).beginPath().moveTo(x + side * 19, y + 8)
          .lineTo(elbow, y + 46).lineTo(elbow, y + 74)
          .lineTo(tip, y + 90 + 15 * c.grip).strokePath();
      }
      g.fillStyle(0xffb52f).fillCircle(elbow, y + 46, 8);
      g.fillStyle(0x234b67).fillCircle(tip, y + 90 + 15 * c.grip, 7);
    }
    this.head.setPosition(x, y);
    if (!c.prize) return;
    const image = this.prizes[c.chosen];
    if (c.phase === 'grip') image.setDisplaySize(123 - 14 * p, 123 - 14 * p);
    if (c.phase === 'lift' || c.phase === 'carry' || c.phase === 'release') {
      const swing = c.phase === 'carry' ? Math.sin(p * Math.PI * 2) : 0;
      image.setPosition(x + 8 * swing, y + 65).setDepth(6).setAngle(-10 * swing);
    }
    if (c.phase === 'drop') image.setPosition(chute.x, 245 + (chute.y - 245) * p * p);
    if (c.phase === 'reset') image.setY(chute.y - Math.abs(Math.sin(p * Math.PI * 2)) * (1 - p) * 34);
  }
}
