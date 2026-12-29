import { SaveManager } from '../../systems/SaveManager';
import { skies } from '../wheel/orbit';
import { Voice } from '../../systems/Voice';
import { stageGameReward } from '../../systems/RewardManager';
import { gameText } from '../../ui/gameText';
import { UI, FONT } from '../../ui/theme';
import Phaser from 'phaser';
import { GAME_EVENTS, SCENE_KEYS } from '../../game/events';
import { VIEW, applyViewportCamera } from '../../game/viewport';
import { AudioManager } from '../../systems/AudioManager';
import { getPerformanceProfile } from '../../systems/PerformanceProfile';
import { BaseGameScene } from '../BaseGameScene';
import { isThreeEnabled } from '../../three/config';
import type { BumperArena3D } from '../../three/bumper/BumperArena3D';
import { steeringFromDrag } from '../../three/bumper/bumperPhysics';

const SPEED_BAR_WIDTH = 216;
const SPEED_BAR_HEIGHT = 12;
const STEER_TRACK_WIDTH = 180;
const STEER_KNOB_TRAVEL = 76;

interface PointerTrack {
  startX: number;
  x: number;
}

export class BumperCars3DScene extends BaseGameScene {
  private world: BumperArena3D | null = null;
  private ready = false;
  private rideNumber?: number;
  private fallbackStarted = false;
  private completed = false;
  private loadingText: Phaser.GameObjects.Text | null = null;
  private hintText: Phaser.GameObjects.Text | null = null;
  private tutorialDismissed = false;
  private speedFill: Phaser.GameObjects.Rectangle | null = null;
  private steerKnob: Phaser.GameObjects.Arc | null = null;
  private starText: Phaser.GameObjects.Text | null = null;
  private starsTotal = 8;
  private readonly pointers = new Map<number, PointerTrack>();
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private steerValue = 0;
  private lastHudSpeed = -1;
  private lastHudSteer = 10000;
  private loadGeneration = 0;

  constructor() {
    super(SCENE_KEYS.BUMPER_CARS_3D);
  }

  create(): void {
    this.world = null;
    this.ready = false;
    this.fallbackStarted = false;
    this.completed = false;
    this.tutorialDismissed = false;
    this.loadingText = null;
    this.hintText = null;
    this.speedFill = null;
    this.steerKnob = null;
    this.starText = null;
    this.starsTotal = 8;
    this.steerValue = 0;
    this.lastHudSpeed = -1;
    this.lastHudSteer = 10000;
    this.pointers.clear();
    this.loadGeneration += 1;
    const generation = this.loadGeneration;

    AudioManager.playMusic('bumper');
    applyViewportCamera(this);

    if (!isThreeEnabled('bumper3d') || !getPerformanceProfile().webgl) {
      this.startFallback();
      return;
    }

    // Phaser becomes a transparent UI layer over the Three canvas.
    this.cameras.main.setBackgroundColor('rgba(0,0,0,0)');
    this.scene.setVisible(false, 'BackdropScene');

    this.setupCommonUi('범퍼카');
    this.createHud();
    this.bindInput();
    this.createLoadingText();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    void this.loadWorld(generation);
  }

  private async loadWorld(generation: number): Promise<void> {
    try {
      // Three.js and the toy models are split into an async chunk so the hub
      // and all 2D games start without parsing the 3D engine on old tablets.
      const { BumperArena3D } = await import('../../three/bumper/BumperArena3D');
      if (generation !== this.loadGeneration) {
        return;
      }
      this.rideNumber ??= SaveManager.get().playedGames['bumper-cars'] ?? 0;
      const world = new BumperArena3D(this, {
        onStarCollected: (collected, total) => this.handleStarCollected(collected, total),
        onComplete: () => this.handleComplete(),
      }, this.rideNumber % skies.length);
      if (!world.start()) {
        world.dispose();
        this.startFallback();
        return;
      }
      if (generation !== this.loadGeneration) {
        world.dispose();
        return;
      }
      this.world = world;
      world.load();
      if (generation !== this.loadGeneration || this.world !== world) {
        return;
      }
      this.rideNumber++;
      this.ready = true;
      if (!this.scene.isPaused()) Voice.speakId('start-bumper-cars');
      this.starsTotal = world.starsTotal;
      this.updateStarText(0);
      this.destroyLoadingText();
    } catch {
      if (generation !== this.loadGeneration) {
        return;
      }
      const world = this.world;
      this.world = null;
      world?.dispose();
      this.startFallback();
    }
  }

  update(_time: number, delta: number): void {
    const world = this.world;
    if (!world || !this.ready) {
      return;
    }
    const raw = this.completed
      ? { accelerate: false, steer: 0 }
      : this.readInput();
    const dtSeconds = Math.min(delta, 50) / 1000;
    this.steerValue += (raw.steer - this.steerValue) * (1 - Math.exp(-10 * dtSeconds));
    if (Math.abs(this.steerValue) < 0.002) {
      this.steerValue = 0;
    }
    world.setDriveInput(raw.accelerate, this.steerValue);
    world.update(delta);
    this.updateHud(this.steerValue);
  }

  private createHud(): void {
    const counter = this.add.container(640, 139).setDepth(950);
    const counterBackground = this.add.graphics();
    counterBackground.fillStyle(0xffffff, 0.9);
    counterBackground.fillRoundedRect(-120, -31, 240, 62, 31);
    counterBackground.lineStyle(3, 0xbfe3f7, 0.95);
    counterBackground.strokeRoundedRect(-120, -31, 240, 62, 31);
    const starIcon = this.add.image(-80, 0, 'star').setDisplaySize(42, 42);
    this.starText = gameText(this, 16, 0, `0 / ${this.starsTotal}`, {
        fontFamily: FONT,
        fontSize: UI.action,
        color: '#14507a',
      })
      .setOrigin(0.5);
    counter.add([counterBackground, starIcon, this.starText]);

    this.hintText = gameText(this, 640, 205, '화면을 누른 채 좌우로 움직여요!', {
        fontFamily: FONT,
        fontSize: UI.body,
        color: '#ffffff',
        stroke: '#14507a',
        strokeThickness: 6,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(900);

    const steerY = VIEW.top + VIEW.height - 48 - 58;
    this.add
      .rectangle(640, steerY, STEER_TRACK_WIDTH, 12, 0x0f172a, 0.35)
      .setStrokeStyle(2, 0xffffff, 0.8)
      .setDepth(900);
    this.add
      .rectangle(640, steerY, 3, 20, 0xffffff, 0.8)
      .setDepth(901);
    this.steerKnob = this.add
      .circle(640, steerY, 12, 0xffd166, 1)
      .setStrokeStyle(3, 0xffffff, 0.95)
      .setDepth(902);
    gameText(this, 640, steerY - 27, '핸들', {
        fontFamily: FONT,
        fontSize: UI.note,
        color: '#ffffff',
        stroke: '#14507a',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(901);

    const bottomY = VIEW.top + VIEW.height - 48;
    this.add
      .rectangle(640, bottomY, SPEED_BAR_WIDTH, SPEED_BAR_HEIGHT, 0x0f172a, 0.35)
      .setStrokeStyle(2, 0xffffff, 0.8)
      .setDepth(900);
    this.speedFill = this.add
      .rectangle(
        640 - SPEED_BAR_WIDTH / 2,
        bottomY,
        SPEED_BAR_WIDTH,
        SPEED_BAR_HEIGHT - 2,
        0x38bdf8,
        1,
      )
      .setOrigin(0, 0.5)
      .setDepth(901);
    gameText(this, 640, bottomY - 25, '속도', {
        fontFamily: FONT,
        fontSize: UI.note,
        color: '#ffffff',
        stroke: '#14507a',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(901);
  }

  private createLoadingText(): void {
    this.loadingText = gameText(this, 640, 360, '범퍼카를 불러오는 중…', {
        fontFamily: FONT,
        fontSize: UI.body,
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 7,
      })
      .setOrigin(0.5)
      .setDepth(2000);
  }

  private destroyLoadingText(): void {
    this.loadingText?.destroy();
    this.loadingText = null;
  }

  private bindInput(): void {
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this);
    this.input.on(Phaser.Input.Events.POINTER_MOVE, this.handlePointerMove, this);
    this.input.on(Phaser.Input.Events.POINTER_UP, this.handlePointerUp, this);
    this.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.handlePointerUp, this);
    this.events.on(Phaser.Scenes.Events.PAUSE, this.clearPointers, this);
    this.events.on(GAME_EVENTS.INPUT_RESET, this.clearPointers, this);
    this.cursors = this.input.keyboard?.createCursorKeys() ?? null;
  }

  private unbindInput(): void {
    this.input.off(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this);
    this.input.off(Phaser.Input.Events.POINTER_MOVE, this.handlePointerMove, this);
    this.input.off(Phaser.Input.Events.POINTER_UP, this.handlePointerUp, this);
    this.input.off(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.handlePointerUp, this);
    this.events.off(Phaser.Scenes.Events.PAUSE, this.clearPointers, this);
    this.events.off(GAME_EVENTS.INPUT_RESET, this.clearPointers, this);
    this.cursors = null;
  }

  private isHudPointer(pointer: Phaser.Input.Pointer): boolean {
    const margin = 12;
    const hudY = 64 + VIEW.padY;
    if (Math.abs(pointer.y - hudY) > 39 + margin) {
      return false;
    }
    const homeX = 78 + VIEW.padX;
    const pauseX = 1200 + VIEW.padX;
    return (
      Math.abs(pointer.x - homeX) <= 48 + margin ||
      Math.abs(pointer.x - pauseX) <= 48 + margin
    );
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (!this.ready || this.completed || this.isHudPointer(pointer)) {
      return;
    }
    this.pointers.set(pointer.id, { startX: pointer.x, x: pointer.x });
    if (!this.tutorialDismissed) {
      this.tutorialDismissed = true;
      this.tweens.add({
        targets: this.hintText,
        alpha: 0,
        delay: 1000,
        duration: 500,
      });
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    const entry = this.pointers.get(pointer.id);
    if (entry) {
      entry.x = pointer.x;
    }
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    this.pointers.delete(pointer.id);
  }

  private clearPointers(): void {
    this.pointers.clear();
    this.steerValue = 0;
    this.cursors = this.cursors ? this.input.keyboard?.createCursorKeys() ?? null : null;
  }

  private readInput(): { accelerate: boolean; steer: number } {
    let accelerate = false;
    let steer = 0;

    if (this.pointers.size > 0) {
      const first = this.pointers.values().next().value as PointerTrack | undefined;
      if (first) {
        accelerate = true;
        steer = steeringFromDrag(first.x - first.startX);
      }
    }

    const cursors = this.cursors;
    if (cursors) {
      if (cursors.left?.isDown) {
        steer = -1;
      } else if (cursors.right?.isDown) {
        steer = 1;
      }
      if (cursors.up?.isDown || cursors.space?.isDown) {
        accelerate = true;
      }
    }

    return { accelerate, steer };
  }

  private updateHud(steer: number): void {
    const world = this.world;
    if (!world) {
      return;
    }
    const ratio = Phaser.Math.Clamp(world.playerSpeed / world.maxSpeed, 0, 1);
    const speedKey = Math.round(ratio * 100);
    if (speedKey !== this.lastHudSpeed) {
      this.lastHudSpeed = speedKey;
      this.speedFill?.setDisplaySize(
        Math.max(4, SPEED_BAR_WIDTH * ratio),
        SPEED_BAR_HEIGHT - 2,
      );
    }
    const steerX = 640 + steer * STEER_KNOB_TRAVEL;
    if (Math.abs(steerX - this.lastHudSteer) >= 0.35) {
      this.lastHudSteer = steerX;
      this.steerKnob?.setX(steerX);
    }
  }

  private handleStarCollected(collected: number, total: number): void {
    this.starsTotal = total;
    this.updateStarText(collected);
    if (this.starText) {
      this.tweens.killTweensOf(this.starText);
      this.starText.setScale(1);
      this.tweens.add({
        targets: this.starText,
        scaleX: 1.28,
        scaleY: 1.28,
        duration: 140,
        yoyo: true,
        ease: 'Back.easeOut',
      });
    }
  }

  private updateStarText(collected: number): void {
    this.starText?.setText(`${collected} / ${this.starsTotal}`);
  }

  private handleComplete(): void {
    if (this.completed) {
      return;
    }
    this.completed = true;
    stageGameReward('bumper-cars');
    Voice.speakId('success-bumper-cars');
    this.clearPointers();
    AudioManager.sfx('success');

    const banner = this.add.container(640, 340).setDepth(2500);
    const panel = this.add.graphics();
    panel.fillStyle(0xffffff, 0.95);
    panel.fillRoundedRect(-270, -76, 540, 152, 32);
    panel.lineStyle(5, 0x60a5fa, 0.55);
    panel.strokeRoundedRect(-258, -64, 516, 128, 24);
    const title = gameText(this, 0, -16, '별을 모두 모았어요!', {
        fontFamily: FONT,
        fontSize: UI.title,
        color: '#14507a',
      })
      .setOrigin(0.5);
    const subtitle = gameText(this, 0, 38, '멋진 범퍼카 운전자!', {
        fontFamily: FONT,
        fontSize: UI.body,
        color: '#2f6f95',
      })
      .setOrigin(0.5);
    banner.add([panel, title, subtitle]);
    banner.setScale(0.75).setAlpha(0);
    this.tweens.add({
      targets: banner,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      duration: 220,
      ease: 'Back.easeOut',
    });

    for (let index = 0; index < 12; index += 1) {
      const star = this.add
        .image(
          640 + Phaser.Math.Between(-220, 220),
          340 + Phaser.Math.Between(-90, 90),
          'star',
        )
        .setDisplaySize(
          Phaser.Math.Between(24, 44),
          Phaser.Math.Between(24, 44),
        )
        .setDepth(2400);
      this.tweens.add({
        targets: star,
        y: star.y - Phaser.Math.Between(70, 150),
        x: star.x + Phaser.Math.Between(-70, 70),
        angle: Phaser.Math.Between(-180, 180),
        alpha: 0,
        duration: Phaser.Math.Between(700, 1100),
        ease: 'Quad.easeOut',
        onComplete: () => star.destroy(),
      });
    }

    this.time.delayedCall(1350, () => {
      Voice.keepForSceneChange();
      this.scene.start(SCENE_KEYS.RESULT, {
        gameId: 'bumper-cars',
        title: '범퍼카',
        message: '별 8개를 모두 모았어요!',
        emoji: '⭐',
        accent: 0x2563eb,
      });
    });
  }

  private handleShutdown(): void {
    this.loadGeneration += 1;
    this.ready = false;
    this.completed = false;
    this.pointers.clear();
    this.steerValue = 0;
    this.unbindInput();
    const world = this.world;
    this.world = null;
    world?.dispose();
    this.destroyLoadingText();
    this.scene.setVisible(true, 'BackdropScene');
  }

  private startFallback(): void {
    if (this.fallbackStarted) {
      return;
    }
    this.fallbackStarted = true;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, Voice.stop);
    if (!this.scene.isPaused()) Voice.speak('이 기기에서는 3D 놀이를 열 수 없어요');
    this.ready = false;
    this.pointers.clear();
    this.destroyLoadingText();
    const world = this.world;
    this.world = null;
    world?.dispose();
    this.scene.setVisible(true, 'BackdropScene');
    gameText(this, 640, 360, '이 기기에서는 범퍼카를 열 수 없어요', {
        fontFamily: FONT,
        fontSize: '30px',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 7,
      })
      .setOrigin(0.5)
      .setDepth(3000);
    this.time.delayedCall(3500, () => {
      this.scene.start(SCENE_KEYS.PARK);
    });
  }
}
