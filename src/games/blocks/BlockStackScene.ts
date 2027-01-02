import Phaser from 'phaser';
import { BaseGameScene } from '../BaseGameScene';
import { SCENE_KEYS } from '../../game/events';
import { applyViewportCamera } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { firstStickerCount } from '../../game/firstSticker';
import { AudioManager } from '../../systems/AudioManager';
import { stageGameReward } from '../../systems/RewardManager';
import { SaveManager } from '../../systems/SaveManager';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { withinTouchSlop } from '../../systems/touch';
import { Voice } from '../../systems/Voice';
import { WebAudioBus } from '../../systems/WebAudioBus';
import { createStickerBadge } from '../../ui/StickerCelebration';
import { Button } from '../../ui/Button';
import { gameText } from '../../ui/gameText';
import { UI, INK } from '../../ui/theme';
import { drawToyPanel } from '../../ui/toyPanel';
import { blocks, builds, floor, matchSlot, nextBuild, shapes, texture, trayX, type Shape } from './builds';
import { FreeTower } from './FreeTower';
import { miniature, ToyStage } from './ToyStage';

const trayY = 641;
const guideX = 1071;

export class BlockStackScene extends BaseGameScene {
  protected readonly toySet = 'scene-blocks';
  private gesture!: ScenePointerGesture;
  private tower!: FreeTower;
  private toy?: ToyStage;
  private progress: Set<number>[] = [];
  private stage = 0;
  private free = false;
  private stars = 0;
  private rewarded = false;
  private goalCount = 1;
  private movingOn = false;
  private choices: Phaser.GameObjects.Graphics[] = [];
  private medals: Phaser.GameObjects.Image[] = [];
  private tray: Phaser.GameObjects.Graphics[] = [];
  private shadow!: Phaser.GameObjects.Ellipse;
  private finishTower!: Button;
  private friend!: Phaser.GameObjects.Image;
  private bubble!: Phaser.GameObjects.Container;
  private request!: Phaser.GameObjects.Image;
  private requestName!: Phaser.GameObjects.Text;
  private prompt!: Phaser.GameObjects.Text;
  private mode!: Button;
  private action!: Button;
  private ballButton!: Button;
  private hand!: Phaser.GameObjects.Image;
  private idle = 0;

  constructor() {
    super({ key: 'BlockStackScene', physics: {
      matter: { gravity: { x: 0, y: 1 }, debug: false, enableSleeping: true },
    } });
  }

  create() {
    AudioManager.playMusic('park');
    applyViewportCamera(this);
    setBackdrop(this, 0xcbe9ff, 0xfff2e6);
    this.setupCommonUi('블록 쌓기');
    this.gesture = new ScenePointerGesture(this);
    this.progress = builds.map(() => new Set<number>());
    this.choices = [];
    this.medals = [];
    this.tray = [];
    this.toy = undefined;
    this.stars = 0;
    this.movingOn = this.rewarded = false;
    this.goalCount = firstStickerCount('blocks', builds.length, SaveManager.hasSticker('sticker-blocks'));
    this.tower = new FreeTower(this, (x, y) => {
      this.stars++;
      this.success(x, y);
      this.refresh();
    });
    this.prompt = gameText(this, 640, 119, '', {
      fontSize: 28, color: '#14507a', stroke: '#ffffff', strokeThickness: 7,
    }).setOrigin(.5).fitTo(605, 44).setDepth(50);
    this.createChoices();
    this.createGuide();
    this.createTray();
    this.select(0);
    Voice.speakId('start-blocks');
  }

  private createChoices() {
    const g = this.add.graphics().setDepth(41);
    drawToyPanel(g, 58, 141, 265, 416, 29, 0xfff7e3);
    builds.forEach((build, i) => {
      const y = 189 + i * 80;
      const bg = this.add.graphics().setDepth(42);
      this.choices.push(bg);
      miniature(this, build, 108, y).setDepth(43);
      gameText(this, 209, y, build.title, { fontSize: 22, color: INK })
        .setOrigin(.5).fitTo(126, 44).setDepth(43);
      const medal = this.add.image(288, y, 'star').setDisplaySize(34, 34).setDepth(43);
      this.medals.push(medal);
      this.add.zone(190, y, 252, 79).setDepth(44).setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
          if (this.movingOn) return;
          AudioManager.sfx('click');
          this.select(i);
          if (this.toy?.suggestion === -1) this.toy.animate();
        });
    });
  }

  private createGuide() {
    const button = (y: number, label: string, action: () => void, fill: number, art: { image?: string; icon?: 'play' } = {}) =>
      new Button(this, guideX, y, 239, UI.toolHeight, label, action, {
        ...art, fill, textColor: INK, strokeColor: 0xfff9ed, strokeWidth: 3,
      }).setDepth(55);
    this.mode = button(161, '자유 쌓기', () => {
      if (this.movingOn) return;
      this.select(this.stage, !this.free);
      AudioManager.sfx('click');
    }, 0x9cf1dd, { image: 'icon-blocks' });
    this.ballButton = button(513, '공 굴리기', () => this.rollBall(), 0xffd66e, { image: 'mart-ball' });
    this.action = button(513, '', () => {
      if (this.movingOn) return;
      this.gesture.cancel();
      const next = nextBuild(this.progress, this.stage);
      if (next < 0) this.finish();
      else this.select(next);
    }, 0xffd66e, { icon: 'play' });
    this.shadow = this.add.ellipse(guideX, 513, 167, 30, 0x286090, .16).setDepth(39);
    this.friend = this.add.image(guideX, 424, 'animal-rabbit').setDisplaySize(182, 182).setDepth(41)
      .setInteractive({ useHandCursor: true });
    const say = this.add.graphics();
    say.fillStyle(0xffffff).fillTriangle(-19, 52, 19, 52, 0, 77);
    say.fillRoundedRect(-96, -61, 192, 122, 29);
    this.request = this.add.image(0, -13, texture('wide'));
    this.requestName = gameText(this, 0, 38, '', { fontSize: 23, color: INK }).setOrigin(.5).fitTo(178);
    this.bubble = this.add.container(guideX, 276, [say, this.request, this.requestName]).setDepth(50);
    this.bubble.setSize(192, 122).setInteractive({ useHandCursor: true });
    const help = () => {
      if (this.gesture.active || this.movingOn) return;
      if (this.free) this.rollBall();
      else if (this.toy?.suggestion === -1) this.toy.animate();
      else this.showHint();
    };
    this.friend.on('pointerdown', help);
    this.bubble.on('pointerdown', help);
    this.finishTower = button(266, '다 만들었어요!', () => {
      if (this.free && this.stars === this.tower.total && !this.movingOn) this.finish();
    }, 0x9cf1dd).setVisible(false);
    this.hand = this.add.image(0, 0, 'help-hand').setOrigin(.32, .04)
      .setDisplaySize(73, 86).setAngle(-12).setVisible(false).setDepth(95);
  }

  private rollBall() {
    if (this.movingOn || !this.free) return;
    this.gesture.cancel();
    this.tower.roll();
    this.refresh();
    this.bounce();
  }

  private createTray() {
    drawToyPanel(this.add.graphics().setDepth(52), 66, 581, 961, 119, 30, 0xfff7df);
    shapes.forEach((shape, i) => {
      const x = trayX(i);
      const { width, height, label } = blocks[shape];
      const bg = this.add.graphics().setDepth(53);
      this.tray.push(bg);
      const scale = Math.min(117 / width, 59 / height);
      this.add.image(x, trayY - 15, texture(shape)).setDisplaySize(width * scale, height * scale).setDepth(54);
      gameText(this, x, trayY + 31, label, { fontSize: 23, color: INK })
        .setOrigin(.5).fitTo(133, 29).setDepth(54);
      this.add.zone(x, trayY, 155, 118).setDepth(60).setInteractive({ useHandCursor: true })
        .on('pointerdown', (p: Phaser.Input.Pointer) => this.pick(p, shape));
    });
    new Button(this, 1134, trayY, 163, UI.toolHeight, '다시', () => {
      if (this.movingOn) return;
      AudioManager.sfx('click');
      this.gesture.cancel();
      if (this.free) {
        this.tower.reset();
        this.stars = 0;
        this.refresh();
      } else {
        this.progress[this.stage].clear();
        this.select(this.stage);
      }
    }, { icon: 'replay', fill: 0xffffff, strokeWidth: 3, strokeColor: 0xbfe3f7 }).setDepth(61);
  }

  private select(index: number, free = false) {
    this.gesture.cancel();
    this.toy?.destroy();
    this.free = free;
    this.stage = index;
    this.tower.show(free);
    this.toy = free ? undefined : new ToyStage(this, builds[index], this.progress[index]);
    this.mode.setLabel(free ? '따라 만들기' : '자유 쌓기');
    this.friend.setTexture(builds[index].friend).setDisplaySize(182, 182);
    this.refresh();
  }

  private refresh() {
    this.hideHint();
    const build = builds[this.stage];
    const done = this.toy?.suggestion === -1;
    const next = this.toy && !done ? build.pieces[this.toy.suggestion].shape : undefined;
    const allDone = nextBuild(this.progress, this.stage) < 0;
    this.choices.forEach((g, i) => {
      const selected = !this.free && i === this.stage;
      const y = 153 + 80 * i;
      g.clear().fillStyle(selected ? 0xb9f7e1 : 0xffffff).fillRoundedRect(69, y, 243, 72, 18);
      if (selected) g.lineStyle(4, 0x1bb89d).strokeRoundedRect(69, y, 243, 72, 18);
      const earned = this.progress[i].size === builds[i].pieces.length;
      this.medals[i].setAlpha(earned ? 1 : .23);
    });
    this.tray.forEach((g, i) => {
      const x = trayX(i), active = shapes[i] === next;
      g.clear().fillStyle(active ? 0xffef98 : 0xffffff).fillRoundedRect(x - 72, trayY - 50, 144, 100, 20);
      if (active) g.lineStyle(5, 0xf8ad25).strokeRoundedRect(x - 72, trayY - 50, 144, 100, 20);
    });
    this.action.setVisible(done);
    this.ballButton.setVisible(this.free);
    const towerDone = this.free && this.stars === this.tower.total;
    this.finishTower.setVisible(towerDone);
    this.bubble.setVisible(!done && !towerDone).setScale(this.free ? .83 : 1).setY(this.free ? 262 : 276);
    this.tweens.killTweensOf(this.friend);
    const size = this.free ? 144 : 182;
    this.friend.setDisplaySize(size, size).setAngle(0).setY(done ? 356 : this.free ? 396 : 430);
    this.shadow.setY(this.friend.y + size * .45);
    if (next) {
      const { width, height, label } = blocks[next];
      const scale = Math.min(101 / width, 66 / height);
      this.request.setTexture(texture(next)).setDisplaySize(width * scale, height * scale);
      this.requestName.setText(label);
      this.prompt.setText('같은 모양을 찾아 쌓아 봐!');
    } else if (this.free) {
      this.request.setTexture('star').setDisplaySize(61, 61);
      this.requestName.setText(this.stars + ' / ' + this.tower.total);
      this.prompt.setText(this.stars === this.tower.total ? '별을 모두 모았어요!' : '아래 블록을 끌어 별까지 쌓아요!');
    } else {
      this.prompt.setText('완성! 장난감을 눌러 봐!');
      this.action.setLabel(allDone ? '다 만들었어요!' : '다음 장난감');
    }
  }

  private showHint() {
    const toy = this.toy;
    if (!toy || toy.suggestion < 0) return;
    this.hideHint();
    const piece = builds[this.stage].pieces[toy.suggestion];
    const x = trayX(shapes.indexOf(piece.shape));
    this.hand.setVisible(true).setPosition(x, 611);
    this.tweens.add({ targets: this.hand, x: 640 + piece.x, y: floor + piece.y,
      duration: 930, ease: 'Sine.inOut', delay: 270, hold: 480,
      onComplete: () => this.hand.setVisible(false) });
  }

  private hideHint() {
    this.idle = 0;
    this.tweens.killTweensOf(this.hand);
    this.hand.setVisible(false);
  }

  private pick(pointer: Phaser.Input.Pointer, shape: Shape) {
    if (this.gesture.active || this.movingOn) return;
    if (this.toy?.suggestion === -1) { this.toy.animate(); return; }
    this.hideHint();
    const start = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const preview = this.add.image(start.x, start.y - 42, texture(shape)).setAlpha(.92).setDepth(90);
    const tap = (x: number, y: number) => withinTouchSlop(start.x, start.y, x, y);
    this.gesture.begin(pointer, {
      move: ({ x, y }) => {
        preview.setPosition(x, y - 41);
        if (y >= 578) return;
        if (this.free) {
          const point = this.tower.position(shape, { x, y });
          preview.setPosition(point.x, Math.max(135, point.y));
        } else {
          const index = this.match(shape, x, y);
          if (index >= 0) {
            const p = builds[this.stage].pieces[index];
            preview.setPosition(640 + p.x, floor + p.y).setDisplaySize(p.w, p.h);
          } else preview.setScale(1);
        }
      },
      release: ({ x, y }) => {
        preview.destroy();
        const quick = tap(x, y);
        if (!quick && (y > 578 || y < 96 || x < 315 || x > 956)) return;
        if (this.free) {
          if (!this.tower.drop(shape, quick ? undefined : { x, y })) this.prompt.setText('공으로 와르르 무너뜨려 봐!');
          return;
        }
        const index = this.match(shape, quick ? undefined : x, y);
        if (index < 0) {
          this.showHint();
          return;
        }
        this.place(index);
      },
      cancel: () => preview.destroy(),
    });
  }

  private match(shape: Shape, x: number | undefined, y: number) {
    return matchSlot(builds[this.stage].pieces, this.progress[this.stage], shape,
      x === undefined ? undefined : { x: x - 640, y: y - floor });
  }

  private place(index: number) {
    const toy = this.toy!;
    const filled = this.progress[this.stage];
    filled.add(index);
    toy.refresh();
    this.refresh();
    this.bounce();
    const p = builds[this.stage].pieces[index];
    const piece = toy.images[index];
    this.tweens.add({ targets: piece, scaleX: piece.scaleX * 1.09, scaleY: piece.scaleY * 1.09,
      duration: 120, yoyo: true, ease: 'Quad.easeOut' });
    AudioManager.sfx('wood');
    WebAudioBus.note(filled.size - 1, .84);
    this.spawnConfetti(640 + p.x, floor + p.y, 4);
    if (toy.suggestion === -1) {
      this.success(toy.star.x, toy.star.y);
      toy.animate();
    }
  }

  private bounce() {
    this.tweens.killTweensOf(this.friend);
    const y = this.shadow.y - this.friend.displayHeight * .45;
    this.friend.setY(y).setAngle(0);
    this.tweens.add({ targets: this.friend, y: y - 19, angle: -8, duration: 162, yoyo: true });
  }

  private success(x: number, y: number) {
    const score = this.free ? this.stars :
      builds.filter((build, i) => this.progress[i].size === build.pieces.length).length;
    if (!this.rewarded && score >= this.goalCount) {
      this.rewarded = true;
      const reward = stageGameReward('blocks');
      if (reward.isNew && reward.sticker) {
        const badge = createStickerBadge(this, reward.sticker, 409, 195, 104).setDepth(78);
        this.tweens.add({ targets: badge, y: 135, alpha: 0, delay: 1200, duration: 530,
          onComplete: () => badge.destroy() });
      }
    }
    this.spawnConfetti(x, y + 85, 14);
    WebAudioBus.sparkle(.7);
    if (!this.free || this.stars === 1 || this.stars === this.tower.total) Voice.speakId('success-blocks');
  }

  private finish() {
    this.gesture.cancel();
    this.movingOn = true;
    Voice.keepForSceneChange();
    this.scene.start(SCENE_KEYS.RESULT, {
      gameId: 'blocks', title: '블록 쌓기',
      message: this.free ? '별을 모두 모았어요!' : '장난감 다섯 개를 만들었어요!',
      emoji: '🧱', accent: 0x8b5cf6,
    });
  }

  update(time: number, delta: number) {
    if (this.free) this.tower.update(time, delta, this.gesture.active);
    else if (this.toy) {
      this.toy.update(time, delta);
      if (!this.gesture.active && this.toy.suggestion >= 0) {
        this.idle += delta;
        if (this.idle > 4600) this.showHint();
      }
    }
  }

  private spawnConfetti(x: number, y: number, count: number): void {
    const colors = [0xf87171, 0xfbbf24, 0x34d399, 0x60a5fa, 0xa78bfa];
    for (let index = 0; index < count; index += 1) {
      const size = Phaser.Math.Between(18, 36);
      const star = this.add
        .image(x, y, 'star')
        .setTint(colors[index % colors.length])
        .setDepth(45)
        .setDisplaySize(size, size);
      this.tweens.add({
        targets: star,
        x: x + Phaser.Math.Between(-165, 165),
        y: y + Phaser.Math.Between(-130, 150),
        angle: Phaser.Math.Between(-180, 180),
        alpha: 0,
        duration: Phaser.Math.Between(500, 900),
        onComplete: () => star.destroy(),
      });
    }
  }
}
