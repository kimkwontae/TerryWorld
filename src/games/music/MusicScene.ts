import Phaser from 'phaser';
import { BaseGameScene } from '../BaseGameScene';
import { SCENE_KEYS } from '../../game/events';
import { applyViewportCamera, VIEW } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { AudioManager } from '../../systems/AudioManager';
import { SaveManager } from '../../systems/SaveManager';
import { WebAudioBus } from '../../systems/WebAudioBus';
import { PASTEL, drawSoftShadow } from '../../ui/isometric';
import { drawToyPanel } from '../../ui/toyPanel';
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

interface NoteChip {
  root: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
}

type SongStep = number | 'drum' | 'tambourine';

interface SongDefinition {
  id: string;
  title: string;
  emoji: string;
  color: number;
  steps: SongStep[];
}

const SONGS: SongDefinition[] = [
  {
    id: 'twinkle',
    title: '반짝반짝 작은별',
    emoji: '⭐',
    color: 0xfacc15,
    steps: [0, 0, 4, 4, 5, 5, 4],
  },
  {
    id: 'animal-march',
    title: '동물 행진곡',
    emoji: '🐾',
    color: 0xfb923c,
    steps: [0, 2, 4, 2, 3, 1, 0, 'drum'],
  },
  {
    id: 'rainbow-song',
    title: '무지개 노래',
    emoji: '🌈',
    color: 0xec4899,
    steps: [4, 4, 5, 4, 2, 0, 1, 2, 'tambourine'],
  },
];

const BAR_COLORS = [
  0xef4444, 0xfb923c, 0xfacc15, 0x4ade80,
  0x38bdf8, 0x60a5fa, 0xa78bfa, 0xf472b6,
];
const BAR_HEIGHTS = [206, 192, 178, 164, 150, 136, 122, 108];
const NOTE_LABELS = ['도', '레', '미', '파', '솔', '라', '시', '도'];
const ANIMAL_SIZE = 92;
const ANIMAL_DANCE_SCALE = 1.07;
const CHIP_SIZE = 44;
const CHIP_HEIGHT = 38;
const CHIP_GAP = 8;

export class MusicScene extends BaseGameScene {
  private readonly synth = new MusicSynth();
  private bars: Bar[] = [];
  private animals: Phaser.GameObjects.Image[] = [];
  private danceTweens = new Map<Phaser.GameObjects.Image, Phaser.Tweens.Tween>();
  private progress: Phaser.GameObjects.Image[] = [];
  private prompt!: Phaser.GameObjects.Text;
  private songTitle!: Phaser.GameObjects.Text;
  private freeButton!: Button;
  private noteChipLayer!: Phaser.GameObjects.Container;
  private noteChips: NoteChip[] = [];
  private targetHalo!: Phaser.GameObjects.Graphics;
  private targetArrow!: Phaser.GameObjects.Text;
  private targetPulseTween: Phaser.Tweens.Tween | null = null;
  private stepPreviewEvent: Phaser.Time.TimerEvent | null = null;
  private guideToken = 0;
  private songbookPanel: Phaser.GameObjects.Container | null = null;
  private completionPanel: Phaser.GameObjects.Container | null = null;
  private songIndex = 0;
  private songStep = 0;
  private songMode = true;
  private songPaused = false;
  private completedSongs = [false, false, false];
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
    this.noteChips = [];
    this.songbookPanel = null;
    this.completionPanel = null;
    this.targetPulseTween = null;
    this.stepPreviewEvent = null;
    this.guideToken = 0;
    this.songIndex = 0;
    this.songStep = 0;
    this.songMode = true;
    this.songPaused = false;
    this.completedSongs = [false, false, false];
    this.completed = false;

    this.drawStage();
    this.setupCommonUi('연주회');

    this.songTitle = this.add
      .text(640, 234, '', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '27px',
        fontStyle: 'bold',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(1000);

    this.prompt = this.add
      .text(640, 266, '', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '19px',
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
    this.createTargetHelpers();
    this.createSongChips();
    this.createHudButtons();
    WebAudioBus.resume();
    this.showSoundHintIfMuted();
    this.startSong(0);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cancelStepPreview();
      this.targetPulseTween?.stop();
      this.targetPulseTween = null;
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
        .image(xs[index], 166, key)
        .setDisplaySize(ANIMAL_SIZE, ANIMAL_SIZE)
        .setDepth(15);
      // Remember the resting scale. Dance pulses must always return here so
      // rapid taps cannot ratchet the animals larger and larger.
      animal.setData('restScaleX', animal.scaleX);
      animal.setData('restScaleY', animal.scaleY);
      this.animals.push(animal);
      this.tweens.add({
        targets: animal,
        y: 160,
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
    drumHit.on('pointerdown', () => this.playDrum());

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
    tambourineHit.on('pointerdown', () => this.playTambourine());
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

  private createTargetHelpers(): void {
    this.targetHalo = this.add.graphics().setDepth(28);
    this.targetArrow = this.add
      .text(0, 0, '▼', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(70)
      .setVisible(false);
    this.targetHalo.setAlpha(1);
  }

  private createSongChips(): void {
    this.noteChipLayer = this.add.container(640, 302).setDepth(50);
  }

  private createHudButtons(): void {
    new Button(this, 1100, 144, 210, 58, '🎼 다른 노래', () => {
      this.openSongbookPanel();
    }, {
      fill: 0xffffff,
      hoverFill: 0xe0f2fe,
      textColor: '#14507a',
      fontSize: 21,
      strokeColor: 0xbfe3f7,
      strokeWidth: 3,
      radius: 20,
    }).setDepth(100);

    this.freeButton = new Button(this, 1100, 214, 210, 58, '🎹 자유 연주', () => {
      this.toggleFreeMode();
    }, {
      fill: 0xffffff,
      hoverFill: 0xe0f2fe,
      textColor: '#14507a',
      fontSize: 21,
      strokeColor: 0xbfe3f7,
      strokeWidth: 3,
      radius: 20,
    }).setDepth(100);
    this.updateFreeButton();
  }

  private updateFreeButton(): void {
    this.freeButton?.setLabel(this.songMode ? '🎹 자유 연주' : '🎼 노래 하기');
  }

  private stepColor(step: SongStep): number {
    if (typeof step === 'number') {
      return BAR_COLORS[step] ?? 0xfacc15;
    }
    return step === 'drum' ? 0xf87171 : 0xf5c242;
  }

  private stepGlyph(step: SongStep): string {
    if (typeof step === 'number') {
      return NOTE_LABELS[step] ?? '';
    }
    return step === 'drum' ? '🥁' : '✨';
  }

  private renderSongChips(): void {
    const oldRoots = this.noteChips.map((chip) => chip.root);
    if (oldRoots.length > 0) {
      this.tweens.killTweensOf(oldRoots);
    }
    this.noteChipLayer.removeAll(true);
    this.noteChips = [];
    const song = SONGS[this.songIndex];
    const total =
      song.steps.length * CHIP_SIZE + (song.steps.length - 1) * CHIP_GAP;
    const startX = -(total - CHIP_SIZE) / 2;
    song.steps.forEach((step, index) => {
      const x = startX + index * (CHIP_SIZE + CHIP_GAP);
      const root = this.add.container(x, 0);
      const bg = this.add.graphics();
      const label = this.add
        .text(0, 0, this.stepGlyph(step), {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: typeof step === 'number' ? '21px' : '23px',
          fontStyle: 'bold',
          color: '#475569',
        })
        .setOrigin(0.5);
      root.add([bg, label]);
      this.noteChipLayer.add(root);
      this.noteChips.push({ root, bg, label });
    });
    this.updateSongChips();
  }

  private updateSongChips(): void {
    const song = SONGS[this.songIndex];
    this.noteChips.forEach((chip, index) => {
      const step = song.steps[index];
      if (step === undefined) {
        return;
      }
      const color = this.stepColor(step);
      this.tweens.killTweensOf(chip.root);
      chip.root.setScale(1);
      chip.bg.clear();
      const done = index < this.songStep;
      const current =
        index === this.songStep &&
        this.songMode &&
        !this.songPaused &&
        !this.completed;
      if (done) {
        chip.bg.fillStyle(0xdcfce7, 0.95);
        chip.bg.fillRoundedRect(
          -CHIP_SIZE / 2,
          -CHIP_HEIGHT / 2,
          CHIP_SIZE,
          CHIP_HEIGHT,
          13,
        );
        chip.bg.lineStyle(3, 0x22c55e, 0.7);
        chip.bg.strokeRoundedRect(
          -CHIP_SIZE / 2,
          -CHIP_HEIGHT / 2,
          CHIP_SIZE,
          CHIP_HEIGHT,
          13,
        );
        chip.label.setColor('#15803d').setAlpha(0.8);
      } else if (current) {
        chip.bg.fillStyle(color, 1);
        chip.bg.fillRoundedRect(
          -CHIP_SIZE / 2,
          -CHIP_HEIGHT / 2,
          CHIP_SIZE,
          CHIP_HEIGHT,
          13,
        );
        chip.bg.lineStyle(3, 0xffffff, 0.95);
        chip.bg.strokeRoundedRect(
          -CHIP_SIZE / 2,
          -CHIP_HEIGHT / 2,
          CHIP_SIZE,
          CHIP_HEIGHT,
          13,
        );
        chip.label.setColor('#ffffff').setAlpha(1);
        chip.root.setScale(1.08);
        this.tweens.add({
          targets: chip.root,
          scaleX: 1.16,
          scaleY: 1.16,
          duration: 420,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      } else {
        chip.bg.fillStyle(0xffffff, 0.9);
        chip.bg.fillRoundedRect(
          -CHIP_SIZE / 2,
          -CHIP_HEIGHT / 2,
          CHIP_SIZE,
          CHIP_HEIGHT,
          13,
        );
        chip.bg.lineStyle(2, color, 0.45);
        chip.bg.strokeRoundedRect(
          -CHIP_SIZE / 2,
          -CHIP_HEIGHT / 2,
          CHIP_SIZE,
          CHIP_HEIGHT,
          13,
        );
        chip.label.setColor('#475569').setAlpha(1);
      }
    });
  }

  private updateProgressStars(): void {
    this.progress.forEach((star, index) => {
      const done = this.completedSongs[index] ?? false;
      const current =
        index === this.songIndex &&
        this.songMode &&
        !done &&
        !this.completed;
      star.setTintFill(done ? 0xfacc15 : current ? 0xfff3bf : 0xcbd5e1);
      star.setAlpha(done ? 1 : current ? 0.85 : 0.4);
      const size = current ? 32 : 28;
      star.setDisplaySize(size, size);
    });
  }

  private clearTargetHighlight(): void {
    this.targetPulseTween?.stop();
    this.targetPulseTween = null;
    this.targetHalo.clear();
    this.targetHalo.setAlpha(1);
    this.targetArrow.setVisible(false).setAlpha(1).setScale(1);
  }

  private highlightTarget(step: SongStep | undefined): void {
    this.clearTargetHighlight();
    if (
      step === undefined ||
      !this.songMode ||
      this.songPaused ||
      this.completed
    ) {
      return;
    }
    if (typeof step === 'number') {
      const bar = this.bars[step];
      this.targetHalo.lineStyle(6, 0xfff7c2, 0.95);
      this.targetHalo.strokeRoundedRect(
        bar.x - 42,
        558 - bar.height - 6,
        84,
        bar.height + 12,
        22,
      );
      this.targetArrow
        .setPosition(bar.x, 558 - bar.height - 14)
        .setText('▼')
        .setVisible(true);
    } else if (step === 'drum') {
      this.targetHalo.lineStyle(6, 0xfff1c2, 0.95);
      this.targetHalo.strokeRoundedRect(64, 432, 172, 176, 30);
      this.targetArrow.setPosition(150, 420).setText('▼').setVisible(true);
    } else {
      this.targetHalo.lineStyle(6, 0xfff1c2, 0.95);
      this.targetHalo.strokeRoundedRect(998, 390, 184, 236, 38);
      this.targetArrow.setPosition(1090, 380).setText('▼').setVisible(true);
    }
    this.targetPulseTween = this.tweens.add({
      targets: [this.targetHalo, this.targetArrow],
      alpha: { from: 0.55, to: 1 },
      duration: 450,
      yoyo: true,
      repeat: -1,
    });
  }

  private cancelStepPreview(): void {
    this.stepPreviewEvent?.remove(false);
    this.stepPreviewEvent = null;
    this.guideToken += 1;
  }

  private previewTarget(step: SongStep | undefined): void {
    this.cancelStepPreview();
    if (
      step === undefined ||
      !this.songMode ||
      this.songPaused ||
      this.completed
    ) {
      return;
    }
    const token = this.guideToken;
    this.stepPreviewEvent = this.time.delayedCall(240, () => {
      if (
        token !== this.guideToken ||
        !this.songMode ||
        this.songPaused ||
        this.completed
      ) {
        return;
      }
      if (typeof step === 'number') {
        this.synth.note(step, 0.35);
      } else if (step === 'drum') {
        this.synth.drum(0.32);
      } else {
        this.synth.tambourine(0.32);
      }
    });
  }

  private getCurrentStep(): SongStep | undefined {
    if (!this.songMode || this.songPaused || this.completed) {
      return undefined;
    }
    return SONGS[this.songIndex].steps[this.songStep];
  }

  private startSong(index: number): void {
    this.closeCompletionPanel();
    this.closeSongbookPanel();
    this.cancelStepPreview();
    this.songMode = true;
    this.songPaused = false;
    this.songIndex = Phaser.Math.Clamp(index, 0, SONGS.length - 1);
    this.songStep = 0;
    const song = SONGS[this.songIndex];
    this.songTitle.setText(`${song.emoji} ${song.title}`);
    this.prompt.setText('빛나는 곳을 눌러요!');
    this.noteChipLayer.setVisible(true);
    this.renderSongChips();
    this.updateProgressStars();
    this.updateFreeButton();
    const expected = song.steps[0];
    this.highlightTarget(expected);
    this.previewTarget(expected);
  }

  private toggleFreeMode(): void {
    if (this.completed || this.songPaused) {
      return;
    }
    this.closeSongbookPanel();
    AudioManager.sfx('click');
    if (this.songMode) {
      this.songMode = false;
      this.cancelStepPreview();
      this.clearTargetHighlight();
      this.noteChipLayer.setVisible(false);
      this.songTitle.setText('🎹 자유 연주');
      this.prompt.setText('마음대로 악기를 눌러요!');
      this.updateProgressStars();
    } else {
      this.songMode = true;
      const song = SONGS[this.songIndex];
      this.songTitle.setText(`${song.emoji} ${song.title}`);
      this.prompt.setText('빛나는 곳을 눌러요!');
      this.noteChipLayer.setVisible(true);
      this.renderSongChips();
      this.updateProgressStars();
      const expected = song.steps[this.songStep];
      this.highlightTarget(expected);
      this.previewTarget(expected);
    }
    this.updateFreeButton();
  }

  private openSongbookPanel(): void {
    if (this.songbookPanel || this.songPaused || this.completed) {
      return;
    }
    AudioManager.sfx('click');
    const panel = this.add.container(0, 0).setDepth(2000);
    const overlay = this.add
      .rectangle(640, 360, VIEW.width, VIEW.height, 0x0f172a, 0.35)
      .setInteractive();
    overlay.on('pointerdown', () => this.closeSongbookPanel());
    const card = this.add.container(640, 360);
    const bg = this.add.graphics();
    drawToyPanel(bg, -430, -240, 860, 480, 34, PASTEL.cream);
    bg.lineStyle(5, 0xbfe3f7, 0.9);
    bg.strokeRoundedRect(-418, -228, 836, 456, 26);
    const title = this.add
      .text(0, -188, '노래를 골라요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0.5);
    card.add([bg, title]);

    SONGS.forEach((song, index) => {
      const songCard = this.add.container((index - 1) * 266, -12);
      const cg = this.add.graphics();
      cg.fillStyle(0xffffff, 0.95);
      cg.fillRoundedRect(-116, -130, 232, 260, 24);
      cg.lineStyle(4, song.color, 0.65);
      cg.strokeRoundedRect(-116, -130, 232, 260, 24);
      cg.fillStyle(song.color, 0.16);
      cg.fillRoundedRect(-104, -118, 208, 58, 18);
      const emoji = this.add
        .text(0, -90, song.emoji, { fontSize: '44px' })
        .setOrigin(0.5);
      const name = this.add
        .text(0, -8, song.title, {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '22px',
          fontStyle: 'bold',
          color: '#14507a',
          align: 'center',
          wordWrap: { width: 196 },
        })
        .setOrigin(0.5);
      const info = this.add
        .text(
          0,
          66,
          this.completedSongs[index] ? '완료 ⭐' : `${song.steps.length}개 음`,
          {
            fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
            fontSize: '18px',
            fontStyle: 'bold',
            color: this.completedSongs[index] ? '#15803d' : '#64748b',
          },
        )
        .setOrigin(0.5);
      const hit = this.add
        .rectangle(0, 0, 232, 260, 0xffffff, 0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => {
        AudioManager.sfx('click');
        this.startSong(index);
      });
      songCard.add([cg, emoji, name, info, hit]);
      card.add(songCard);
    });

    const closeButton = new Button(
      this,
      640,
      550,
      190,
      56,
      '닫기',
      () => this.closeSongbookPanel(),
      {
        fill: 0xb9daf8,
        hoverFill: 0xd9ecfc,
        textColor: '#1e3a8a',
        fontSize: 24,
        strokeColor: 0x93c5fd,
        strokeWidth: 2,
        radius: 20,
      },
    );
    panel.add([overlay, card, closeButton]);
    this.songbookPanel = panel;
  }

  private closeSongbookPanel(): void {
    this.songbookPanel?.destroy(true);
    this.songbookPanel = null;
  }

  private handleWrongStep(): void {
    this.prompt.setText('빛나는 곳을 눌러봐요!');
    if (this.targetArrow.visible) {
      this.tweens.add({
        targets: this.targetArrow,
        scaleX: 1.35,
        scaleY: 1.35,
        duration: 120,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
    }
    this.previewTarget(this.getCurrentStep());
  }

  private checkGuidedInput(actual: SongStep): void {
    if (!this.songMode || this.songPaused || this.completed) {
      return;
    }
    const expected = this.getCurrentStep();
    if (expected === undefined) {
      return;
    }
    if (expected === actual) {
      this.spawnStepSparkle(actual);
      this.advanceSongStep();
    } else {
      this.handleWrongStep();
    }
  }

  private advanceSongStep(): void {
    this.cancelStepPreview();
    const song = SONGS[this.songIndex];
    this.songStep += 1;
    this.updateSongChips();
    if (this.songStep >= song.steps.length) {
      this.completeSong();
      return;
    }
    this.prompt.setText('잘했어요! 다음 음을 눌러요');
    const expected = song.steps[this.songStep];
    this.highlightTarget(expected);
    this.previewTarget(expected);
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
    this.checkGuidedInput(index);
  }

  private playDrum(): void {
    if (this.completed) {
      return;
    }
    this.synth.drum();
    this.danceAnimals();
    this.popNote(150, 440, 0xef4444, '🥁');
    this.checkGuidedInput('drum');
  }

  private playTambourine(): void {
    if (this.completed) {
      return;
    }
    this.synth.tambourine();
    this.danceAnimals();
    this.popNote(1090, 420, 0xf5c242, '✨');
    this.checkGuidedInput('tambourine');
  }

  private spawnStepSparkle(step: SongStep): void {
    if (typeof step === 'number') {
      const bar = this.bars[step];
      this.popStar(bar.x, 558 - bar.height - 26, bar.color);
    } else if (step === 'drum') {
      this.popStar(150, 438, 0xef6a5b);
    } else {
      this.popStar(1090, 408, 0xf5c242);
    }
  }

  private popStar(x: number, y: number, color: number): void {
    const star = this.add
      .image(x, y, 'star')
      .setDisplaySize(26, 26)
      .setTint(color)
      .setDepth(85);
    this.tweens.add({
      targets: star,
      y: y - 46,
      x: x + Phaser.Math.Between(-18, 18),
      scaleX: 0.4,
      scaleY: 0.4,
      alpha: 0,
      angle: 180,
      duration: 520,
      ease: 'Quad.easeOut',
      onComplete: () => star.destroy(),
    });
  }

  private completeSong(): void {
    this.songPaused = true;
    this.cancelStepPreview();
    this.clearTargetHighlight();
    this.completedSongs[this.songIndex] = true;
    this.updateProgressStars();
    this.updateSongChips();
    this.prompt.setText('곡을 완성했어요!');
    AudioManager.sfx('happy');
    this.danceAnimals();
    this.spawnCelebrationStars();
    this.showCompletionPanel();
  }

  private showCompletionPanel(): void {
    this.closeCompletionPanel();
    const allDone = this.completedSongs.every(Boolean);
    const song = SONGS[this.songIndex];
    const panel = this.add.container(640, 370).setDepth(1500);
    const bg = this.add.graphics();
    drawToyPanel(bg, -290, -105, 580, 210, 30, PASTEL.cream);
    bg.lineStyle(5, allDone ? 0xfacc15 : 0x86efac, 0.65);
    bg.strokeRoundedRect(-278, -93, 556, 186, 24);
    const title = this.add
      .text(0, -52, allDone ? '🎉 연주회 완성!' : '🎉 곡 완성!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0.5);
    const subtitle = this.add
      .text(0, -6, `${song.emoji} ${song.title}`, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#2f6f95',
      })
      .setOrigin(0.5);
    const nextButton = new Button(
      this,
      0,
      52,
      290,
      62,
      allDone ? '🎉 연주회 마치기' : '🎵 다음 곡',
      () => this.handleCompletionNext(),
      {
        fill: allDone ? 0xffe2a0 : 0xa9e3bd,
        hoverFill: allDone ? 0xfff0c8 : 0xcdf2d8,
        textColor: allDone ? '#78350f' : '#14532d',
        fontSize: 22,
        strokeColor: allDone ? 0xd9a94f : 0x6fae86,
        strokeWidth: 3,
        radius: 20,
      },
    );
    panel.add([bg, title, subtitle, nextButton]);
    this.completionPanel = panel;
  }

  private closeCompletionPanel(): void {
    this.completionPanel?.destroy(true);
    this.completionPanel = null;
  }

  private handleCompletionNext(): void {
    if (!this.completedSongs.every(Boolean)) {
      const next = this.findNextIncompleteSong(this.songIndex + 1);
      this.startSong(next);
    } else {
      this.finishConcert();
    }
  }

  private findNextIncompleteSong(start: number): number {
    for (let offset = 0; offset < SONGS.length; offset += 1) {
      const index = (start + offset) % SONGS.length;
      if (!this.completedSongs[index]) {
        return index;
      }
    }
    return this.songIndex;
  }

  private spawnCelebrationStars(): void {
    for (let index = 0; index < 12; index += 1) {
      const star = this.add
        .image(
          640 + Phaser.Math.Between(-240, 240),
          320 + Phaser.Math.Between(-80, 60),
          'star',
        )
        .setDisplaySize(
          Phaser.Math.Between(24, 40),
          Phaser.Math.Between(24, 40),
        )
        .setTint([0xffd166, 0xf472b6, 0x60a5fa, 0x4ade80][index % 4])
        .setDepth(1800);
      this.tweens.add({
        targets: star,
        y: star.y - Phaser.Math.Between(70, 150),
        x: star.x + Phaser.Math.Between(-60, 60),
        angle: Phaser.Math.Between(-180, 180),
        alpha: 0,
        scaleX: 0.5,
        scaleY: 0.5,
        duration: Phaser.Math.Between(700, 1100),
        ease: 'Quad.easeOut',
        onComplete: () => star.destroy(),
      });
    }
  }

  private finishConcert(): void {
    if (this.completed) {
      return;
    }
    this.completed = true;
    this.cancelStepPreview();
    this.clearTargetHighlight();
    this.closeCompletionPanel();
    this.closeSongbookPanel();
    AudioManager.sfx('success');
    this.time.delayedCall(500, () => {
      this.scene.start(SCENE_KEYS.RESULT, {
        gameId: 'music',
        title: '연주회',
        message: '동물 오케스트라와 함께 멋진 연주회를 열었어요!',
        emoji: '🎵',
        accent: 0x10b981,
      });
    });
  }

  private showSoundHintIfMuted(): void {
    if (SaveManager.getSettings().sfx) {
      return;
    }
    const hint = new Button(this, 1100, 284, 210, 56, '🔇 소리 켜기', () => {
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
}
