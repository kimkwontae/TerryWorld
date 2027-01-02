import Phaser from 'phaser';
import { Voice } from '../../systems/Voice';
import { gameText } from '../../ui/gameText';
import { UI, INK } from '../../ui/theme';
import { BaseGameScene } from '../BaseGameScene';
import { applyViewportCamera } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { AudioManager } from '../../systems/AudioManager';
import { completeGame } from '../../systems/RewardManager';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { showStickerCelebrationOverlay } from '../../ui/StickerCelebration';
import { ANIMALS, FOODS, getReaction, nearestAnimal,
  type AnimalDefinition, type AnimalReaction, type FoodDefinition } from './data/animals';
import { happyPose, row } from './reactions';

type AnimalView = {
  definition: AnimalDefinition;
  x: number; y: number;
  targetX: number; targetY: number; rest: number;
  group: Phaser.GameObjects.Container;
  body: Phaser.GameObjects.Image;
  wish: Phaser.GameObjects.Container;
  badge: Phaser.GameObjects.Image;
  speech: Phaser.GameObjects.Text;
  reaction?: AnimalReaction | 'hello';
  age: number;
  visits: number;
};

const sheet = 'scene-farm-poses';
const trayY = 628;
const foodX = (index: number) => 150 + index * 140;

export class AnimalFarmScene extends BaseGameScene {
  protected readonly toySet = 'scene-farm';
  private animalViews: AnimalView[] = [];
  private fedAnimals = new Set<string>();
  private selected?: FoodDefinition;
  private gesture!: ScenePointerGesture;
  private focus!: Phaser.GameObjects.Graphics;
  private count!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private mill!: Phaser.GameObjects.Image;
  private elapsed = 0;
  private completed = false;

  constructor() { super('AnimalFarmScene'); }

  preload() {
    super.preload();
    if (!this.textures.exists(sheet)) this.load.spritesheet(sheet, 'assets/toy/' + sheet + '.webp',
      { frameWidth: 160, frameHeight: 160 });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.textures.remove(sheet));
  }

  create() {
    AudioManager.playMusic('farm');
    AudioManager.layer('parkday', .16);
    applyViewportCamera(this);
    setBackdrop(this, 0xa7f3d0, 0xfef9c3);
    this.selected = undefined;
    this.elapsed = 0;
    this.fedAnimals.clear();
    this.completed = false;
    this.setupCommonUi('동물농장');
    this.gesture = new ScenePointerGesture(this);
    this.mill = this.add.image(993, 132, 'farm-sails').setDisplaySize(155, 155);
    this.hint = gameText(this, 640, 130, '먹이를 동물에게 끌어다 주세요', {
      fontSize: UI.body, color: '#345626', stroke: '#fffcee', strokeThickness: 8,
    }).setOrigin(.5).fitTo(482);
    this.add.graphics().fillStyle(0xfffef2, .94).fillRoundedRect(800, 24, 165, 60, 30);
    this.add.image(840, 55, 'heart').setDisplaySize(46, 41);
    this.count = gameText(this, 912, 55, '0 / ' + ANIMALS.length, { fontSize: UI.body, color: INK,
      stroke: '#fffcee', strokeThickness: 7 }).setOrigin(.5);
    this.animalViews = ANIMALS.map((a, i) => this.makeAnimal(a, i));
    this.focus = this.add.graphics().setDepth(600);
    FOODS.forEach((food, i) => this.makePlate(food, i));
    this.add.zone(640, 355, 1240, 390).setInteractive().on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.completed || this.gesture.active) return;
      const point = this.cameras.main.getWorldPoint(p.x, p.y);
      const view = nearestAnimal(this.animalViews, point.x, point.y);
      if (!view) return;
      if (this.selected) this.feed(view, this.selected);
      else if (!view.reaction) {
        this.react(view, 'hello');
      }
    });
    Voice.speakId('start-animal-farm');
  }

  private makeAnimal(a: AnimalDefinition, i: number): AnimalView {
    const group = this.add.container(a.x, a.y).setDepth(a.y);
    const shadow = this.add.ellipse(0, 47, 111, 23, 0x345721, .2);
    const body = this.add.image(0, -9, sheet, 8 * row[a.reaction]).setDisplaySize(147, 147);
    const label = gameText(this, 0, 66, a.name, {
      fontSize: UI.tool, color: '#365314', stroke: '#fffdf2', strokeThickness: 6,
    }).setOrigin(.5).fitTo(140);
    const wish = this.add.container(87, -45);
    const bubble = this.add.graphics().fillStyle(0x61874f, .33).fillCircle(0, 4, 32)
      .fillStyle(0xfffef2).fillCircle(0, 0, 32).fillTriangle(0, 23, -31, 34, -22, 5);
    const favorite = FOODS.find(food => food.id === a.liked[0])!;
    const badge = this.add.image(0, 0, favorite.texture).setDisplaySize(49, 49);
    wish.add([bubble, badge]);
    const speech = gameText(this, 0, -88, '', { fontSize: UI.tool, color: '#7d3822',
      stroke: '#fffdfa', strokeThickness: 7 }).setOrigin(.5).fitTo(118).setVisible(false);
    group.add([shadow, body, label, wish, speech]);
    return { definition: a, group, body, wish, badge, speech, x: a.x, y: a.y,
      targetX: a.x, targetY: a.y, rest: .32 * i, age: 0, visits: 0 };
  }

  private makePlate(food: FoodDefinition, index: number) {
    const x = foodX(index);
    const plate = this.add.container(x, trayY).setDepth(570);
    const rim = this.add.graphics().fillStyle(0x8e4f32, .36).fillCircle(0, 5, 59)
      .fillStyle(food.color).fillCircle(0, 0, 59).fillStyle(0xfffef6).fillCircle(0, 0, 54);
    const label = gameText(this, 0, 32, food.label, { fontSize: UI.note, color: INK })
      .setOrigin(.5).fitTo(87);
    const icon = this.add.image(0, -13, food.texture).setDisplaySize(68, 68);
    plate.add([rim, icon, label]);
    this.add.zone(x, trayY, 134, 136).setInteractive().setDepth(610).on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.completed || this.gesture.active) return;
      const prev = this.selected;
      this.choose(food);
      AudioManager.sfx('pop');
      const carried = this.add.image(x, trayY - 13, food.texture).setDepth(700).setDisplaySize(85, 85);
      const move = (point: Phaser.Math.Vector2) => carried.setPosition(point.x, point.y - 19);
      this.gesture.begin(p, {
        move,
        release: point => {
          carried.destroy();
          const view = nearestAnimal(this.animalViews, point.x, point.y);
          if (point.y < 557 && view) this.feed(view, food);
          else if (point.y < 557 || prev === food) this.choose();
        },
        cancel: () => { carried.destroy(); this.choose(); },
      });
    });
  }

  private choose(food?: FoodDefinition) {
    this.selected = food;
    this.focus.clear();
    if (food) this.focus.lineStyle(7, 0xfffc80).strokeCircle(foodX(FOODS.indexOf(food)), trayY, 63);
    this.hint.setText(food ? '누구에게 줄까?' : '먹이를 동물에게 끌어다 주세요');
  }

  update(_time: number, delta: number) {
    const dt = Math.min(delta, 80) / 1000;
    this.elapsed += dt;
    this.mill.angle += 23 * dt;
    this.animalViews.forEach((view, index) => this.animateAnimal(view, index, dt));
  }

  private animateAnimal(v: AnimalView, index: number, dt: number) {
    const a = v.definition, t = this.elapsed + index;
    let frame = 0, dx = 0, dy = 2 * Math.sin(3 * t), angle = 0;
    v.age += dt;
    if (v.reaction) {
      const like = v.reaction === 'like', hello = v.reaction === 'hello';
      const duration = like ? 1.85 : 1.15;
      if (v.age >= duration) {
        v.reaction = undefined;
        v.speech.setVisible(false);
        v.rest = .8;
      } else if (like && v.age < .4) {
        frame = Math.floor(v.age * 10) % 2 ? 3 : 0;
        dy = frame ? 6 : 0;
      } else if (like || hello) {
        const progress = hello ? v.age / duration : (v.age - .4) / (duration - .4);
        const pose = happyPose(a.reaction, progress, v.visits % 2 === 1);
        frame = pose.frame;
        dx = pose.x; dy = pose.y; angle = pose.angle;
        if (hello && progress < .25) frame = 7;
        if (like && v.age - dt < .4) this.rewardEffect(v);
      } else {
        const no = v.reaction === 'dislike';
        frame = no && Math.sin(v.age * 19) < 0 ? 6 : 5;
        dx = no ? 10 * Math.sin(v.age * 19) : 0;
      }
    } else if (!this.selected && !this.completed) {
      v.rest -= dt;
      if (v.rest <= 0) {
        const dist = Math.hypot(v.targetX - v.x, v.targetY - v.y);
        if (dist < 1) {
          v.targetX = a.x + Phaser.Math.Between(-a.roamX, a.roamX);
          v.targetY = a.y + Phaser.Math.Between(-a.roamY, a.roamY);
          v.rest = Phaser.Math.FloatBetween(.55, 2.3);
        } else {
          const step = Math.min(1, 37 * dt / dist);
          v.body.setFlipX(v.targetX > v.x);
          v.x += (v.targetX - v.x) * step;
          v.y += (v.targetY - v.y) * step;
          frame = [0, 1, 0, 2][Math.floor(t * 8) % 4];
          dy = -Math.abs(Math.sin(12 * t)) * (a.reaction === 'hop' ? 13 : 4);
        }
      } else if (v.rest < .22) frame = 3;
    }
    v.group.setPosition(v.x, v.y).setDepth(v.y);
    v.body.setPosition(dx, dy - 9).setAngle(angle).setFrame(8 * row[a.reaction] + frame);
    const matches = this.selected && a.liked.includes(this.selected.id);
    v.wish.setScale(matches ? 1.09 + .1 * Math.sin(t * 8) : 1);
    v.wish.setY(-44 + Math.sin(t * 3) * 4);
    v.speech.setPosition(87, -58);
    v.wish.setVisible(!v.reaction || v.reaction === 'neutral' || v.reaction === 'dislike');
    if (v.wish.visible) v.speech.setPosition(0, -89);
  }

  private feed(v: AnimalView, food: FoodDefinition) {
    this.choose();
    if (this.completed || v.reaction === 'like') return;
    const reaction = getReaction(v.definition, food.id);
    this.react(v, reaction);
    if (reaction !== 'like') {
      Voice.speak('어라? 다른 먹이를 줘 보자.');
      return;
    }
    const bite = this.add.image(v.x, v.y + 32, food.texture).setDisplaySize(75, 75).setDepth(660);
    this.tweens.add({ targets: bite, y: v.y, scale: .02, duration: 380,
      ease: 'Sine.easeIn', onComplete: () => bite.destroy() });
    this.fedAnimals.add(v.definition.id);
    this.time.delayedCall(240, () => AudioManager.sfx('crunch'));
    this.count.setText(this.fedAnimals.size + ' / ' + ANIMALS.length);
    v.badge.setTexture('heart').setDisplaySize(44, 39);
    if (this.fedAnimals.size === ANIMALS.length) this.finish();
  }

  private react(v: AnimalView, kind: AnimalReaction | 'hello') {
    v.visits++;
    v.reaction = kind;
    v.age = 0;
    const liked = kind === 'like' || kind === 'hello';
    v.speech.setVisible(true).setText(liked ? v.definition.voice : '어라?');
    if (!liked) {
      AudioManager.sfx(kind === 'neutral' ? 'neutral' : 'reject');
      return;
    }
    const sound = v.definition.reaction;
    if (sound === 'neigh') AudioManager.sfx('hoof');
    else if (sound === 'hop') {
      const taps = [0, 310, 620];
      for (const delay of taps) this.time.delayedCall(delay, () => AudioManager.sfx('pop'));
    } else AudioManager.sfx(sound);
  }

  private rewardEffect(v: AnimalView) {
    const { x, y } = v;
    const kind = v.definition.reaction;
    if (kind === 'quack') AudioManager.sfx('splash');
    if (kind === 'quack' || kind === 'oink') {
      const water = kind === 'quack';
      for (let i = 0; i < 2; i++) {
        const ring = this.add.ellipse(x, y + 33, 64, 22)
          .setStrokeStyle(4, water ? 0xbfffff : 0x925236).setDepth(110);
        this.tweens.add({ targets: ring, scale: 3.5, alpha: 0, delay: i * 245,
          duration: 700, onComplete: () => ring.destroy() });
      }
      for (let i = -3; i <= 3; i++) {
        const dot = this.add.ellipse(x, y + 37, 13, 17, water ? 0x64eaff : 0x975739).setDepth(520);
        this.tweens.add({ targets: dot, x: x + i * 34, y: y - 52 + Math.abs(i) * 9, alpha: 0,
          duration: 640, ease: 'Quad.easeOut', onComplete: () => dot.destroy() });
      }
    }
    const gifts = { moo: 'mart-milk', cluck: 'mart-egg', wool: 'smoke', hop: 'food-carrot',
      oink: 'heart', bleat: 'music-bells', quack: 'animal-duck', neigh: 'star' };
    const count = kind === 'wool' ? 9 : kind === 'neigh' ? 5 : kind === 'quack' ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? -1 : 1;
      const size = count > 2 ? 33 : 58;
      const gift = this.add.image(x, y + 22, gifts[kind]).setDisplaySize(size, size).setDepth(521);
      this.tweens.add({ targets: gift, x: x + side * (80 + i * 4), y: y + (kind === 'quack' ? 26 : 4 + Math.sin(i * 1.4) * 30),
        angle: side * 12, duration: 410, delay: i * 51, ease: 'Back.easeOut' });
      this.tweens.add({ targets: gift, alpha: 0, delay: 890 + i * 51, duration: 290,
        onComplete: () => gift.destroy() });
    }
  }

  private finish() {
    this.completed = true;
    const { sticker, isNew } = completeGame('animal-farm');
    this.hint.setText('잘 먹었어요!');
    this.time.delayedCall(1900, () => {
      AudioManager.sfx('success');
      if (sticker) showStickerCelebrationOverlay(this, {
        sticker, isNew, title: '모든 동물을 만났어요!',
        message: isNew ? '동물 친구들과 즐거운 하루를 보냈어요!' : '동물 친구들을 또 만났어요!',
        continueLabel: '다시 놀기', onContinue: () => this.scene.restart(),
        onHome: () => this.goHome(), depth: 2500,
      });
    });
  }
}
