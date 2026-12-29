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
import { Crane, slots, chute } from './crane';

const total = CATEGORIES.reduce((n, category) => n + category.items.length, 0);
const lever = { x: 216, y: 613 };
const red = { x: 1064, y: 597 };

export class ClawMachineScene extends BaseGameScene {
  protected readonly toySet = 'scene-claw';
  private crane!: Crane;
  private prizes: Phaser.GameObjects.Image[] = [];
  private tabs: Phaser.GameObjects.Graphics[] = [];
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
    this.hand = this.add.image(0, 0, 'help-hand').setDisplaySize(68, 80).setDepth(15);
    this.createCard();
    this.add.graphics().fillStyle(0xfffef2, .94).fillRoundedRect(855, 26, 152, 58, 29);
    this.count = this.caption(931, 56, '', 130);
    this.hint = this.caption(640, 550, '', 602);
    this.tabs = CATEGORIES.map((category, index) => {
      const x = 418 + 148 * index;
      const tab = this.add.graphics().setPosition(x, 617);
      this.add.image(x - 38, 616, category.items[0].texture).setDisplaySize(55, 55);
      gameText(this, x + 24, 617, category.title, { color: INK, fontSize: UI.tool })
        .setOrigin(.5).fitTo(80);
      this.add.zone(x, 617, 142, 86).setInteractive().on('pointerdown', () => {
        if (this.crane.phase !== 'aim' || this.gesture.active ||
            category.items.every(item => this.crane.won.has(item))) return;
        AudioManager.sfx('click');
        this.showShelf(index);
        this.readTarget();
      });
      return tab;
    });
    this.misses = 0;
    this.showShelf(0);
    this.add.zone(710, 331, 905, 372).setInteractive().on('pointerdown', this.touchGlass, this);
    this.add.zone(lever.x, 603, 210, 168).setInteractive().on('pointerdown', this.moveLever, this);
    this.add.zone(red.x, red.y, 211, 149).setInteractive().on('pointerdown', () => {
      if (this.crane.phase !== 'aim') return;
      this.gesture.cancel();
      this.crane.grab();
      this.idle = 0;
      this.hint.setText('');
      AudioManager.sfx('click');
    });
    Voice.speakId('start-claw-machine');
    this.readTarget(true);
    this.update(0, 0);
  }

  private createCard() {
    const panel = this.add.graphics()
      .fillStyle(0xc7554c).fillRoundedRect(-169, -39, 338, 88, 30)
      .fillStyle(0xffc44e).fillRoundedRect(-169, -44, 338, 88, 30)
      .fillStyle(0xfffef4).fillRoundedRect(-164, -39, 328, 78, 26)
      .fillStyle(0xffebbc).fillCircle(-122, 0, 36);
    this.picture = this.add.image(-122, 0, this.crane.items[0].texture);
    this.word = gameText(this, 35, 0, '', { fontSize: 43, color: INK }).setOrigin(.5).fitTo(222, 58);
    this.card = this.add.container(314, 54, [panel, this.picture, this.word])
      .setSize(338, 88).setDepth(12).setInteractive();
    this.card.on('pointerdown', () => {
      if (this.crane.phase !== 'aim') return;
      this.readTarget();
      this.pulseCard();
    });
  }

  private pulseCard() {
    this.tweens.killTweensOf(this.card);
    this.card.setScale(1);
    this.tweens.add({ targets: this.card, scale: 1.06, yoyo: true, duration: 190, ease: 'Sine.easeOut' });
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
      this.picture.setTexture(c.target.texture).setDisplaySize(78, 78);
      this.pulseCard();
    }
    this.idle = 0;
    this.focus = -2;
    this.tabs.forEach((tab, i) => {
      const done = CATEGORIES[i].items.every(item => c.won.has(item));
      tab.clear().fillStyle(0xd18e53).fillRoundedRect(-69, -32, 138, 72, 23)
        .fillStyle(done ? 0xc7efc8 : i === index ? 0x9df2e7 : 0xfffefa)
        .fillRoundedRect(-69, -36, 138, 70, 23)
        .lineStyle(4, i === index ? 0x109d99 : 0xffd77c).strokeRoundedRect(-69, -36, 138, 70, 23);
    });
    this.prizes.forEach((image, i) => {
      image.setTexture(c.items[i].texture).setDisplaySize(123, 123).setDepth(2)
        .setPosition(slots[i].x, slots[i].y).setAngle(0).setVisible(!c.won.has(c.items[i]));
    });
    this.count.setText(c.won.size + ' / ' + this.goal);
  }

  private touchGlass(pointer: Phaser.Input.Pointer) {
    if (this.crane.phase !== 'aim') return;
    const aim = ({ x, y }: Phaser.Math.Vector2) => {
      this.idle = 0;
      this.crane.aim(x, y);
    };
    const settle = (p: Phaser.Math.Vector2) => {
      aim(p);
      const s = slots[this.crane.nearest];
      if (s) this.crane.aim(s.x, s.y);
    };
    if (this.gesture.begin(pointer, { move: aim, release: settle, cancel: () => {} }))
      aim(this.cameras.main.getWorldPoint(pointer.x, pointer.y));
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
        AudioManager.sfx('clunk');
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
        AudioManager.sfx('whoosh');
        this.hint.setText('인형을 옮겨요!');
        break;
      case 'release':
        if (!c.prize) AudioManager.sfx('neutral');
        break;
      case 'reset':
        if (c.prize) {
          this.count.setText(c.won.size + ' / ' + this.goal);
          this.hint.setText('뽑기 성공!');
          AudioManager.sfx('happy');
          for (let j = 0; j < 7; j++) {
            const star = this.add.image(chute.x, chute.y, 'star').setDepth(10);
            this.tweens.add({ targets: star, x: chute.x + 90 * Math.cos(j * .9),
              y: chute.y - 42 + 86 * Math.sin(j * .9), angle: 90, alpha: 0,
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
        const next = c.items.every(item => c.won.has(item))
          ? CATEGORIES.findIndex(cat => cat.items.some(i => !c.won.has(i))) : c.category;
        this.showShelf(next);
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
        ? '빨간 버튼을 눌러 봐!' : '그림과 같은 인형을 찾아 봐!');
    }
    const g = this.guide, x = slot?.x ?? c.x, y = slot?.y ?? c.y;
    const outline = match ? 0x00a97d : slot ? 0xffad13 : 0x4489b1;
    g.lineStyle(7, 0xffffff, .92).strokeEllipse(x, y + 43, 144, 37);
    g.lineStyle(5, outline).strokeEllipse(x, y + 43, 144, 37);
    if (slot) {
      g.fillStyle(match ? 0x68ffb9 : 0xffda56, .4).fillRoundedRect(x - 68, y - 62, 136, 115, 40);
      g.lineStyle(match ? 6 : 4, outline).strokeRoundedRect(x - 68, y - 62, 136, 115, 40);
    }
    for (let j = c.headY + 26; j < y - 38; j += 15)
      g.fillStyle(0x137897, .74).fillCircle(c.x, j, 3);
    const target = match ? red : slots[answer];
    const delay = match ? .65 : this.misses >= 2 ? 1.3 : 5;
    this.hand.setVisible(!!target && this.idle > delay);
    if (target) this.hand.setPosition(target.x + 28, target.y + 35 + 10 * Math.sin(this.elapsed * 5));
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
