import Phaser from 'phaser';
import { BaseGameScene } from '../BaseGameScene';
import { SCENE_KEYS } from '../../game/events';
import { applyViewportCamera, VIEW } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { AudioManager } from '../../systems/AudioManager';
import { WebAudioBus } from '../../systems/WebAudioBus';
import { completeGame } from '../../systems/RewardManager';
import { Button } from '../../ui/Button';
import { drawSoftShadow } from '../../ui/isometric';
import { drawToyPanel } from '../../ui/toyPanel';
import {
  PIECE_DIMENSIONS,
  createBowlingBallArt,
  createCatPawArt,
  createDinoTailArt,
  createElephantFootArt,
  createWreckingBallArt,
  drawSmashBackdrop,
  ensureSmashTextures,
} from './smashArt';
import {
  SMASH_BREAKERS,
  SMASH_TOWERS,
  type SmashBreakerDef,
  type SmashTowerTheme,
} from './smashThemes';

const TOWER_BOTTOM = 466;
const PARTICLE_COLORS = [
  0xef4444,
  0xf97316,
  0xfacc15,
  0x22c55e,
  0x3b82f6,
  0xa855f7,
  0xec4899,
  0xffffff,
];

type SmashPhase = 'idle' | 'ready' | 'smashing' | 'falling' | 'reward';

interface SwipeStart {
  pointerId: number;
  x: number;
  y: number;
}

export class SmashKingScene extends BaseGameScene {
  private fxLayer!: Phaser.GameObjects.Container;
  private breakerLayer!: Phaser.GameObjects.Container;
  private uiFxLayer!: Phaser.GameObjects.Container;
  private buttonDome!: Phaser.GameObjects.Container;
  private buttonRings: Phaser.GameObjects.Arc[] = [];
  private buttonRingTweens: Phaser.Tweens.Tween[] = [];
  private terriRoot!: Phaser.GameObjects.Container;
  private pandaRoot!: Phaser.GameObjects.Container;
  private bulbs: Phaser.GameObjects.Arc[] = [];
  private bulbHalos: Phaser.GameObjects.Arc[] = [];
  private banner!: Phaser.GameObjects.Container;
  private bannerGraphics!: Phaser.GameObjects.Graphics;
  private bannerEmoji!: Phaser.GameObjects.Text;
  private bannerTitle!: Phaser.GameObjects.Text;
  private bannerTween: Phaser.Tweens.Tween | null = null;
  private ambientTweens: Phaser.Tweens.Tween[] = [];
  private timers: Phaser.Time.TimerEvent[] = [];
  private smashTargets = new Set<object>();
  private uiFxTargets = new Set<Phaser.GameObjects.Image>();
  private pieces: Phaser.Physics.Matter.Image[] = [];
  private smashToken = 0;
  private phase: SmashPhase = 'idle';
  private currentThemeIndex = -1;
  private currentTheme: SmashTowerTheme = SMASH_TOWERS[0]!;
  private buildCount = 0;
  private lastBreakerIndex = -1;
  private discovered = new Set<number>();
  private milestoneHandled = false;
  private pendingReward = false;
  private rewardOpen = false;
  private rewardOverlay: Phaser.GameObjects.Container | null = null;
  private rewardFxLayer: Phaser.GameObjects.Container | null = null;
  private swipeStart: SwipeStart | null = null;
  private lastCollisionAt = 0;
  private readonly onCollision = (): void => this.handleMatterCollision();
  private matterWorld: Phaser.Physics.Matter.World | null = null;

  constructor() {
    super({
      key: SCENE_KEYS.SMASH_KING,
      physics: {
        matter: {
          gravity: { x: 0, y: 1.1 },
          debug: false,
          enableSleeping: true,
        },
      },
    });
  }

  create(): void {
    AudioManager.playMusic('park');
    applyViewportCamera(this);
    setBackdrop(this, 0xe0f3ff, 0xfff2d2);

    this.resetState();
    ensureSmashTextures(this);
    drawSmashBackdrop(this);

    this.fxLayer = this.add.container(0, 0).setDepth(82);
    this.breakerLayer = this.add.container(0, 0).setDepth(75);
    this.uiFxLayer = this.add.container(0, 0).setDepth(220);

    this.createAudience();
    this.createButton();
    this.createBulbs();
    this.createBanner();
    this.setupCommonUi('부수기 대왕');

    // Playground floor and invisible walls keep the falling tower in the arena.
    this.matter.add.rectangle(640, 504, 1120, 68, {
      isStatic: true,
      friction: 0.85,
      label: 'smash-ground',
    });
    this.matter.add.rectangle(176, 350, 24, 360, {
      isStatic: true,
      friction: 0.2,
      restitution: 0.25,
      label: 'smash-wall-left',
    });
    this.matter.add.rectangle(1104, 350, 24, 360, {
      isStatic: true,
      friction: 0.2,
      restitution: 0.25,
      label: 'smash-wall-right',
    });

    this.matterWorld = this.matter.world;
    this.matterWorld.on('collisionstart', this.onCollision);
    this.input.on('pointerdown', this.handlePointerDown, this);
    this.input.on('pointermove', this.handlePointerMove, this);
    this.input.on('pointerup', this.handlePointerUp, this);
    this.input.on('pointerupoutside', this.handlePointerUp, this);
    WebAudioBus.resume();

    this.buildNextTower();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanupOnShutdown());
  }

  private resetState(): void {
    this.buttonRings = [];
    this.buttonRingTweens = [];
    this.bulbs = [];
    this.bulbHalos = [];
    this.bannerTween = null;
    this.ambientTweens = [];
    this.timers = [];
    this.smashTargets.clear();
    this.uiFxTargets.clear();
    this.pieces = [];
    this.smashToken = 0;
    this.phase = 'idle';
    this.currentThemeIndex = -1;
    this.currentTheme = SMASH_TOWERS[0]!;
    this.buildCount = 0;
    this.lastBreakerIndex = -1;
    this.discovered = new Set<number>();
    this.milestoneHandled = false;
    this.pendingReward = false;
    this.rewardOpen = false;
    this.rewardOverlay = null;
    this.rewardFxLayer = null;
    this.swipeStart = null;
    this.lastCollisionAt = 0;
  }

  private createAudience(): void {
    this.terriRoot = this.add.container(116, 596).setDepth(35);
    const terri = this.add.image(0, 0, 'character-terri').setDisplaySize(158, 158);
    this.terriRoot.add(terri);
    this.ambientTweens.push(
      this.tweens.add({
        targets: terri,
        y: -5,
        duration: 1400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      }),
    );

    this.pandaRoot = this.add.container(1162, 574).setDepth(36);
    const panda = this.add.image(0, 0, 'animal-panda').setDisplaySize(102, 102);
    this.pandaRoot.add(panda);
    this.ambientTweens.push(
      this.tweens.add({
        targets: panda,
        y: -4,
        duration: 1250,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
        delay: 280,
      }),
    );
  }

  private createButton(): void {
    const base = this.add.graphics().setDepth(180);
    drawSoftShadow(base, 640, 700, 400, 42, 0.18);
    base.fillStyle(0xb45309, 0.25);
    base.fillRoundedRect(470, 642, 340, 66, 26);
    base.fillStyle(0xf6c453, 1);
    base.fillRoundedRect(466, 634, 348, 72, 27);
    base.fillStyle(0xfde68a, 1);
    base.fillRoundedRect(476, 626, 328, 48, 21);
    base.lineStyle(5, 0xffffff, 0.7);
    base.strokeRoundedRect(466, 634, 348, 72, 27);
    base.fillStyle(0xfff8de, 0.95);
    base.fillRoundedRect(492, 640, 296, 9, 5);
    base.fillStyle(0xd99a28, 0.85);
    base.fillCircle(488, 684, 7);
    base.fillCircle(792, 684, 7);

    this.add
      .text(640, 687, '와르르!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#7c2d12',
      })
      .setOrigin(0.5)
      .setDepth(185);

    for (let index = 0; index < 2; index += 1) {
      const ring = this.add
        .circle(640, 580, 88, 0xffffff, 0)
        .setStrokeStyle(7, 0xef4444, 0.7)
        .setDepth(195)
        .setVisible(false);
      this.buttonRings.push(ring);
    }

    this.buttonDome = this.add.container(640, 580).setDepth(200);
    const dome = this.add.graphics();
    dome.fillStyle(0x991b1b, 0.28);
    dome.fillCircle(0, 9, 82);
    dome.fillStyle(0xb91c1c, 1);
    dome.fillCircle(0, 4, 78);
    dome.fillStyle(0xef4444, 1);
    dome.fillCircle(0, -1, 74);
    dome.fillStyle(0xf87171, 0.55);
    dome.fillEllipse(0, -14, 108, 62);
    dome.fillStyle(0xffffff, 0.38);
    dome.fillEllipse(-20, -34, 54, 24);
    dome.fillStyle(0xffffff, 0.8);
    dome.fillCircle(24, -43, 7);
    dome.fillStyle(0xffffff, 0.2);
    dome.fillCircle(0, 31, 44);
    dome.lineStyle(4, 0xffffff, 0.35);
    dome.strokeCircle(0, -1, 70);
    // Little white impact burst on the button face.
    const burstPoints: Phaser.Geom.Point[] = [];
    for (let index = 0; index < 16; index += 1) {
      const angle = (index / 16) * Math.PI * 2 - Math.PI / 2;
      const radius = index % 2 === 0 ? 22 : 11;
      burstPoints.push(
        new Phaser.Geom.Point(Math.cos(angle) * radius, Math.sin(angle) * radius + 4),
      );
    }
    dome.fillStyle(0xffffff, 0.85);
    dome.fillPoints(burstPoints, true);
    this.buttonDome.add(dome);

    this.add
      .rectangle(640, 608, 380, 210, 0xffffff, 0.001)
      .setDepth(210)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.handleButtonPress());
  }

  private createBulbs(): void {
    const layer = this.add.container(0, 0).setDepth(300);
    const graphics = this.add.graphics();
    graphics.fillStyle(0x50617d, 0.08);
    graphics.fillRoundedRect(477, 117, 340, 44, 22);
    graphics.fillStyle(0xffffff, 0.95);
    graphics.fillRoundedRect(473, 112, 348, 46, 23);
    graphics.lineStyle(4, 0xf3c775, 0.95);
    graphics.strokeRoundedRect(473, 112, 348, 46, 23);
    layer.add(graphics);

    const spacing = 52;
    const centerY = 135;
    const count = SMASH_TOWERS.length;
    for (let index = 0; index < count; index += 1) {
      const x = 640 + (index - (count - 1) / 2) * spacing;
      const halo = this.add.circle(x, centerY, 17, 0xffd93d, 0);
      this.bulbHalos.push(halo);
      layer.add(halo);
    }
    for (let index = 0; index < count; index += 1) {
      const x = 640 + (index - (count - 1) / 2) * spacing;
      const socket = this.add
        .circle(x, centerY + 2, 14, 0xcbd5e1, 0.45)
        .setStrokeStyle(2, 0xe2e8f0, 0.8);
      layer.add(socket);
      const bulb = this.add
        .circle(x, centerY, 10, 0xdbe3ee, 1)
        .setStrokeStyle(3, 0xa9b8c9, 1);
      this.bulbs.push(bulb);
      layer.add(bulb);
    }
  }

  private createBanner(): void {
    this.banner = this.add.container(640, 186).setDepth(400).setVisible(false);
    this.bannerGraphics = this.add.graphics();
    this.bannerEmoji = this.add.text(-128, 0, '', { fontSize: '28px' }).setOrigin(0.5);
    this.bannerTitle = this.add
      .text(-94, 0, '', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0, 0.5);
    this.banner.add([this.bannerGraphics, this.bannerEmoji, this.bannerTitle]);
  }

  private showBanner(theme: SmashTowerTheme): void {
    this.hideBanner();
    this.bannerGraphics.clear();
    this.bannerGraphics.fillStyle(0x50617d, 0.1);
    this.bannerGraphics.fillRoundedRect(-166, -20, 340, 46, 23);
    this.bannerGraphics.fillStyle(0xffffff, 0.97);
    this.bannerGraphics.fillRoundedRect(-168, -24, 344, 46, 23);
    this.bannerGraphics.lineStyle(5, theme.accent, 0.8);
    this.bannerGraphics.strokeRoundedRect(-168, -24, 344, 46, 23);
    this.bannerEmoji.setText(theme.emoji);
    this.bannerTitle.setText(theme.title);
    this.banner.setVisible(true).setAlpha(0).setScale(0.84);
    this.bannerTween = this.tweens.add({
      targets: this.banner,
      alpha: 1,
      scaleX: 1,
      scaleY: 1,
      duration: 200,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.bannerTween = this.tweens.add({
          targets: this.banner,
          alpha: 0,
          duration: 280,
          delay: 520,
          onComplete: () => {
            this.banner.setVisible(false);
            this.bannerTween = null;
          },
        });
      },
    });
  }

  private hideBanner(): void {
    if (this.bannerTween) {
      this.bannerTween.stop();
      this.bannerTween = null;
    }
    this.banner?.setVisible(false);
  }

  private startButtonAttention(): void {
    if (this.rewardOpen || this.phase !== 'ready') {
      return;
    }
    this.stopButtonAttention();
    this.buttonRings.forEach((ring, index) => {
      ring.setVisible(true).setScale(1).setAlpha(0.3);
      const tween = this.tweens.add({
        targets: ring,
        scaleX: 1.18,
        scaleY: 1.18,
        alpha: { from: index === 0 ? 0.55 : 0.28, to: 0.08 },
        duration: 780,
        delay: index * 380,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.buttonRingTweens.push(tween);
    });
  }

  private stopButtonAttention(): void {
    this.buttonRingTweens.forEach((tween) => tween.stop());
    this.buttonRingTweens = [];
    this.buttonRings.forEach((ring) => {
      ring.setVisible(false).setScale(1).setAlpha(0);
    });
  }

  private animateButtonPress(): void {
    this.tweens.killTweensOf(this.buttonDome);
    this.buttonDome.setScale(1).setY(580);
    this.tweens.add({
      targets: this.buttonDome,
      scaleX: 1.05,
      scaleY: 0.86,
      y: 588,
      duration: 65,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  private hopAudience(): void {
    this.tweens.killTweensOf(this.terriRoot);
    this.terriRoot.setY(596).setAngle(0);
    this.tweens.add({
      targets: this.terriRoot,
      y: 562,
      angle: -4,
      duration: 140,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
    this.tweens.killTweensOf(this.pandaRoot);
    this.pandaRoot.setY(574).setAngle(0);
    this.tweens.add({
      targets: this.pandaRoot,
      y: 544,
      angle: 4,
      duration: 140,
      delay: 50,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  private handleButtonPress(): void {
    if (this.rewardOpen) {
      return;
    }
    this.animateButtonPress();
    if (this.phase !== 'ready') {
      WebAudioBus.boing(0.5);
      this.spawnUiSparkles(640, 512, 4);
      return;
    }
    AudioManager.sfx('pop');
    WebAudioBus.boing(0.55);
    this.spawnUiSparkles(640, 512, 6);
    this.hopAudience();
    this.startSmash();
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.phase !== 'ready') {
      this.swipeStart = null;
      return;
    }
    const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    if (point.x >= 210 && point.x <= 1070 && point.y >= 168 && point.y <= 462) {
      this.swipeStart = { pointerId: pointer.id, x: point.x, y: point.y };
    } else {
      this.swipeStart = null;
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    const start = this.swipeStart;
    if (!start || start.pointerId !== pointer.id || this.phase !== 'ready') {
      return;
    }
    const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const dx = point.x - start.x;
    const dy = point.y - start.y;
    if (Math.abs(dx) > 78 && Math.abs(dx) > Math.abs(dy)) {
      this.swipeStart = null;
      this.hopAudience();
      this.startSmash(undefined, true);
    }
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    if (this.swipeStart?.pointerId === pointer.id) {
      this.swipeStart = null;
    }
  }

  private chooseNextTower(): number {
    const total = SMASH_TOWERS.length;
    const unseen: number[] = [];
    for (let index = 0; index < total; index += 1) {
      if (!this.discovered.has(index) && index !== this.currentThemeIndex) {
        unseen.push(index);
      }
    }
    let pool: number[];
    if (unseen.length > 0 && (this.buildCount < 3 || Math.random() < 0.65)) {
      pool = unseen;
    } else {
      pool = [];
      for (let index = 0; index < total; index += 1) {
        if (index !== this.currentThemeIndex) {
          pool.push(index);
        }
      }
      if (pool.length === 0) {
        pool = [0];
      }
    }
    return pool[Math.floor(Math.random() * pool.length)] ?? 0;
  }

  private buildNextTower(forcedIndex?: number): void {
    const index =
      forcedIndex !== undefined
        ? Phaser.Math.Clamp(forcedIndex, 0, SMASH_TOWERS.length - 1)
        : this.chooseNextTower();
    const theme = SMASH_TOWERS[index];
    if (!theme) {
      return;
    }
    this.clearSmash();
    this.currentThemeIndex = index;
    this.currentTheme = theme;
    this.buildCount += 1;

    let currentTop = TOWER_BOTTOM;
    const gap = 4;
    theme.rows.forEach((row, rowIndex) => {
      const items = row.map((key) => ({
        key,
        ...(PIECE_DIMENSIONS[key] ?? { width: 54, height: 48 }),
      }));
      const rowWidth =
        items.reduce((sum, item) => sum + item.width, 0) +
        gap * Math.max(0, items.length - 1);
      let cursor = 640 - rowWidth / 2;
      const rowHeight = Math.max(...items.map((item) => item.height));
      items.forEach((item) => {
        const x = cursor + item.width / 2;
        const y = currentTop - rowHeight / 2;
        const piece = this.matter.add
          .image(x, y, item.key, undefined, {
            friction: 0.86,
            frictionStatic: 1,
            restitution:
              theme.id === 'jelly' || theme.id === 'ducks' || theme.id === 'animals'
                ? 0.32
                : 0.1,
          })
          .setDepth(40);
        // Matter only remembers the dynamic mass/inertia when a body is
        // switched to static after creation, so make it dynamic first and then
        // freeze it. That lets the smash switch it back without losing mass.
        piece.setStatic(true);
        piece.setAlpha(0);
        this.smashTween({
          targets: piece,
          alpha: 1,
          duration: 220,
          delay: rowIndex * 28,
          ease: 'Quad.easeOut',
        });
        piece.setInteractive({ useHandCursor: true });
        piece.on('pointerdown', () => this.handlePieceTap(piece));
        this.pieces.push(piece);
        cursor += item.width + gap;
      });
      currentTop -= rowHeight - 2;
    });

    this.phase = 'ready';
    this.showBanner(theme);
    this.startButtonAttention();
  }

  private clearSmash(): void {
    this.smashToken += 1;
    this.swipeStart = null;
    this.timers.forEach((timer) => timer.remove(false));
    this.timers = [];
    if (this.smashTargets.size > 0) {
      this.tweens.killTweensOf(Array.from(this.smashTargets));
      this.smashTargets.clear();
    }
    this.pieces.forEach((piece) => {
      if (piece.active) {
        this.tweens.killTweensOf(piece);
        piece.removeAllListeners();
        piece.destroy();
      }
    });
    this.pieces = [];
    if (this.breakerLayer) {
      this.tweens.killTweensOf(this.breakerLayer.list);
      this.breakerLayer.removeAll(true);
    }
    if (this.fxLayer) {
      this.tweens.killTweensOf(this.fxLayer.list);
      this.fxLayer.removeAll(true);
    }
    this.hideBanner();
    this.stopButtonAttention();
    this.phase = 'idle';
  }

  private smashTween(config: Phaser.Types.Tweens.TweenBuilderConfig): Phaser.Tweens.Tween {
    const rawTargets = config.targets;
    const targets = Array.isArray(rawTargets) ? rawTargets : [rawTargets];
    targets.forEach((target) => {
      if (target && typeof target === 'object') {
        this.smashTargets.add(target as object);
      }
    });
    return this.tweens.add(config);
  }

  private later(delay: number, callback: () => void): void {
    const token = this.smashToken;
    const timer = this.time.delayedCall(delay, () => {
      this.timers = this.timers.filter((item) => item !== timer);
      if (token !== this.smashToken) {
        return;
      }
      callback();
    });
    this.timers.push(timer);
  }

  private chooseBreaker(): number {
    const pool: number[] = [];
    for (let index = 0; index < SMASH_BREAKERS.length; index += 1) {
      if (index !== this.lastBreakerIndex) {
        pool.push(index);
      }
    }
    if (pool.length === 0) {
      pool.push(0);
    }
    return pool[Math.floor(Math.random() * pool.length)] ?? 0;
  }

  private startSmash(forcedBreakerIndex?: number, fromSwipe = false): void {
    if (this.phase !== 'ready') {
      return;
    }
    const index =
      forcedBreakerIndex !== undefined
        ? Phaser.Math.Clamp(forcedBreakerIndex, 0, SMASH_BREAKERS.length - 1)
        : this.chooseBreaker();
    const breaker = SMASH_BREAKERS[index];
    if (!breaker) {
      return;
    }
    this.lastBreakerIndex = index;
    this.phase = 'smashing';
    this.hideBanner();
    this.stopButtonAttention();
    this.swipeStart = null;
    if (fromSwipe) {
      AudioManager.sfx('whoosh');
    }
    this.spawnBreaker(breaker);
  }

  private spawnBreaker(breaker: SmashBreakerDef): void {
    switch (breaker.id) {
      case 'wrecking': {
        const root = createWreckingBallArt(this);
        root.setPosition(520, -46).setRotation(-0.86);
        this.breakerLayer.add(root);
        AudioManager.sfx('whoosh');
        this.smashTween({
          targets: root,
          rotation: -0.25,
          duration: 380,
          ease: 'Quad.easeIn',
          onComplete: () => {
            this.smashTween({
              targets: root,
              rotation: -0.52,
              duration: 300,
              delay: 120,
              ease: 'Back.easeOut',
            });
          },
        });
        this.later(380, () => this.performImpact(640, 326, -0.9, breaker));
        break;
      }
      case 'elephant': {
        const root = createElephantFootArt(this);
        root.setPosition(744, -180);
        this.breakerLayer.add(root);
        AudioManager.sfx('whoosh');
        this.smashTween({
          targets: root,
          y: 326,
          duration: 360,
          ease: 'Quad.easeIn',
          onComplete: () => {
            this.smashTween({
              targets: root,
              y: -220,
              duration: 280,
              delay: 190,
              ease: 'Quad.easeIn',
            });
          },
        });
        this.later(360, () => this.performImpact(740, 336, Phaser.Math.RND.pick([-0.35, 0.35]), breaker));
        break;
      }
      case 'catpaw': {
        const root = createCatPawArt(this);
        root.setPosition(-170, 340).setScale(0.95);
        this.breakerLayer.add(root);
        AudioManager.sfx('whoosh');
        this.smashTween({
          targets: root,
          x: 612,
          y: 330,
          duration: 310,
          ease: 'Back.easeOut',
          onComplete: () => {
            this.smashTween({
              targets: root,
              x: -210,
              y: 360,
              angle: -8,
              duration: 260,
              delay: 170,
              ease: 'Quad.easeIn',
            });
          },
        });
        this.later(310, () => this.performImpact(720, 332, 1, breaker));
        break;
      }
      case 'dinotail': {
        const root = createDinoTailArt(this);
        root.setPosition(1220, 344).setAngle(10);
        this.breakerLayer.add(root);
        AudioManager.sfx('whoosh');
        this.smashTween({
          targets: root,
          x: 782,
          y: 350,
          angle: -12,
          duration: 360,
          ease: 'Quad.easeIn',
          onComplete: () => {
            this.smashTween({
              targets: root,
              x: 730,
              angle: -20,
              duration: 170,
              ease: 'Quad.easeOut',
              onComplete: () => {
                this.smashTween({
                  targets: root,
                  x: 1240,
                  angle: 14,
                  duration: 300,
                  delay: 80,
                  ease: 'Quad.easeIn',
                });
              },
            });
          },
        });
        this.later(360, () => this.performImpact(740, 348, -1, breaker));
        break;
      }
      case 'bowling': {
        const root = createBowlingBallArt(this);
        root.setPosition(-90, 426);
        this.breakerLayer.add(root);
        WebAudioBus.roll(0.85);
        this.smashTween({
          targets: root,
          x: 696,
          angle: 540,
          duration: 520,
          ease: 'Quad.easeIn',
          onComplete: () => {
            this.smashTween({
              targets: root,
              x: 860,
              y: 260,
              angle: 760,
              duration: 330,
              ease: 'Quad.easeOut',
            });
          },
        });
        this.later(520, () => this.performImpact(700, 398, 1, breaker));
        break;
      }
    }
  }

  private performImpact(
    impactX: number,
    impactY: number,
    dirX: number,
    breaker: SmashBreakerDef,
  ): void {
    if (this.phase !== 'smashing') {
      return;
    }
    this.phase = 'falling';

    const strength = breaker.id === 'elephant' ? 1.25 : breaker.id === 'wrecking' ? 1.05 : 1;
    AudioManager.sfx('bump');
    WebAudioBus.smash(breaker.id === 'elephant' ? 1.15 : 0.95);
    this.cameras.main.shake(breaker.id === 'elephant' ? 320 : 240, 0.008);
    this.spawnBurst(impactX, impactY, PARTICLE_COLORS, 16, 120, 8);
    this.spawnSmokePuffs(impactX, impactY, 6, 0xffffff, 1.3);
    this.spawnImpactText();

    this.pieces.forEach((piece) => {
      if (!piece.active) {
        return;
      }
      piece.setStatic(false);
      piece.setAwake();
      const dx = piece.x - impactX;
      const dy = piece.y - impactY;
      const vx =
        dirX * Phaser.Math.Between(3, 6) * strength +
        dx * 0.05 +
        Phaser.Math.FloatBetween(-2.2, 2.2);
      const vy =
        Phaser.Math.Between(-6, -2) * strength +
        dy * 0.018 +
        (piece.y < 300 ? -1.4 : 0);
      piece.setVelocity(vx, vy);
      piece.setAngularVelocity(Phaser.Math.FloatBetween(-0.12, 0.12));
    });

    const themeIndex = this.currentThemeIndex;
    if (themeIndex >= 0 && !this.discovered.has(themeIndex)) {
      this.discovered.add(themeIndex);
      this.lightBulb(themeIndex);
      if (
        this.discovered.size === SMASH_TOWERS.length &&
        !this.milestoneHandled
      ) {
        this.milestoneHandled = true;
        this.pendingReward = true;
      }
    }

    this.later(1900, () => this.finishSmash());
  }

  private finishSmash(): void {
    if (this.phase !== 'falling') {
      return;
    }
    if (this.pendingReward) {
      this.pendingReward = false;
      const reward = completeGame('smash-king');
      if (reward.isNew) {
        this.phase = 'reward';
        this.showRewardOverlay();
        return;
      }
      AudioManager.sfx('happy');
      this.spawnUiSparkles(640, 512, 8);
    }
    this.buildNextTower();
  }

  private handleMatterCollision(): void {
    if (this.phase !== 'falling') {
      return;
    }
    const now = this.time.now;
    if (now - this.lastCollisionAt < 130) {
      return;
    }
    this.lastCollisionAt = now;
    if (this.currentTheme.collision === 'jelly') {
      WebAudioBus.jelly(0.35);
    } else if (this.currentTheme.collision === 'squeak') {
      WebAudioBus.squeak(0.3);
    } else {
      WebAudioBus.clatter(0.35);
    }
  }

  private handlePieceTap(piece: Phaser.Physics.Matter.Image): void {
    if (this.phase !== 'falling' || !piece.active || piece.getData('popped')) {
      return;
    }
    piece.setData('popped', true);
    AudioManager.sfx('pop');
    this.spawnBurst(piece.x, piece.y, PARTICLE_COLORS, 6, 55, 6);
    this.smashTween({
      targets: piece,
      alpha: 0,
      duration: 90,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (piece.active) {
          piece.destroy();
        }
        this.pieces = this.pieces.filter((item) => item !== piece);
      },
    });
  }

  private lightBulb(index: number): void {
    const bulb = this.bulbs[index];
    const halo = this.bulbHalos[index];
    if (!bulb || !halo) {
      return;
    }
    bulb.setFillStyle(0xffd93d, 1).setStrokeStyle(3, 0xf59e0b, 1);
    halo.setAlpha(0.55);
    this.smashTween({
      targets: bulb,
      scaleX: 1.4,
      scaleY: 1.4,
      duration: 150,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => bulb.setScale(1),
    });
    const noteIndex = Phaser.Math.Clamp(this.discovered.size - 1, 0, 7);
    this.later(90, () => WebAudioBus.note(noteIndex, 0.45));
  }

  private spawnBurst(
    x: number,
    y: number,
    colors: number[],
    count = 8,
    radius = 70,
    sizeMax = 24,
  ): void {
    for (let index = 0; index < count; index += 1) {
      const angle = (index / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.5;
      const distance = radius * Phaser.Math.FloatBetween(0.55, 1.1);
      const star = this.add
        .image(x, y, 'star')
        .setDisplaySize(
          Phaser.Math.Between(Math.max(10, sizeMax - 10), sizeMax),
          Phaser.Math.Between(Math.max(10, sizeMax - 10), sizeMax),
        )
        .setTint(colors[index % colors.length] ?? 0xffd93d);
      const baseX = star.scaleX;
      const baseY = star.scaleY;
      star.setScale(baseX * 0.2, baseY * 0.2);
      this.fxLayer.add(star);
      this.smashTween({
        targets: star,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance,
        scaleX: baseX,
        scaleY: baseY,
        alpha: 0,
        angle: Phaser.Math.Between(-180, 180),
        duration: Phaser.Math.Between(380, 580),
        ease: 'Quad.easeOut',
        onComplete: () => star.destroy(),
      });
    }
  }

  private spawnSmokePuffs(
    x: number,
    y: number,
    count = 4,
    tint = 0xffffff,
    scale = 1,
  ): void {
    for (let index = 0; index < count; index += 1) {
      const size = Phaser.Math.Between(34, 56) * scale;
      const puff = this.add
        .image(
          x + Phaser.Math.Between(-22, 22),
          y + Phaser.Math.Between(-16, 16),
          'smoke',
        )
        .setDisplaySize(size, size)
        .setTint(tint)
        .setAlpha(0.85);
      const base = puff.scaleX;
      puff.setScale(base * 0.45);
      this.fxLayer.add(puff);
      this.smashTween({
        targets: puff,
        x: puff.x + Phaser.Math.Between(-54, 54),
        y: puff.y - Phaser.Math.Between(18, 56),
        scaleX: base * 1.3,
        scaleY: base * 1.3,
        alpha: 0,
        duration: Phaser.Math.Between(420, 680),
        delay: index * 35,
        ease: 'Quad.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }

  private spawnImpactText(): void {
    const text = this.add
      .text(640, 248, '와르르!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '58px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#ea580c',
        strokeThickness: 12,
      })
      .setOrigin(0.5)
      .setAngle(-7)
      .setScale(0.4);
    this.fxLayer.add(text);
    this.smashTween({
      targets: text,
      scaleX: 1,
      scaleY: 1,
      duration: 240,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.smashTween({
          targets: text,
          alpha: 0,
          y: 214,
          duration: 320,
          delay: 480,
          ease: 'Quad.easeOut',
          onComplete: () => text.destroy(),
        });
      },
    });
  }

  private spawnUiSparkles(x: number, y: number, count = 6): void {
    for (let index = 0; index < count; index += 1) {
      const angle = (index / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.4;
      const distance = Phaser.Math.Between(36, 72);
      const star = this.add
        .image(x, y, 'star')
        .setDisplaySize(Phaser.Math.Between(14, 22), Phaser.Math.Between(14, 22))
        .setTint(PARTICLE_COLORS[index % PARTICLE_COLORS.length] ?? 0xffd93d);
      const baseX = star.scaleX;
      const baseY = star.scaleY;
      star.setScale(baseX * 0.25, baseY * 0.25);
      this.uiFxLayer.add(star);
      this.uiFxTargets.add(star);
      this.tweens.add({
        targets: star,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance - 12,
        scaleX: baseX,
        scaleY: baseY,
        alpha: 0,
        angle: Phaser.Math.Between(-180, 180),
        duration: Phaser.Math.Between(380, 520),
        ease: 'Quad.easeOut',
        onComplete: () => {
          this.uiFxTargets.delete(star);
          star.destroy();
        },
      });
    }
  }

  private showRewardOverlay(): void {
    if (this.rewardOpen) {
      return;
    }
    this.rewardOpen = true;
    this.stopButtonAttention();

    const overlay = this.add.container(0, 0).setDepth(1500);
    const dim = this.add
      .rectangle(640, 360, VIEW.width + 240, VIEW.height + 240, 0x0f172a, 0.42)
      .setInteractive();
    const card = this.add.container(640, 360);

    const graphics = this.add.graphics();
    drawToyPanel(graphics, -330, -228, 660, 456, 40, 0xfffaf0);
    graphics.lineStyle(6, 0xf97316, 0.75);
    graphics.strokeRoundedRect(-314, -212, 628, 424, 30);

    const title = this.add
      .text(0, -168, '🎉 와르르 대장!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '42px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0.5);

    const stickerBg = this.add.graphics();
    stickerBg.fillStyle(0xffe4c4, 1);
    stickerBg.fillCircle(0, -82, 66);
    stickerBg.lineStyle(6, 0xf97316, 0.95);
    stickerBg.strokeCircle(0, -82, 66);
    stickerBg.fillStyle(0xffffff, 0.45);
    stickerBg.fillCircle(-18, -102, 20);

    const icon = this.add.image(0, -82, 'icon-smash').setDisplaySize(94, 94);
    const label = this.add
      .text(0, -4, '와르르 대장 스티커를 받았어요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#b45309',
      })
      .setOrigin(0.5);
    const message = this.add
      .text(0, 30, '6가지 탑을 모두 무너뜨렸어요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '21px',
        color: '#475569',
      })
      .setOrigin(0.5);

    const continueButton = new Button(
      this,
      -118,
      128,
      280,
      68,
      '계속 놀기',
      () => this.closeRewardOverlay(true),
      {
        fill: 0xa9e3bd,
        hoverFill: 0xcdf2d8,
        textColor: '#14532d',
        fontSize: 25,
        strokeColor: 0x6fae86,
        strokeWidth: 3,
        radius: 22,
      },
    );
    const homeButton = new Button(
      this,
      152,
      128,
      200,
      68,
      '집에 가기',
      () => this.goHome(),
      {
        fill: 0xbfdbfe,
        hoverFill: 0xdbeafe,
        textColor: '#1e3a8a',
        fontSize: 23,
        strokeColor: 0x93c5fd,
        strokeWidth: 3,
        radius: 22,
      },
    );

    card.add([
      graphics,
      title,
      stickerBg,
      icon,
      label,
      message,
      continueButton,
      homeButton,
    ]);
    overlay.add([dim, card]);
    this.rewardOverlay = overlay;

    const fx = this.add.container(0, 0).setDepth(1550);
    this.rewardFxLayer = fx;
    const keys = ['star', 'heart', 'spark'] as const;
    for (let index = 0; index < 24; index += 1) {
      const piece = this.add
        .image(
          640 + Phaser.Math.Between(-300, 300),
          360 + Phaser.Math.Between(-210, 210),
          keys[index % keys.length],
        )
        .setDisplaySize(Phaser.Math.Between(18, 34), Phaser.Math.Between(18, 34))
        .setTint(PARTICLE_COLORS[index % PARTICLE_COLORS.length] ?? 0xffd93d)
        .setAlpha(0.95)
        .setScale(0.2);
      fx.add(piece);
      this.tweens.add({
        targets: piece,
        x: piece.x + Phaser.Math.Between(-80, 80),
        y: piece.y + Phaser.Math.Between(-80, 80),
        scaleX: 1,
        scaleY: 1,
        angle: Phaser.Math.Between(-220, 220),
        alpha: 0,
        duration: Phaser.Math.Between(700, 1300),
        ease: 'Quad.easeOut',
        onComplete: () => piece.destroy(),
      });
    }
    AudioManager.sfx('success');
  }

  private closeRewardOverlay(continuePlaying: boolean): void {
    if (this.rewardFxLayer) {
      this.tweens.killTweensOf(this.rewardFxLayer.list);
      this.rewardFxLayer.destroy(true);
      this.rewardFxLayer = null;
    }
    if (this.rewardOverlay) {
      this.rewardOverlay.destroy(true);
      this.rewardOverlay = null;
    }
    this.rewardOpen = false;
    if (continuePlaying) {
      this.buildNextTower();
    }
  }

  private cleanupOnShutdown(): void {
    this.matterWorld?.off('collisionstart', this.onCollision);
    this.matterWorld = null;
    this.input.off('pointerdown', this.handlePointerDown, this);
    this.input.off('pointermove', this.handlePointerMove, this);
    this.input.off('pointerup', this.handlePointerUp, this);
    this.input.off('pointerupoutside', this.handlePointerUp, this);

    this.timers.forEach((timer) => timer.remove(false));
    this.timers = [];
    if (this.smashTargets.size > 0) {
      this.tweens.killTweensOf(Array.from(this.smashTargets));
      this.smashTargets.clear();
    }
    if (this.uiFxTargets.size > 0) {
      this.tweens.killTweensOf(Array.from(this.uiFxTargets));
      this.uiFxTargets.clear();
    }
    this.ambientTweens.forEach((tween) => tween.stop());
    this.ambientTweens = [];
    this.stopButtonAttention();
    if (this.bannerTween) {
      this.bannerTween.stop();
      this.bannerTween = null;
    }
    this.pieces.forEach((piece) => {
      if (piece.active) {
        this.tweens.killTweensOf(piece);
        piece.removeAllListeners();
      }
    });
    this.pieces = [];
    if (this.breakerLayer) {
      this.tweens.killTweensOf(this.breakerLayer.list);
      this.breakerLayer.removeAll(true);
    }
    if (this.fxLayer) {
      this.tweens.killTweensOf(this.fxLayer.list);
      this.fxLayer.removeAll(true);
    }
    if (this.rewardFxLayer) {
      this.tweens.killTweensOf(this.rewardFxLayer.list);
    }
    this.rewardOverlay?.destroy(true);
    this.rewardFxLayer?.destroy(true);
    this.rewardOverlay = null;
    this.rewardFxLayer = null;
    this.uiFxLayer?.removeAll(true);
  }
}
