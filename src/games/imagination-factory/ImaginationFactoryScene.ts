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
import { FACTORY_EVENTS, type FactoryEventDefinition } from './factoryEvents';
import {
  CONFETTI_COLORS,
  createGear,
  drawFactoryBackdrop,
  ensureFactoryTextures,
} from './factoryArt';

type BurstPiece = Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle;

export class ImaginationFactoryScene extends BaseGameScene {
  private eventLayer!: Phaser.GameObjects.Container;
  private uiFxLayer!: Phaser.GameObjects.Container;
  private buttonDome!: Phaser.GameObjects.Container;
  private buttonRings: Phaser.GameObjects.Arc[] = [];
  private buttonRingTweens: Phaser.Tweens.Tween[] = [];
  private terriRoot!: Phaser.GameObjects.Container;
  private teddyRoot!: Phaser.GameObjects.Container;
  private bulbs: Phaser.GameObjects.Arc[] = [];
  private bulbHalos: Phaser.GameObjects.Arc[] = [];
  private eventBanner!: Phaser.GameObjects.Container;
  private bannerGraphics!: Phaser.GameObjects.Graphics;
  private bannerEmoji!: Phaser.GameObjects.Text;
  private bannerTitle!: Phaser.GameObjects.Text;
  private bannerTween: Phaser.Tweens.Tween | null = null;
  private ambientTweens: Phaser.Tweens.Tween[] = [];
  private eventTimers: Phaser.Time.TimerEvent[] = [];
  private eventTweenTargets = new Set<object>();
  private uiFxTargets = new Set<Phaser.GameObjects.Image>();
  private rewardOverlay: Phaser.GameObjects.Container | null = null;
  private rewardFxLayer: Phaser.GameObjects.Container | null = null;
  private eventToken = 0;
  private discovered = new Set<number>();
  private pickCount = 0;
  private lastEventIndex = -1;
  private isEventPlaying = false;
  private milestoneHandled = false;
  private pendingReward = false;
  private rewardOpen = false;

  constructor() {
    super(SCENE_KEYS.IMAGINATION_FACTORY);
  }

  create(): void {
    AudioManager.playMusic('bumper');
    applyViewportCamera(this);
    setBackdrop(this, 0xfff3d6, 0xffe1cf);

    this.resetState();
    ensureFactoryTextures(this);
    drawFactoryBackdrop(this);
    this.createGears();

    this.eventLayer = this.add.container(0, 0).setDepth(60);
    this.uiFxLayer = this.add.container(0, 0).setDepth(220);

    this.createAudience();
    this.createButton();
    this.createBulbs();
    this.createBanner();
    this.setupCommonUi('상상공장');
    WebAudioBus.resume();
    this.startButtonAttention();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanupOnShutdown());
  }

  private resetState(): void {
    this.buttonRings = [];
    this.buttonRingTweens = [];
    this.bulbs = [];
    this.bulbHalos = [];
    this.bannerTween = null;
    this.ambientTweens = [];
    this.eventTimers = [];
    this.eventTweenTargets.clear();
    this.uiFxTargets.clear();
    this.rewardOverlay = null;
    this.rewardFxLayer = null;
    this.eventToken = 0;
    this.discovered = new Set<number>();
    this.pickCount = 0;
    this.lastEventIndex = -1;
    this.isEventPlaying = false;
    this.milestoneHandled = false;
    this.pendingReward = false;
    this.rewardOpen = false;
  }

  private createGears(): void {
    const leftGear = createGear(this, 132, 172, 40, 0xf6c453, 0xfff8ee);
    const rightGear = createGear(this, 1150, 172, 36, 0xf9a8d4, 0xfff8ee);
    leftGear.setDepth(5);
    rightGear.setDepth(5);
    this.ambientTweens.push(
      this.tweens.add({
        targets: leftGear,
        angle: 360,
        duration: 14000,
        repeat: -1,
        ease: 'Linear',
      }),
      this.tweens.add({
        targets: rightGear,
        angle: -360,
        duration: 11000,
        repeat: -1,
        ease: 'Linear',
      }),
    );
  }

  private createAudience(): void {
    this.terriRoot = this.add.container(126, 594).setDepth(35);
    const terri = this.add.image(0, 0, 'character-terri').setDisplaySize(164, 164);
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

    // Teddy sits on a little toy crate at the right edge.
    const crate = this.add.graphics().setDepth(34);
    const crateX = 1094;
    const crateY = 618;
    crate.fillStyle(0x50617d, 0.13);
    crate.fillEllipse(crateX + 62, crateY + 66, 128, 22);
    crate.fillStyle(0xd8b48b, 1);
    crate.fillRoundedRect(crateX, crateY, 124, 64, 16);
    crate.fillStyle(0xe8cba8, 1);
    crate.fillRoundedRect(crateX + 6, crateY + 5, 112, 22, 11);
    crate.lineStyle(4, 0xb98e63, 0.75);
    crate.strokeRoundedRect(crateX, crateY, 124, 64, 16);
    crate.fillStyle(0xb98e63, 0.65);
    crate.fillCircle(crateX + 18, crateY + 18, 5);
    crate.fillCircle(crateX + 106, crateY + 18, 5);

    this.teddyRoot = this.add.container(1156, 580).setDepth(36);
    const teddy = this.add.image(0, 0, 'teddy-bear').setDisplaySize(102, 102);
    this.teddyRoot.add(teddy);
    this.ambientTweens.push(
      this.tweens.add({
        targets: teddy,
        y: -4,
        duration: 1250,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
        delay: 350,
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
      .text(640, 687, '눌러요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '22px',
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
    graphics.fillRoundedRect(430, 117, 420, 44, 22);
    graphics.fillStyle(0xffffff, 0.95);
    graphics.fillRoundedRect(426, 112, 428, 46, 23);
    graphics.lineStyle(4, 0xf3c775, 0.95);
    graphics.strokeRoundedRect(426, 112, 428, 46, 23);
    layer.add(graphics);

    const spacing = 46;
    const centerY = 135;
    for (let index = 0; index < FACTORY_EVENTS.length; index += 1) {
      const x = 640 + (index - (FACTORY_EVENTS.length - 1) / 2) * spacing;
      const halo = this.add.circle(x, centerY, 17, 0xffd93d, 0);
      this.bulbHalos.push(halo);
      layer.add(halo);
    }
    for (let index = 0; index < FACTORY_EVENTS.length; index += 1) {
      const x = 640 + (index - (FACTORY_EVENTS.length - 1) / 2) * spacing;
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
    this.eventBanner = this.add.container(640, 186).setDepth(400).setVisible(false);
    this.bannerGraphics = this.add.graphics();
    this.bannerEmoji = this.add
      .text(-180, 0, '', { fontSize: '30px' })
      .setOrigin(0.5);
    this.bannerTitle = this.add
      .text(-144, 0, '', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '27px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0, 0.5);
    this.eventBanner.add([
      this.bannerGraphics,
      this.bannerEmoji,
      this.bannerTitle,
    ]);
  }

  private startButtonAttention(): void {
    if (this.rewardOpen || this.isEventPlaying) {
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

  private handleButtonPress(): void {
    if (this.rewardOpen) {
      return;
    }
    this.animateButtonPress();
    if (this.isEventPlaying) {
      WebAudioBus.boing(0.5);
      this.spawnUiSparkles(640, 512, 4);
      return;
    }
    AudioManager.sfx('pop');
    WebAudioBus.boing(0.55);
    this.spawnUiSparkles(640, 512, 6);
    this.hopAudience();
    this.startNextEvent();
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
    this.terriRoot.setY(594).setAngle(0);
    this.tweens.add({
      targets: this.terriRoot,
      y: 562,
      angle: -4,
      duration: 135,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
    this.tweens.killTweensOf(this.teddyRoot);
    this.teddyRoot.setY(580).setAngle(0);
    this.tweens.add({
      targets: this.teddyRoot,
      y: 552,
      angle: 4,
      duration: 135,
      delay: 55,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  private chooseEventIndex(): number {
    const total = FACTORY_EVENTS.length;
    const unseen: number[] = [];
    for (let index = 0; index < total; index += 1) {
      if (!this.discovered.has(index)) {
        unseen.push(index);
      }
    }

    let pool: number[];
    if (unseen.length > 0 && (this.pickCount < 3 || Math.random() < 0.65)) {
      pool = unseen.filter((index) => index !== this.lastEventIndex);
      if (pool.length === 0) {
        pool = unseen;
      }
    } else {
      pool = [];
      for (let index = 0; index < total; index += 1) {
        if (index !== this.lastEventIndex) {
          pool.push(index);
        }
      }
      if (pool.length === 0) {
        pool = [0];
      }
    }
    return pool[Math.floor(Math.random() * pool.length)] ?? 0;
  }

  private startNextEvent(forcedIndex?: number): void {
    const index =
      forcedIndex !== undefined
        ? Phaser.Math.Clamp(forcedIndex, 0, FACTORY_EVENTS.length - 1)
        : this.chooseEventIndex();
    const definition = FACTORY_EVENTS[index];
    if (!definition) {
      return;
    }

    this.clearActiveEvent();
    this.stopButtonAttention();
    this.isEventPlaying = true;
    const token = this.eventToken;
    this.lastEventIndex = index;
    this.pickCount += 1;

    if (!this.discovered.has(index)) {
      this.discovered.add(index);
      this.lightBulb(index);
      if (this.discovered.size === FACTORY_EVENTS.length && !this.milestoneHandled) {
        this.milestoneHandled = true;
        this.pendingReward = true;
      }
    }

    this.showEventBanner(definition);
    definition.run(this);
    this.eventLater(definition.duration, () => {
      if (token !== this.eventToken) {
        return;
      }
      this.finishEventMainPhase();
    });
  }

  private finishEventMainPhase(): void {
    if (!this.isEventPlaying) {
      return;
    }
    this.isEventPlaying = false;
    if (this.pendingReward) {
      this.pendingReward = false;
      const reward = completeGame('imagination-factory');
      if (reward.isNew) {
        this.showRewardOverlay();
        return;
      }
      AudioManager.sfx('happy');
      this.spawnUiSparkles(640, 512, 10);
    }
    this.startButtonAttention();
  }

  private lightBulb(index: number): void {
    const bulb = this.bulbs[index];
    const halo = this.bulbHalos[index];
    if (!bulb || !halo) {
      return;
    }
    bulb.setFillStyle(0xffd93d, 1).setStrokeStyle(3, 0xf59e0b, 1);
    halo.setAlpha(0.55);
    this.tweens.add({
      targets: bulb,
      scaleX: 1.4,
      scaleY: 1.4,
      duration: 150,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => bulb.setScale(1),
    });
    const noteIndex = Phaser.Math.Clamp(this.discovered.size - 1, 0, 7);
    this.eventLater(90, () => WebAudioBus.note(noteIndex, 0.45));
  }

  private showEventBanner(definition: FactoryEventDefinition): void {
    this.hideEventBanner();
    this.bannerGraphics.clear();
    this.bannerGraphics.fillStyle(0x50617d, 0.1);
    this.bannerGraphics.fillRoundedRect(-242, -23, 488, 54, 27);
    this.bannerGraphics.fillStyle(0xffffff, 0.97);
    this.bannerGraphics.fillRoundedRect(-244, -27, 488, 54, 27);
    this.bannerGraphics.lineStyle(5, definition.accent, 0.8);
    this.bannerGraphics.strokeRoundedRect(-244, -27, 488, 54, 27);
    this.bannerEmoji.setText(definition.emoji);
    this.bannerTitle.setText(definition.title);
    this.eventBanner.setVisible(true).setAlpha(0).setScale(0.82);
    this.bannerTween = this.tweens.add({
      targets: this.eventBanner,
      alpha: 1,
      scaleX: 1,
      scaleY: 1,
      duration: 220,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.bannerTween = this.tweens.add({
          targets: this.eventBanner,
          alpha: 0,
          duration: 300,
          delay: 650,
          onComplete: () => {
            this.eventBanner.setVisible(false);
            this.bannerTween = null;
          },
        });
      },
    });
  }

  private hideEventBanner(): void {
    if (this.bannerTween) {
      this.bannerTween.stop();
      this.bannerTween = null;
    }
    this.eventBanner?.setVisible(false);
  }

  public addEventObject<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.eventLayer.add(object);
    return object;
  }

  public eventTween(
    config: Phaser.Types.Tweens.TweenBuilderConfig,
  ): Phaser.Tweens.Tween {
    const rawTargets = config.targets;
    const targets = Array.isArray(rawTargets) ? rawTargets : [rawTargets];
    targets.forEach((target) => {
      if (target && typeof target === 'object') {
        this.eventTweenTargets.add(target as object);
      }
    });
    return this.tweens.add(config);
  }

  public eventLater(delay: number, callback: () => void): void {
    const token = this.eventToken;
    const timer = this.time.delayedCall(delay, () => {
      this.eventTimers = this.eventTimers.filter((item) => item !== timer);
      if (token !== this.eventToken) {
        return;
      }
      callback();
    });
    this.eventTimers.push(timer);
  }

  public spawnSparkleBurst(
    x: number,
    y: number,
    colors: number[],
    count = 8,
    radius = 70,
  ): void {
    for (let index = 0; index < count; index += 1) {
      const angle = (index / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.5;
      const distance = radius * Phaser.Math.FloatBetween(0.55, 1.1);
      const star = this.add
        .image(x, y, 'star')
        .setDisplaySize(Phaser.Math.Between(14, 24), Phaser.Math.Between(14, 24))
        .setTint(colors[index % colors.length] ?? 0xffd93d);
      const baseX = star.scaleX;
      const baseY = star.scaleY;
      star.setScale(baseX * 0.2, baseY * 0.2);
      this.addEventObject(star);
      this.eventTween({
        targets: star,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance,
        scaleX: baseX,
        scaleY: baseY,
        alpha: 0,
        angle: Phaser.Math.Between(-180, 180),
        duration: Phaser.Math.Between(380, 560),
        ease: 'Quad.easeOut',
        onComplete: () => star.destroy(),
      });
    }
  }

  public spawnConfettiBurst(
    x: number,
    y: number,
    colors: number[],
    count = 32,
    power = 1,
  ): void {
    for (let index = 0; index < count; index += 1) {
      const color = colors[index % colors.length] ?? 0xffffff;
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const distance = Phaser.Math.Between(90, 330) * power;
      let piece: BurstPiece;
      if (index % 3 === 0) {
        piece = this.add.rectangle(
          x,
          y,
          Phaser.Math.Between(8, 13),
          Phaser.Math.Between(14, 22),
          color,
          1,
        );
      } else {
        const image = this.add
          .image(x, y, 'star')
          .setDisplaySize(Phaser.Math.Between(14, 24), Phaser.Math.Between(14, 24))
          .setTint(color);
        piece = image;
      }
      piece.setAngle(Phaser.Math.Between(0, 180));
      this.addEventObject(piece);
      this.eventTween({
        targets: piece,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance + Phaser.Math.Between(20, 110),
        angle: piece.angle + Phaser.Math.Between(-360, 360),
        alpha: 0,
        duration: Phaser.Math.Between(560, 940),
        ease: 'Quad.easeOut',
        onComplete: () => piece.destroy(),
      });
    }
  }

  public spawnSmokePuff(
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
          x + Phaser.Math.Between(-18, 18),
          y + Phaser.Math.Between(-10, 10),
          'smoke',
        )
        .setDisplaySize(size, size)
        .setTint(tint)
        .setAlpha(0.85);
      const base = puff.scaleX;
      puff.setScale(base * 0.45);
      this.addEventObject(puff);
      this.eventTween({
        targets: puff,
        x: puff.x + Phaser.Math.Between(-42, 42),
        y: puff.y - Phaser.Math.Between(18, 52),
        scaleX: base * 1.25,
        scaleY: base * 1.25,
        alpha: 0,
        duration: Phaser.Math.Between(420, 680),
        delay: index * 35,
        ease: 'Quad.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }

  private spawnUiSparkles(x: number, y: number, count = 6): void {
    for (let index = 0; index < count; index += 1) {
      const angle = (index / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.4;
      const distance = Phaser.Math.Between(36, 72);
      const star = this.add
        .image(x, y, 'star')
        .setDisplaySize(Phaser.Math.Between(14, 22), Phaser.Math.Between(14, 22))
        .setTint(CONFETTI_COLORS[index % CONFETTI_COLORS.length] ?? 0xffd93d);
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

  private clearActiveEvent(): void {
    this.eventToken += 1;
    this.eventTimers.forEach((timer) => timer.remove(false));
    this.eventTimers = [];
    if (this.eventTweenTargets.size > 0) {
      this.tweens.killTweensOf(Array.from(this.eventTweenTargets));
      this.eventTweenTargets.clear();
    }
    this.eventLayer.removeAll(true);
    this.hideEventBanner();
    this.isEventPlaying = false;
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
    graphics.lineStyle(6, 0xfacc15, 0.75);
    graphics.strokeRoundedRect(-314, -212, 628, 424, 30);

    const title = this.add
      .text(0, -168, '🎉 상상 대장!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '42px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0.5);

    const stickerBg = this.add.graphics();
    stickerBg.fillStyle(0xfff1c2, 1);
    stickerBg.fillCircle(0, -82, 66);
    stickerBg.lineStyle(6, 0xfacc15, 0.95);
    stickerBg.strokeCircle(0, -82, 66);
    stickerBg.fillStyle(0xffffff, 0.45);
    stickerBg.fillCircle(-18, -102, 20);

    const icon = this.add.image(0, -82, 'icon-factory').setDisplaySize(94, 94);
    const label = this.add
      .text(0, -4, '상상 대장 스티커를 받았어요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#b45309',
      })
      .setOrigin(0.5);
    const message = this.add
      .text(0, 30, '8가지 상상을 모두 찾았어요!', {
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
      () => this.closeRewardOverlay(),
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
      const key = keys[index % keys.length];
      const piece = this.add
        .image(
          640 + Phaser.Math.Between(-300, 300),
          360 + Phaser.Math.Between(-210, 210),
          key,
        )
        .setDisplaySize(Phaser.Math.Between(18, 34), Phaser.Math.Between(18, 34))
        .setTint(CONFETTI_COLORS[index % CONFETTI_COLORS.length] ?? 0xffd93d)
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

  private closeRewardOverlay(): void {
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
    this.startButtonAttention();
  }

  private cleanupOnShutdown(): void {
    this.eventTimers.forEach((timer) => timer.remove(false));
    this.eventTimers = [];
    if (this.eventTweenTargets.size > 0) {
      this.tweens.killTweensOf(Array.from(this.eventTweenTargets));
      this.eventTweenTargets.clear();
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
    if (this.rewardFxLayer) {
      this.tweens.killTweensOf(this.rewardFxLayer.list);
    }
    this.rewardOverlay?.destroy(true);
    this.rewardFxLayer?.destroy(true);
    this.rewardOverlay = null;
    this.rewardFxLayer = null;
    this.eventLayer?.removeAll(true);
    this.uiFxLayer?.removeAll(true);
  }
}
