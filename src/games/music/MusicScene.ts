import Phaser from 'phaser';
import { BaseGameScene } from '../BaseGameScene';
import { SCENE_KEYS } from '../../game/events';
import { applyViewportCamera, VIEW } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { AudioManager } from '../../systems/AudioManager';
import { SaveManager } from '../../systems/SaveManager';
import { WebAudioBus } from '../../systems/WebAudioBus';
import { drawSoftShadow } from '../../ui/isometric';
import { Button } from '../../ui/Button';
import { MusicSynth } from './MusicSynth';

interface Bar {
  index: number;
  x: number;
  height: number;
  color: number;
  graphics: Phaser.GameObjects.Graphics;
  glow: Phaser.GameObjects.Graphics;
  hit: Phaser.GameObjects.Rectangle;
}

const BAR_COLORS = [
  0xef4444, 0xfb923c, 0xfacc15, 0x4ade80,
  0x38bdf8, 0x60a5fa, 0xa78bfa, 0xf472b6,
];
const BAR_HEIGHTS = [250, 234, 218, 202, 186, 170, 154, 138];
const NOTE_LABELS = ['도', '레', '미', '파', '솔', '라', '시', '도'];
const ANIMAL_SIZE = 92;
const ANIMAL_DANCE_SCALE = 1.07;

export class MusicScene extends BaseGameScene {
  private readonly synth = new MusicSynth();
  private bars: Bar[] = [];
  private animals: Phaser.GameObjects.Image[] = [];
  private danceTweens = new Map<Phaser.GameObjects.Image, Phaser.Tweens.Tween>();
  private progress: Phaser.GameObjects.Image[] = [];
  private prompt!: Phaser.GameObjects.Text;
  private followButton!: Button;
  private followMode = false;
  private followShowing = false;
  private followIndex = 0;
  private followRound = 0;
  private sequence: number[] = [];
  private completed = false;

  constructor() {
    super('MusicScene');
  }

  create(): void {
    AudioManager.stopMusic();
    applyViewportCamera(this);
    setBackdrop(this, 0xd9fbe7, 0xfff8ee);

    this.bars = [];
    this.animals = [];
    this.danceTweens.clear();
    this.progress = [];
    this.followMode = false;
    this.followShowing = false;
    this.followIndex = 0;
    this.followRound = 0;
    this.sequence = [];
    this.completed = false;

    this.drawStage();
    this.setupCommonUi('음악 놀이');

    this.prompt = this.add
      .text(640, 300, '악기를 눌러 소리를 내요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(1000);

    this.createAnimals();
    this.createBars();
    this.createSideInstruments();
    this.createProgress();
    this.createFollowButton();
    WebAudioBus.resume();
    this.showSoundHintIfMuted();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.synth.close();
    });
  }

  private drawStage(): void {
    const g = this.add.graphics().setDepth(0);
    g.fillGradientStyle(0xd9fbe7, 0xd9fbe7, 0xfff8ee, 0xfff8ee, 1);
    g.fillRect(VIEW.left, 0, VIEW.width, 720);

    // Stage glow.
    g.fillStyle(0xffffff, 0.3);
    g.fillEllipse(640, 470, 1040, 360);

    // Curtains.
    g.fillStyle(0xf9a8c0, 0.9);
    g.fillRoundedRect(40, 0, 130, 580, 30);
    g.fillRoundedRect(1110, 0, 130, 580, 30);
    g.fillStyle(0xef7fa5, 0.55);
    for (let x = 58; x < 160; x += 26) {
      g.fillRoundedRect(x, 0, 14, 560, 7);
    }
    for (let x = 1128; x < 1230; x += 26) {
      g.fillRoundedRect(x, 0, 14, 560, 7);
    }
    g.fillStyle(0xffd6e2, 0.8);
    g.fillRoundedRect(160, 0, 960, 18, 9);

    // Floor.
    g.fillStyle(0xbfe9d8, 0.8);
    g.fillEllipse(640, 680, 1080, 140);
    g.fillStyle(0xe1f7ea, 0.85);
    g.fillEllipse(640, 660, 920, 100);

    // Floating notes.
    const notes = [
      [220, 210, -0.2],
      [1030, 230, 0.25],
      [340, 150, 0.1],
      [930, 150, -0.15],
    ] as const;
    notes.forEach(([x, y, angle]) => {
      this.add
        .text(x, y, '♪', {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '42px',
          color: '#ffffff',
        })
        .setOrigin(0.5)
        .setAngle((angle as number) * 100)
        .setAlpha(0.55)
        .setDepth(1);
    });
  }

  private createAnimals(): void {
    const keys = ['animal-cow', 'animal-rabbit', 'animal-bear'];
    const xs = [410, 640, 870];
    keys.forEach((key, index) => {
      const animal = this.add
        .image(xs[index], 238, key)
        .setDisplaySize(ANIMAL_SIZE, ANIMAL_SIZE)
        .setDepth(15);
      // Remember the resting scale. Dance pulses must always return here so
      // rapid taps cannot ratchet the animals larger and larger.
      animal.setData('restScaleX', animal.scaleX);
      animal.setData('restScaleY', animal.scaleY);
      this.animals.push(animal);
      this.tweens.add({
        targets: animal,
        y: 232,
        duration: 1500 + index * 180,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });
  }

  private createBars(): void {
    const base = this.add.graphics().setDepth(10);
    drawSoftShadow(base, 640, 574, 880, 30, 0.16);
    base.fillStyle(0xc79b72, 1);
    base.fillRoundedRect(200, 548, 880, 34, 17);
    base.fillStyle(0xa97c56, 1);
    base.fillRoundedRect(200, 570, 880, 16, 8);
    base.fillStyle(0xe2c9a8, 1);
    base.fillRoundedRect(208, 550, 864, 12, 6);

    BAR_HEIGHTS.forEach((height, index) => {
      const x = 278 + index * 97;
      const color = BAR_COLORS[index];
      const graphics = this.add.graphics().setDepth(20);
      graphics.fillStyle(color, 1);
      graphics.fillRoundedRect(-36, -height, 72, height, 18);
      graphics.fillStyle(0xffffff, 0.28);
      graphics.fillRoundedRect(-27, -height + 8, 54, 18, 9);
      graphics.fillStyle(0x000000, 0.1);
      graphics.fillRoundedRect(-36, -18, 72, 18, 9);
      graphics.setPosition(x, 558);

      const glow = this.add.graphics().setDepth(25);
      glow.lineStyle(6, 0xffffff, 0.95);
      glow.strokeRoundedRect(-42, -height - 6, 84, height + 12, 22);
      glow.setPosition(x, 558);
      glow.setAlpha(0);

      const hit = this.add
        .rectangle(x, 558 - height / 2, 84, height, 0xffffff, 0)
        .setDepth(30)
        .setInteractive();
      hit.on('pointerdown', () => this.playBar(index));

      this.add
        .text(x, 536, NOTE_LABELS[index], {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#14507a',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(40);

      this.bars.push({ index, x, height, color, graphics, glow, hit });
    });
  }

  private createSideInstruments(): void {
    // Big, obvious drum on the left.
    const drum = this.add.graphics().setDepth(22);
    drawSoftShadow(drum, 150, 582, 172, 24, 0.16);
    drum.fillStyle(0xb93a1f, 1);
    drum.fillRoundedRect(86, 500, 128, 70, 26);
    drum.fillStyle(0xef6a5b, 1);
    drum.fillRoundedRect(82, 492, 136, 68, 26);
    drum.fillStyle(0xfff1d6, 1);
    drum.fillEllipse(150, 492, 136, 42);
    drum.lineStyle(6, 0xc93f35, 0.7);
    drum.strokeEllipse(150, 492, 136, 42);
    drum.lineStyle(4, 0xf5c242, 0.75);
    for (let index = 0; index < 5; index += 1) {
      drum.lineBetween(90 + index * 30, 516, 100 + index * 26, 558);
    }
    drum.fillStyle(0xffffff, 0.32);
    drum.fillEllipse(128, 480, 48, 14);
    drum.lineStyle(8, 0xc79b72, 1);
    drum.lineBetween(104, 450, 142, 486);
    drum.lineBetween(196, 450, 158, 486);
    drum.fillStyle(0xffd166, 1);
    drum.fillCircle(104, 450, 9);
    drum.fillCircle(196, 450, 9);
    this.add
      .text(150, 600, '북', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#7c2d12',
        stroke: '#ffffff',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(24);

    const drumHit = this.add
      .rectangle(150, 521, 170, 180, 0xffffff, 0)
      .setDepth(31)
      .setInteractive();
    drumHit.on('pointerdown', () => {
      this.synth.drum();
      this.danceAnimals();
      this.popNote(150, 440, 0xef4444, '🥁');
    });

    // Big tambourine with a handle so it reads as an instrument.
    const tambourine = this.add.graphics().setDepth(22);
    drawSoftShadow(tambourine, 1090, 596, 160, 22, 0.16);
    tambourine.fillStyle(0xc79b72, 1);
    tambourine.fillRoundedRect(1068, 556, 44, 66, 16);
    tambourine.fillStyle(0xb93a1f, 1);
    tambourine.fillRoundedRect(1072, 560, 36, 50, 14);
    tambourine.lineStyle(22, 0xf5c242, 1);
    tambourine.strokeCircle(1090, 500, 72);
    tambourine.lineStyle(7, 0xffffff, 0.7);
    tambourine.strokeCircle(1090, 500, 72);
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8) * Math.PI * 2;
      const jx = 1090 + Math.cos(angle) * 72;
      const jy = 500 + Math.sin(angle) * 72;
      tambourine.fillStyle(0xe2c9a8, 1);
      tambourine.fillCircle(jx, jy, 9);
      tambourine.fillStyle(0xffffff, 0.6);
      tambourine.fillCircle(jx - 2, jy - 2, 3);
    }
    this.add
      .text(1090, 618, '탬버린', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#7c2d12',
        stroke: '#ffffff',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(24);

    const tambourineHit = this.add
      .rectangle(1090, 520, 180, 216, 0xffffff, 0)
      .setDepth(31)
      .setInteractive();
    tambourineHit.on('pointerdown', () => {
      this.synth.tambourine();
      this.danceAnimals();
      this.popNote(1090, 420, 0xf5c242, '✨');
    });
  }

  private createProgress(): void {
    for (let index = 0; index < 3; index += 1) {
      const star = this.add
        .image(604 + index * 36, 650, 'star')
        .setDisplaySize(28, 28)
        .setTintFill(0xcbd5e1)
        .setAlpha(0.4)
        .setDepth(40);
      this.progress.push(star);
    }
  }

  private showSoundHintIfMuted(): void {
    if (SaveManager.getSettings().sfx) {
      return;
    }
    const hint = new Button(this, 1100, 222, 210, 56, '🔇 소리 켜기', () => {
      SaveManager.setSettings({ sfx: true });
      AudioManager.setSfxMuted(false);
      WebAudioBus.unlock();
      WebAudioBus.note(3);
      hint.destroy();
    }, {
      fill: 0xfff0c8,
      hoverFill: 0xfff8de,
      textColor: '#7c4a03',
      fontSize: 20,
      strokeColor: 0xf0c56a,
      strokeWidth: 2,
      radius: 18,
    }).setDepth(120);
  }

  private createFollowButton(): void {
    this.followButton = new Button(this, 1100, 144, 210, 58, '🎵 따라하기', () => {
      this.startFollow();
    }, {
      fill: 0xffffff,
      hoverFill: 0xe0f2fe,
      textColor: '#14507a',
      fontSize: 21,
      strokeColor: 0xbfe3f7,
      strokeWidth: 3,
      radius: 20,
    }).setDepth(100);
  }

  private playBar(index: number): void {
    if (this.completed) {
      return;
    }
    const bar = this.bars[index];
    this.synth.note(index);
    this.tweens.add({
      targets: bar.graphics,
      scaleY: 0.94,
      duration: 70,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
    this.tweens.add({
      targets: bar.glow,
      alpha: 0.95,
      duration: 90,
      yoyo: true,
      hold: 90,
      onComplete: () => bar.glow.setAlpha(0),
    });
    this.popNote(bar.x, 558 - bar.height - 10, bar.color, '♪');
    this.danceAnimals();

    if (!this.followMode || this.followShowing) {
      return;
    }

    if (index === this.sequence[this.followIndex]) {
      this.followIndex += 1;
      this.updateProgress();
      if (this.followIndex >= this.sequence.length) {
        this.completeRound();
      }
    } else {
      this.followIndex = 0;
      this.updateProgress();
      AudioManager.sfx('neutral');
      this.prompt.setText('다시 들어볼까요?');
      this.followShowing = true;
      this.time.delayedCall(650, () => this.showSequence());
    }
  }

  private startFollow(): void {
    if (this.completed || this.followMode) {
      return;
    }
    this.followMode = true;
    this.followRound = 0;
    this.followIndex = 0;
    this.followButton.setLabel('따라하는 중');
    AudioManager.sfx('click');
    this.startSequence();
  }

  private startSequence(): void {
    this.sequence = [0, 1, 2, 3, 4, 5, 6, 7]
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    this.followIndex = 0;
    this.updateProgress();
    this.showSequence();
  }

  private showSequence(): void {
    if (this.completed) {
      return;
    }
    this.followShowing = true;
    this.prompt.setText('잘 들어보아요...');
    this.sequence.forEach((index, step) => {
      this.time.delayedCall(step * 620, () => {
        const bar = this.bars[index];
        this.synth.note(index);
        this.tweens.add({
          targets: bar.graphics,
          scaleY: 0.93,
          duration: 90,
          yoyo: true,
        });
        this.tweens.add({
          targets: bar.glow,
          alpha: 1,
          duration: 100,
          yoyo: true,
          hold: 180,
          onComplete: () => bar.glow.setAlpha(0),
        });
        this.danceAnimals();
      });
    });
    this.time.delayedCall(this.sequence.length * 620 + 250, () => {
      this.followShowing = false;
      this.prompt.setText('따라해 보아요!');
    });
  }

  private completeRound(): void {
    this.followRound += 1;
    this.followShowing = true;
    AudioManager.sfx('happy');
    this.prompt.setText('잘했어요!');
    this.progress.forEach((star) => {
      star.setTintFill(0xfacc15);
      star.setAlpha(1);
    });
    if (this.followRound >= 3) {
      this.completed = true;
      this.time.delayedCall(900, () => this.finish());
      return;
    }
    this.time.delayedCall(1200, () => {
      this.startSequence();
    });
  }

  private updateProgress(): void {
    this.progress.forEach((star, index) => {
      const active = this.followMode && index < this.followIndex;
      star.setTintFill(active ? 0xfacc15 : 0xcbd5e1);
      star.setAlpha(active ? 1 : 0.4);
      const size = active ? 32 : 28;
      star.setDisplaySize(size, size);
    });
  }

  private danceAnimals(): void {
    this.animals.forEach((animal, index) => {
      const restScaleX = animal.getData('restScaleX') as number;
      const restScaleY = animal.getData('restScaleY') as number;
      const previous = this.danceTweens.get(animal);
      if (previous) {
        previous.stop();
        this.danceTweens.delete(animal);
      }
      animal.setScale(restScaleX, restScaleY);
      const tween = this.tweens.add({
        targets: animal,
        scaleX: restScaleX * ANIMAL_DANCE_SCALE,
        scaleY: restScaleY * ANIMAL_DANCE_SCALE,
        duration: 120,
        yoyo: true,
        delay: index * 30,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (this.danceTweens.get(animal) === tween) {
            animal.setScale(restScaleX, restScaleY);
            this.danceTweens.delete(animal);
          }
        },
      });
      this.danceTweens.set(animal, tween);
    });
  }

  private popNote(x: number, y: number, color: number, glyph: string): void {
    const note = this.add
      .text(x, y, glyph, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '32px',
        fontStyle: 'bold',
        color: `#${color.toString(16).padStart(6, '0')}`,
        stroke: '#ffffff',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(80);
    this.tweens.add({
      targets: note,
      y: y - 60,
      alpha: 0,
      duration: 500,
      ease: 'Quad.easeOut',
      onComplete: () => note.destroy(),
    });
  }

  private finish(): void {
    AudioManager.sfx('success');
    this.scene.start(SCENE_KEYS.RESULT, {
      gameId: 'music',
      title: '음악 놀이',
      message: '동물 오케스트라와 함께 연주했어요!',
      emoji: '🎵',
      accent: 0x10b981,
    });
  }
}
