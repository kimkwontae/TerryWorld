import Phaser from 'phaser';
import { SCENE_KEYS } from '../../game/events';
import { VIEW, applyViewportCamera } from '../../game/viewport';
import { AudioManager } from '../../systems/AudioManager';
import { BaseGameScene } from '../BaseGameScene';
import { isThreeEnabled } from '../../three/config';
import { BumperArena3D } from '../../three/bumper/BumperArena3D';

const SPEED_BAR_WIDTH = 216;
const SPEED_BAR_HEIGHT = 12;

export class BumperCars3DScene extends BaseGameScene {
  private world: BumperArena3D | null = null;
  private ready = false;
  private fallbackStarted = false;
  private loadingText: Phaser.GameObjects.Text | null = null;
  private leftHint: Phaser.GameObjects.Text | null = null;
  private rightHint: Phaser.GameObjects.Text | null = null;
  private speedFill: Phaser.GameObjects.Rectangle | null = null;
  private readonly pointers = new Map<number, number>();
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;

  constructor() {
    super(SCENE_KEYS.BUMPER_CARS_3D);
  }

  create(): void {
    this.world = null;
    this.ready = false;
    this.fallbackStarted = false;
    this.loadingText = null;
    this.leftHint = null;
    this.rightHint = null;
    this.speedFill = null;
    this.pointers.clear();

    AudioManager.playMusic('bumper');
    applyViewportCamera(this);

    if (!isThreeEnabled('bumper3d')) {
      this.startFallback();
      return;
    }

    const world = new BumperArena3D(this);
    if (!world.start()) {
      world.dispose();
      this.startFallback();
      return;
    }
    this.world = world;

    // Phaser becomes a transparent UI layer over the Three canvas.
    this.cameras.main.setBackgroundColor('rgba(0,0,0,0)');
    this.scene.setVisible(false, 'BackdropScene');

    this.setupCommonUi('범버카');
    this.createHud();
    this.bindInput();
    this.createLoadingText();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);

    world
      .load()
      .then(() => {
        if (!this.world) {
          return;
        }
        this.ready = true;
        this.destroyLoadingText();
      })
      .catch(() => {
        if (!this.world) {
          return;
        }
        this.startFallback();
      });
  }

  update(_time: number, delta: number): void {
    const world = this.world;
    if (!world || !this.ready) {
      return;
    }
    const input = this.readInput();
    world.setDriveInput(input.accelerate, input.steer);
    world.update(delta);
    this.updateHud(input);
  }

  private createHud(): void {
    this.add
      .text(640, VIEW.top + 112, '화면을 누르면 앞으로! 가운데는 직진, 좌우로 갈수록 크게 꺾어요', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#14507a',
        strokeThickness: 6,
        align: 'center',
        wordWrap: { width: 700 },
      })
      .setOrigin(0.5)
      .setDepth(900);

    const bottomY = VIEW.top + VIEW.height - 48;
    this.leftHint = this.add
      .text(VIEW.left + 118, bottomY, '◀ 왼쪽', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#14507a',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(900)
      .setAlpha(0.68);

    this.rightHint = this.add
      .text(VIEW.left + VIEW.width - 118, bottomY, '오른쪽 ▶', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#14507a',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(900)
      .setAlpha(0.68);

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
    this.add
      .text(640, bottomY - 24, '속도', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#14507a',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(901);
  }

  private createLoadingText(): void {
    this.loadingText = this.add
      .text(640, 360, '범버카를 불러오는 중...', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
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
    this.cursors = this.input.keyboard?.createCursorKeys() ?? null;
  }

  private unbindInput(): void {
    this.input.off(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this);
    this.input.off(Phaser.Input.Events.POINTER_MOVE, this.handlePointerMove, this);
    this.input.off(Phaser.Input.Events.POINTER_UP, this.handlePointerUp, this);
    this.input.off(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.handlePointerUp, this);
    this.events.off(Phaser.Scenes.Events.PAUSE, this.clearPointers, this);
    this.cursors = null;
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    const safeTop = -VIEW.top;
    if (!this.ready || pointer.y < safeTop + 120) {
      return;
    }
    this.pointers.set(pointer.id, pointer.x);
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.pointers.has(pointer.id)) {
      return;
    }
    this.pointers.set(pointer.id, pointer.x);
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    this.pointers.delete(pointer.id);
  }

  private clearPointers(): void {
    this.pointers.clear();
  }

  private steerFromPointer(pointerX: number): number {
    const halfWidth = this.scale.width / 2;
    if (halfWidth <= 0) {
      return 0;
    }
    const normalized = Phaser.Math.Clamp((pointerX - halfWidth) / halfWidth, -1, 1);
    const deadZone = 0.1;
    if (Math.abs(normalized) <= deadZone) {
      return 0;
    }
    const strength = (Math.abs(normalized) - deadZone) / (1 - deadZone);
    return Math.sign(normalized) * strength;
  }

  private readInput(): { accelerate: boolean; steer: number } {
    let accelerate = false;
    let steer = 0;

    if (this.pointers.size > 0) {
      let lastX = 0;
      for (const x of this.pointers.values()) {
        lastX = x;
      }
      accelerate = true;
      steer = this.steerFromPointer(lastX);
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

  private updateHud(input: { accelerate: boolean; steer: number }): void {
    const world = this.world;
    if (!world) {
      return;
    }
    const ratio = Phaser.Math.Clamp(world.playerSpeed / world.maxSpeed, 0, 1);
    this.speedFill?.setDisplaySize(
      Math.max(4, SPEED_BAR_WIDTH * ratio),
      SPEED_BAR_HEIGHT - 2,
    );
    const leftAmount = Math.max(0, -input.steer);
    const rightAmount = Math.max(0, input.steer);
    this.leftHint?.setAlpha(0.55 + leftAmount * 0.45);
    this.leftHint?.setScale(1 + leftAmount * 0.08);
    this.rightHint?.setAlpha(0.55 + rightAmount * 0.45);
    this.rightHint?.setScale(1 + rightAmount * 0.08);
  }

  private handleShutdown(): void {
    this.ready = false;
    this.pointers.clear();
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
    this.ready = false;
    this.pointers.clear();
    this.destroyLoadingText();
    const world = this.world;
    this.world = null;
    world?.dispose();
    this.scene.setVisible(true, 'BackdropScene');
    this.add
      .text(640, 360, '이 기기에서는 범버카를 열 수 없어요', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#14507a',
        stroke: '#ffffff',
        strokeThickness: 7,
      })
      .setOrigin(0.5)
      .setDepth(3000);
    this.time.delayedCall(1500, () => {
      this.scene.start(SCENE_KEYS.PARK);
    });
  }
}
