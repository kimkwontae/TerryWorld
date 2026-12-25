import { gameText } from '../../ui/gameText';
import { FONT } from '../../ui/theme';
import Phaser from 'phaser';
import { Voice } from '../../systems/Voice';
import { BaseGameScene } from '../BaseGameScene';
import { SCENE_KEYS } from '../../game/events';
import { applyViewportCamera, VIEW } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { AudioManager } from '../../systems/AudioManager';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { WebAudioBus } from '../../systems/WebAudioBus';
import { completeGame, getStickerForGame } from '../../systems/RewardManager';
import { SaveManager } from '../../systems/SaveManager';
import { firstStickerCount } from '../../game/firstSticker';
import { Button } from '../../ui/Button';
import { drawToyPanel } from '../../ui/toyPanel';
import { createStickerBadge, createStickerMarcher } from '../../ui/StickerCelebration';
import { createToolIcon } from './hospitalArt';
import { HospitalFx } from './hospitalFx';
import { HospitalProgress, HospitalTray } from './hospitalUi';
import {
  createBooBooVisual,
  createNeedToolBubble,
  createSymptomBubble,
} from './patientVisuals';
import {
  HOSPITAL_PATIENTS,
  getPatientStep,
  type PatientDef,
  type ToolId,
} from './patients';

const PATIENT_HIT = new Phaser.Geom.Rectangle(450, 150, 380, 340);
const PATIENT_Y = 304;
const PARTICLE_COLORS = [
  0xff7185,
  0xf97316,
  0xfacc15,
  0x22c55e,
  0x38bdf8,
  0xa855f7,
  0xf472b6,
  0xffffff,
];

type HospitalPhase = 'idle' | 'transition' | 'treating' | 'healed' | 'reward';

export class AnimalHospitalScene extends BaseGameScene {
  protected readonly toySet = 'scene-hospital';

  private fx!: HospitalFx;
  private progress!: HospitalProgress;
  private tray!: HospitalTray;
  private ghostLayer!: Phaser.GameObjects.Container;
  private ghost: Phaser.GameObjects.Container | null = null;
  private patientRoot!: Phaser.GameObjects.Container;
  private patientImage!: Phaser.GameObjects.Image;
  private booBooLayer!: Phaser.GameObjects.Container;
  private booBooTween: Phaser.Tweens.Tween | null = null;
  private symptomBubble: Phaser.GameObjects.Container | null = null;
  private needBubble: Phaser.GameObjects.Container | null = null;
  private patientHit!: Phaser.GameObjects.Rectangle;
  private patientTargetRing!: Phaser.GameObjects.Graphics;
  private nextButton!: Button;
  private timers: Phaser.Time.TimerEvent[] = [];
  private flowToken = 0;
  private ambientTweens: Phaser.Tweens.Tween[] = [];
  private gesture!: ScenePointerGesture;
  private phase: HospitalPhase = 'idle';
  private currentPatientIndex = -1;
  private currentPatient: PatientDef = HOSPITAL_PATIENTS[0]!;
  private step = 0;
  private visitCount = 0;
  private discovered = new Set<number>();
  private milestoneHandled = false;
  private rewardGoal = HOSPITAL_PATIENTS.length;
  private pendingReward = false;
  private rewardOpen = false;
  private rewardOverlay: Phaser.GameObjects.Container | null = null;
  private rewardFxLayer: Phaser.GameObjects.Container | null = null;
  private selectedToolId: ToolId | null = null;
  private guideToolId: ToolId | null = null;
  private busy = false;

  constructor() {
    super(SCENE_KEYS.ANIMAL_HOSPITAL);
  }

  create(): void {
    AudioManager.playMusic('park');
    applyViewportCamera(this);
    setBackdrop(this, 0xdff7f1, 0xfff4e4);

    this.resetState();

    this.fx = new HospitalFx(this);
    this.ghostLayer = this.add.container(0, 0).setDepth(500);
    this.progress = new HospitalProgress(this);
    this.tray = new HospitalTray(this, (pointer, toolId) => {
      this.beginToolGesture(pointer, toolId);
    });

    this.patientTargetRing = this.add.graphics().setDepth(120).setVisible(false);
    this.patientTargetRing.setPosition(640, 314);
    this.patientTargetRing.lineStyle(7, 0x14b8a6, 0.85);
    this.patientTargetRing.strokeEllipse(0, 0, 304, 336);

    this.patientRoot = this.add.container(640, PATIENT_Y).setDepth(100);
    this.booBooLayer = this.add.container(0, 0);

    this.patientHit = this.add
      .rectangle(640, 322, 380, 340, 0xffffff, 0.001)
      .setDepth(150)
      .setInteractive({ useHandCursor: true });
    this.patientHit.on('pointerdown', () => this.handlePatientTap());

    this.createNextButton();
    this.setupCommonUi('동물병원');
    Voice.speak('반짝이는 도구를 골라서 동물을 톡 눌러 줘.');
    this.gesture = new ScenePointerGesture(this);
    this.ambientTweens.push(
      this.tweens.add({
        targets: this.patientTargetRing,
        alpha: { from: 0.55, to: 0.95 },
        duration: 650,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      }),
    );
    WebAudioBus.resume();
    this.startPatient(undefined, true);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanupOnShutdown());
  }

  private resetState(): void {
    this.ghost = null;
    this.booBooTween = null;
    this.symptomBubble = null;
    this.needBubble = null;
    this.timers = [];
    this.flowToken = 0;
    this.ambientTweens = [];
    this.phase = 'idle';
    this.currentPatientIndex = -1;
    this.currentPatient = HOSPITAL_PATIENTS[0]!;
    this.step = 0;
    this.visitCount = 0;
    this.discovered = new Set<number>();
    this.rewardGoal = firstStickerCount(
      'animal-hospital',
      HOSPITAL_PATIENTS.length,
      SaveManager.hasSticker('sticker-animal-hospital'),
    );
    this.milestoneHandled = false;
    this.pendingReward = false;
    this.rewardOpen = false;
    this.rewardOverlay = null;
    this.rewardFxLayer = null;
    this.selectedToolId = null;
    this.guideToolId = null;
    this.busy = false;
  }

  private createNextButton(): void {
    this.nextButton = new Button(
      this,
      640,
      634,
      380,
      88,
      '다음 친구',
      () => this.handleNextFriend(),
      {
        fill: 0x99f6e4,
        hoverFill: 0xc7fff4,
        textColor: '#115e59',
        fontSize: 28,
        strokeColor: 0x2dd4bf,
        strokeWidth: 4,
        radius: 26,
      },
    )
      .setDepth(330)
      .setVisible(false);
  }

  private later(delay: number, callback: () => void): Phaser.Time.TimerEvent {
    const token = this.flowToken;
    const timer = this.time.delayedCall(delay, () => {
      this.timers = this.timers.filter((item) => item !== timer);
      if (token !== this.flowToken) {
        return;
      }
      callback();
    });
    this.timers.push(timer);
    return timer;
  }

  private resetFlowTimers(): void {
    this.flowToken += 1;
    this.timers.forEach((timer) => timer.remove(false));
    this.timers = [];
  }

  private chooseNextPatient(): number {
    const total = HOSPITAL_PATIENTS.length;
    const unseen: number[] = [];
    for (let index = 0; index < total; index += 1) {
      if (!this.discovered.has(index) && index !== this.currentPatientIndex) {
        unseen.push(index);
      }
    }
    let pool: number[];
    if (unseen.length > 0 && (this.visitCount < 3 || Math.random() < 0.65)) {
      pool = unseen;
    } else {
      pool = [];
      for (let index = 0; index < total; index += 1) {
        if (index !== this.currentPatientIndex) {
          pool.push(index);
        }
      }
      if (pool.length === 0) {
        pool = [0];
      }
    }
    return pool[Math.floor(Math.random() * pool.length)] ?? 0;
  }

  private startPatient(forcedIndex?: number, initial = false): void {
    this.resetFlowTimers();
    this.clearGuide();
    this.deselectTool(false);
    this.destroyGhost();
    this.clearPatientBubbles();
    this.fx.clear();
    this.nextButton.setVisible(false);
    this.tray.setVisible(true);
    this.tray.setPrompt('도구를 골라 동물을 눌러요!');
    this.tweens.killTweensOf(this.patientRoot);
    this.patientRoot.setScale(1).setAlpha(1).setPosition(640, PATIENT_Y);

    const index =
      forcedIndex !== undefined
        ? Phaser.Math.Clamp(forcedIndex, 0, HOSPITAL_PATIENTS.length - 1)
        : this.chooseNextPatient();
    const patient = HOSPITAL_PATIENTS[index];
    if (!patient) {
      return;
    }
    this.visitCount += 1;
    this.currentPatientIndex = index;
    this.currentPatient = patient;
    this.step = 0;
    this.busy = false;
    this.selectedToolId = null;
    this.guideToolId = null;

    this.patientRoot.removeAll(true);
    const shadow = this.add.ellipse(0, patient.displaySize * 0.39, 152, 24, 0x50617d, 0.15);
    this.patientImage = this.add
      .image(0, 0, patient.animalKey)
      .setDisplaySize(patient.displaySize, patient.displaySize);
    this.booBooLayer = this.add.container(0, 0);
    this.patientRoot.add([shadow, this.patientImage, this.booBooLayer]);
    this.renderBooBooVisual();

    if (initial) {
      this.patientRoot.setPosition(640, PATIENT_Y).setAlpha(1);
      this.activatePatient();
      return;
    }

    this.phase = 'transition';
    this.setPatientInput(false);
    this.patientRoot.setPosition(1230, PATIENT_Y).setAlpha(0);
    const token = this.flowToken;
    this.tweens.add({
      targets: this.patientRoot,
      x: 640,
      alpha: 1,
      duration: 380,
      ease: 'Back.easeOut',
      onComplete: () => {
        if (!this.scene.isActive() || token !== this.flowToken) {
          return;
        }
        this.activatePatient();
      },
    });
  }

  private activatePatient(): void {
    this.phase = 'treating';
    this.setPatientInput(true);
    this.tray.setVisible(true);
    this.createSymptomBubble();
    this.renderGuide(true);
  }

  private setPatientInput(enabled: boolean): void {
    if (this.patientHit.input) {
      this.patientHit.input.enabled = enabled;
    }
  }

  private transitionToNextPatient(): void {
    if (this.phase !== 'healed') {
      return;
    }
    this.phase = 'transition';
    this.busy = true;
    this.clearGuide();
    this.deselectTool(false);
    this.destroyGhost();
    this.setPatientInput(false);
    this.nextButton.setVisible(false);
    this.tweens.killTweensOf(this.patientRoot);
    this.patientRoot.setPosition(640, PATIENT_Y).setScale(1).setAlpha(1);
    const token = this.flowToken;
    this.tweens.add({
      targets: this.patientRoot,
      x: 1235,
      alpha: 0,
      duration: 270,
      ease: 'Quad.easeIn',
      onComplete: () => {
        if (!this.scene.isActive() || token !== this.flowToken) {
          return;
        }
        this.startPatient();
      },
    });
  }

  private createSymptomBubble(): void {
    if (this.symptomBubble) {
      this.tweens.killTweensOf(this.symptomBubble);
      this.symptomBubble.destroy();
    }
    const bubble = createSymptomBubble(this, this.currentPatient);
    bubble.setPosition(-252, -36).setScale(0.5).setAlpha(0);
    this.patientRoot.add(bubble);
    this.symptomBubble = bubble;
    this.tweens.add({
      targets: bubble,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      duration: 240,
      ease: 'Back.easeOut',
    });
  }

  private clearNeedBubble(): void {
    if (this.needBubble) {
      this.tweens.killTweensOf(this.needBubble);
      this.needBubble.destroy();
      this.needBubble = null;
    }
  }

  private clearPatientBubbles(): void {
    if (this.booBooTween) {
      this.booBooTween.stop();
      this.booBooTween = null;
    }
    if (this.symptomBubble) {
      this.tweens.killTweensOf(this.symptomBubble);
      this.symptomBubble.destroy();
      this.symptomBubble = null;
    }
    this.clearNeedBubble();
    this.booBooLayer?.removeAll(true);
  }

  private refreshPrompt(): void {
    if (this.phase !== 'treating') {
      return;
    }
    const current = getPatientStep(this.currentPatient, this.step);
    if (this.selectedToolId) {
      if (this.selectedToolId === this.guideToolId) {
        this.tray.setPrompt('이제 동물을 눌러요!', 'select');
      } else {
        this.tray.setPrompt('반짝이는 도구를 골라요!', 'normal');
      }
      return;
    }
    this.tray.setPrompt(current.action, 'normal');
  }

  private renderGuide(popIn = false): void {
    const current = getPatientStep(this.currentPatient, this.step);
    this.guideToolId = current.tool;
    this.tray.showGuide(current.tool);
    this.clearNeedBubble();
    const bubble = createNeedToolBubble(this, current.tool, this.currentPatient.accent);
    bubble.setPosition(252, -36);
    this.patientRoot.add(bubble);
    this.needBubble = bubble;
    if (popIn) {
      bubble.setScale(0.4).setAlpha(0);
      this.tweens.add({
        targets: bubble,
        scaleX: 1,
        scaleY: 1,
        alpha: 1,
        duration: 220,
        ease: 'Back.easeOut',
      });
    }
    this.refreshPrompt();
  }

  private clearGuide(): void {
    this.guideToolId = null;
    this.tray?.showGuide(null);
    this.clearNeedBubble();
  }

  private renderBooBooVisual(): void {
    if (this.booBooTween) {
      this.booBooTween.stop();
      this.booBooTween = null;
    }
    this.booBooLayer.removeAll(true);
    const visual = createBooBooVisual(this, this.currentPatient);
    this.booBooLayer.add(visual.layer);
    if (visual.halo) {
      const halo = visual.halo;
      this.booBooTween = this.tweens.add({
        targets: halo,
        scaleX: 1.1,
        scaleY: 1.1,
        alpha: 0.7,
        duration: 760,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  private handlePatientTap(): void {
    if (this.phase !== 'treating' || this.busy) {
      return;
    }
    if (this.selectedToolId) {
      this.applyTool(this.selectedToolId);
      return;
    }
    WebAudioBus.squeak(0.35);
    this.wigglePatient();
    this.fx.spawnHeart(this.patientRoot.x + 84, this.patientRoot.y - 70);
  }

  private beginToolGesture(pointer: Phaser.Input.Pointer, toolId: ToolId): void {
    if (this.phase !== 'treating' || this.busy || this.gesture.active) {
      return;
    }
    AudioManager.sfx('click');
    this.selectTool(toolId);
    const ghost = createToolIcon(this, toolId, 78).setAlpha(0.95);
    this.ghostLayer.add(ghost);
    this.ghost = ghost;
    const start = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    ghost.setPosition(start.x, start.y - 18);

    const began = this.gesture.begin(pointer, {
      move: ({ x, y }) => {
        this.ghost?.setPosition(x, y - 18);
      },
      release: ({ x, y }) => {
        this.destroyGhost();
        if (this.phase === 'treating' && !this.busy && PATIENT_HIT.contains(x, y)) {
          this.applyTool(toolId);
        } else if (this.phase === 'treating' && !this.busy) {
          Voice.speak('이제 동물을 눌러 봐.');
        }
      },
      cancel: () => {
        this.destroyGhost();
      },
    });
    if (!began) {
      this.destroyGhost();
    }
  }

  private destroyGhost(): void {
    if (this.ghost) {
      this.ghost.destroy();
      this.ghost = null;
    }
  }

  private selectTool(toolId: ToolId): void {
    this.selectedToolId = toolId;
    this.tray.setSelected(toolId);
    this.patientTargetRing.setVisible(true);
    this.refreshPrompt();
  }

  private deselectTool(refresh = true): void {
    this.selectedToolId = null;
    this.tray?.setSelected(null);
    this.patientTargetRing?.setVisible(false);
    if (refresh) {
      this.refreshPrompt();
    }
  }

  private applyTool(toolId: ToolId): void {
    if (this.phase !== 'treating' || this.busy) {
      return;
    }
    const current = getPatientStep(this.currentPatient, this.step);
    const correct = current.tool === toolId;
    this.busy = true;
    this.deselectTool(false);
    this.destroyGhost();
    this.fx.playToolEffect(
      toolId,
      this.currentPatient,
      this.patientRoot.x,
      this.patientRoot.y,
      correct,
    );
    this.reactToTool(toolId);

    if (correct) {
      this.step += 1;
      WebAudioBus.sparkle(0.55);
      const offset = this.currentPatient.booBooOffset;
      this.fx.spawnBurst(
        this.patientRoot.x + offset.x,
        this.patientRoot.y + offset.y,
        [0xffd93d, 0x5eead4, 0xffffff],
        6,
        58,
      );
      if (this.step >= this.currentPatient.steps.length) {
        this.clearGuide();
        this.tray.setPrompt('잘했어요! 낫고 있어요', 'select');
        this.later(340, () => this.healPatient());
      } else {
        this.renderBooBooVisual();
        this.renderGuide(true);
        this.later(380, () => {
          this.busy = false;
          if (this.phase === 'treating') {
            this.refreshPrompt();
          }
        });
      }
    } else {
      this.tray.setPrompt('괜찮아요! 반짝이는 도구를 눌러요', 'oops');
      Voice.speak('반짝이는 도구를 골라서 동물을 톡 눌러 줘.');
      this.later(460, () => {
        this.busy = false;
        if (this.phase === 'treating') {
          this.refreshPrompt();
        }
      });
    }
  }

  private reactToTool(toolId: ToolId): void {
    if (toolId === 'icepack') {
      this.shiverPatient();
    } else {
      this.wigglePatient();
    }
  }

  private healPatient(): void {
    if (this.phase !== 'treating') {
      return;
    }
    this.phase = 'healed';
    this.busy = true;
    Voice.speak('다 나았어! 돌봐 줘서 고마워.');
    this.clearGuide();
    this.deselectTool(false);
    this.destroyGhost();
    this.setPatientInput(false);
    this.clearPatientBubbles();

    AudioManager.sfx('success');
    WebAudioBus.sparkle(0.85);
    this.tweens.killTweensOf(this.patientImage);
    this.patientImage.setAngle(0).setY(0);
    this.tweens.killTweensOf(this.patientRoot);
    this.patientRoot.setPosition(640, PATIENT_Y).setScale(1).setAlpha(1);
    this.tweens.add({
      targets: this.patientRoot,
      y: PATIENT_Y - 30,
      duration: 170,
      yoyo: true,
      repeat: 1,
      ease: 'Quad.easeOut',
      onComplete: () => this.patientRoot.setY(PATIENT_Y),
    });
    this.fx.spawnBurst(640, 288, PARTICLE_COLORS, 16, 100);
    this.fx.spawnConfetti(640, 248, 24);
    this.fx.spawnSmokePuffs(640, 364, 3, 0xffffff, 0.7);
    this.fx.showStamp();

    if (
      this.currentPatientIndex >= 0 &&
      !this.discovered.has(this.currentPatientIndex)
    ) {
      this.discovered.add(this.currentPatientIndex);
      this.progress.light(this.currentPatientIndex);
      const noteIndex = Phaser.Math.Clamp(this.discovered.size - 1, 0, 7);
      this.later(90, () => WebAudioBus.note(noteIndex, 0.45));
      if (
        this.discovered.size >= this.rewardGoal &&
        !this.milestoneHandled
      ) {
        this.milestoneHandled = true;
        this.pendingReward = true;
      }
    }

    this.tray.setVisible(false);
    if (this.pendingReward) {
      this.pendingReward = false;
      this.later(1050, () => this.completeMilestone());
    } else {
      this.later(380, () => this.showNextFriendButton());
    }
  }

  private completeMilestone(): void {
    const reward = completeGame('animal-hospital');
    if (reward.isNew) {
      this.phase = 'reward';
      this.showRewardOverlay();
      return;
    }
    AudioManager.sfx('happy');
    this.showNextFriendButton();
  }

  private showNextFriendButton(): void {
    if (this.phase !== 'healed' && this.phase !== 'reward') {
      return;
    }
    this.phase = 'healed';
    this.busy = false;
    this.nextButton.setVisible(true);
  }

  private handleNextFriend(): void {
    if (this.phase !== 'healed' || this.busy) {
      return;
    }
    AudioManager.sfx('click');
    this.transitionToNextPatient();
  }

  private wigglePatient(): void {
    if (!this.patientImage?.active) {
      return;
    }
    this.tweens.killTweensOf(this.patientImage);
    this.patientImage.setAngle(0).setY(0);
    this.tweens.add({
      targets: this.patientImage,
      angle: 2.6,
      y: -7,
      duration: 95,
      yoyo: true,
      repeat: 2,
      ease: 'Sine.easeInOut',
      onComplete: () => this.patientImage.setAngle(0).setY(0),
    });
  }

  private shiverPatient(): void {
    if (!this.patientImage?.active) {
      return;
    }
    this.tweens.killTweensOf(this.patientImage);
    this.patientImage.setAngle(0).setY(0);
    this.tweens.add({
      targets: this.patientImage,
      angle: 3,
      duration: 65,
      yoyo: true,
      repeat: 4,
      ease: 'Sine.easeInOut',
      onComplete: () => this.patientImage.setAngle(0),
    });
  }

  private showRewardOverlay(): void {
    if (this.rewardOpen) {
      return;
    }
    this.rewardOpen = true;

    const overlay = this.add.container(0, 0).setDepth(1500);
    const dim = this.add
      .rectangle(640, 360, VIEW.width + 240, VIEW.height + 240, 0x0f172a, 0.42)
      .setInteractive();
    const card = this.add.container(640, 360);

    const graphics = this.add.graphics();
    drawToyPanel(graphics, -330, -228, 660, 456, 40, 0xfffaf0);
    graphics.lineStyle(6, 0x14b8a6, 0.7);
    graphics.strokeRoundedRect(-314, -212, 628, 424, 30);

    const title = gameText(this, 0, -168, '동물 의사 선생님!', {
        fontFamily: FONT,
        fontSize: '38px',
        color: '#14507a',
      })
      .setOrigin(0.5);

    const sticker = getStickerForGame('animal-hospital')!;
    const badge = createStickerBadge(this, sticker, 0, -82, 132);
    badge.setScale(0.2);
    this.tweens.add({
      targets: badge,
      scaleX: 1,
      scaleY: 1,
      duration: 420,
      delay: 140,
      ease: 'Back.easeOut',
    });
    this.tweens.add({
      targets: badge,
      angle: { from: -4, to: 4 },
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    });
    const marcher = createStickerMarcher(this, sticker, 196, -24, 0.9);
    if (marcher) {
      marcher.setFlipX(true).setAlpha(0).setX(250);
      this.tweens.add({ targets: marcher, x: 196, alpha: 1, duration: 420, delay: 260, ease: 'Back.easeOut' });
      this.tweens.add({ targets: marcher, y: marcher.y - 7, duration: 300, delay: 720, yoyo: true, repeat: 4, ease: 'Sine.inOut' });
    }
    const label = gameText(this, 0, -4, '동물 의사 스티커를 받았어요!', {
        fontFamily: FONT,
        fontSize: '22px',
        color: '#0f766e',
      })
      .setOrigin(0.5);
    const message = gameText(this, 0, 30, '동물 친구를 돌봐 줘서 고마워요!', {
        fontFamily: FONT,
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
      '놀이동산으로',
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

    card.add([graphics, title, badge]);
    if (marcher) card.add(marcher);
    card.add([label, message, continueButton, homeButton]);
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
      this.phase = 'healed';
      this.busy = true;
      this.transitionToNextPatient();
    }
  }

  private cleanupOnShutdown(): void {
    this.resetFlowTimers();
    this.clearGuide();
    this.deselectTool(false);
    this.destroyGhost();
    this.clearPatientBubbles();
    this.tweens.killTweensOf(this.patientRoot);
    this.tweens.killTweensOf(this.patientImage);
    this.ambientTweens.forEach((tween) => tween.stop());
    this.ambientTweens = [];
    this.fx.destroy();
    this.progress.destroy();
    this.tray.destroy();
    if (this.rewardFxLayer) {
      this.tweens.killTweensOf(this.rewardFxLayer.list);
    }
    this.rewardOverlay?.destroy(true);
    this.rewardFxLayer?.destroy(true);
    this.rewardOverlay = null;
    this.rewardFxLayer = null;
    this.ghostLayer?.removeAll(true);
  }
}
