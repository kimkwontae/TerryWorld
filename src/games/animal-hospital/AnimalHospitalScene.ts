import Phaser from 'phaser';
import { BaseGameScene } from '../BaseGameScene';
import { SCENE_KEYS } from '../../game/events';
import { applyViewportCamera, VIEW } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { AudioManager } from '../../systems/AudioManager';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { WebAudioBus } from '../../systems/WebAudioBus';
import { completeGame } from '../../systems/RewardManager';
import { Button } from '../../ui/Button';
import { drawToyPanel } from '../../ui/toyPanel';
import {
  createToolIcon,
  drawHospitalBackdrop,
  drawProgressBandage,
} from './hospitalArt';
import {
  HOSPITAL_PATIENTS,
  HOSPITAL_TOOLS,
  type PatientDef,
  type ToolId,
} from './patients';

const PATIENT_HIT = new Phaser.Geom.Rectangle(450, 160, 380, 340);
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

interface ToolSlot {
  root: Phaser.GameObjects.Container;
  hintHalo: Phaser.GameObjects.Graphics;
  selectHalo: Phaser.GameObjects.Graphics;
  icon: Phaser.GameObjects.Container;
  baseScale: number;
}

export class AnimalHospitalScene extends BaseGameScene {
  private fxLayer!: Phaser.GameObjects.Container;
  private ghostLayer!: Phaser.GameObjects.Container;
  private trayRoot!: Phaser.GameObjects.Container;
  private slots = new Map<ToolId, ToolSlot>();
  private progressRoots: Phaser.GameObjects.Container[] = [];
  private progressGraphics: Phaser.GameObjects.Graphics[] = [];
  private patientRoot!: Phaser.GameObjects.Container;
  private patientImage!: Phaser.GameObjects.Image;
  private booBooLayer!: Phaser.GameObjects.Container;
  private patientHit!: Phaser.GameObjects.Rectangle;
  private patientTargetRing!: Phaser.GameObjects.Graphics;
  private patientTargetTween: Phaser.Tweens.Tween | null = null;
  private nextButton!: Button;
  private hintTween: Phaser.Tweens.Tween | null = null;
  private hintTimer: Phaser.Time.TimerEvent | null = null;
  private timers: Phaser.Time.TimerEvent[] = [];
  private flowToken = 0;
  private fxTargets = new Set<object>();
  private ambientTweens: Phaser.Tweens.Tween[] = [];
  private gesture!: ScenePointerGesture;
  private ghost: Phaser.GameObjects.Container | null = null;
  private phase: HospitalPhase = 'idle';
  private currentPatientIndex = -1;
  private currentPatient: PatientDef = HOSPITAL_PATIENTS[0]!;
  private step = 0;
  private visitCount = 0;
  private discovered = new Set<number>();
  private milestoneHandled = false;
  private pendingReward = false;
  private rewardOpen = false;
  private rewardOverlay: Phaser.GameObjects.Container | null = null;
  private rewardFxLayer: Phaser.GameObjects.Container | null = null;
  private selectedToolId: ToolId | null = null;
  private busy = false;

  constructor() {
    super(SCENE_KEYS.ANIMAL_HOSPITAL);
  }

  create(): void {
    AudioManager.playMusic('park');
    applyViewportCamera(this);
    setBackdrop(this, 0xe1f8f1, 0xfff4e3);

    this.resetState();
    drawHospitalBackdrop(this);

    this.fxLayer = this.add.container(0, 0).setDepth(400);
    this.ghostLayer = this.add.container(0, 0).setDepth(500);

    this.patientTargetRing = this.add.graphics().setDepth(120).setVisible(false);
    this.patientTargetRing.setPosition(640, 322);
    this.patientTargetRing.lineStyle(7, 0x2dd4bf, 0.85);
    this.patientTargetRing.strokeEllipse(0, 0, 300, 336);

    this.patientRoot = this.add.container(640, 312).setDepth(100);
    this.booBooLayer = this.add.container(0, 0);

    this.patientHit = this.add
      .rectangle(640, 330, 380, 340, 0xffffff, 0.001)
      .setDepth(150)
      .setInteractive({ useHandCursor: true });
    this.patientHit.on('pointerdown', () => this.handlePatientTap());

    this.createProgress();
    this.createTray();
    this.createNextButton();
    this.setupCommonUi('동물병원');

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
    this.slots = new Map();
    this.progressRoots = [];
    this.progressGraphics = [];
    this.timers = [];
    this.flowToken = 0;
    this.fxTargets.clear();
    this.ambientTweens = [];
    this.ghost = null;
    this.phase = 'idle';
    this.currentPatientIndex = -1;
    this.currentPatient = HOSPITAL_PATIENTS[0]!;
    this.step = 0;
    this.visitCount = 0;
    this.discovered = new Set<number>();
    this.milestoneHandled = false;
    this.pendingReward = false;
    this.rewardOpen = false;
    this.rewardOverlay = null;
    this.rewardFxLayer = null;
    this.selectedToolId = null;
    this.busy = false;
    this.hintTimer = null;
    this.hintTween = null;
    this.patientTargetTween = null;
  }

  private createProgress(): void {
    const layer = this.add.container(0, 0).setDepth(300);
    const graphics = this.add.graphics();
    graphics.fillStyle(0x50617d, 0.08);
    graphics.fillRoundedRect(482, 117, 316, 44, 22);
    graphics.fillStyle(0xffffff, 0.95);
    graphics.fillRoundedRect(478, 112, 324, 46, 23);
    graphics.lineStyle(4, 0x7dd3c7, 0.85);
    graphics.strokeRoundedRect(478, 112, 324, 46, 23);
    layer.add(graphics);

    const count = HOSPITAL_PATIENTS.length;
    for (let index = 0; index < count; index += 1) {
      const x = 640 + (index - (count - 1) / 2) * 48;
      const root = this.add.container(x, 135);
      const badge = this.add.graphics();
      drawProgressBandage(badge, false);
      this.progressGraphics.push(badge);
      this.progressRoots.push(root);
      root.add(badge);
      layer.add(root);
    }
  }

  private createTray(): void {
    this.trayRoot = this.add.container(0, 0).setDepth(310);
    const panel = this.add.graphics();
    drawToyPanel(panel, 92, 554, 1096, 152, 34, 0xfffaf0);
    panel.lineStyle(4, 0x99e6d8, 0.7);
    panel.strokeRoundedRect(102, 564, 1076, 132, 26);
    this.trayRoot.add(panel);

    HOSPITAL_TOOLS.forEach((tool, index) => {
      const x = 190 + index * 180;
      const root = this.add.container(x, 632);

      const background = this.add.graphics();
      background.fillStyle(0x50617d, 0.08);
      background.fillRoundedRect(-78, -48, 160, 108, 24);
      background.fillStyle(0xffffff, 0.97);
      background.fillRoundedRect(-80, -52, 160, 108, 24);
      background.lineStyle(4, 0xd7efe9, 0.95);
      background.strokeRoundedRect(-80, -52, 160, 108, 24);
      background.fillStyle(tool.accent, 0.16);
      background.fillCircle(0, -12, 39);
      background.fillStyle(0xffffff, 0.5);
      background.fillRoundedRect(-66, -46, 132, 18, 9);

      const hintHalo = this.add.graphics().setVisible(false);
      hintHalo.lineStyle(6, 0xfacc15, 0.95);
      hintHalo.strokeRoundedRect(-85, -57, 170, 118, 26);

      const selectHalo = this.add.graphics().setVisible(false);
      selectHalo.lineStyle(6, 0x14b8a6, 0.9);
      selectHalo.strokeRoundedRect(-85, -57, 170, 118, 26);

      const icon = createToolIcon(this, tool.id, 84);
      icon.setPosition(0, -10);
      const baseScale = icon.scaleX;

      const label = this.add
        .text(0, 39, tool.label, {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#1e3a5f',
        })
        .setOrigin(0.5);

      const hit = this.add
        .rectangle(0, -4, 164, 118, 0xffffff, 0.001)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        this.beginToolGesture(pointer, tool.id);
      });

      root.add([background, hintHalo, selectHalo, icon, label, hit]);
      this.trayRoot.add(root);
      this.slots.set(tool.id, {
        root,
        hintHalo,
        selectHalo,
        icon,
        baseScale,
      });
    });
  }

  private createNextButton(): void {
    this.nextButton = new Button(
      this,
      640,
      634,
      380,
      88,
      '다음 친구 🐾',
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

  private fxTween(config: Phaser.Types.Tweens.TweenBuilderConfig): Phaser.Tweens.Tween {
    const rawTargets = config.targets;
    const targets = Array.isArray(rawTargets) ? rawTargets : [rawTargets];
    targets.forEach((target) => {
      if (target && typeof target === 'object') {
        this.fxTargets.add(target as object);
      }
    });
    return this.tweens.add(config);
  }

  private clearFx(): void {
    if (this.fxTargets.size > 0) {
      this.tweens.killTweensOf(Array.from(this.fxTargets));
      this.fxTargets.clear();
    }
    if (this.fxLayer && this.fxLayer.list.length > 0) {
      this.tweens.killTweensOf(this.fxLayer.list);
      this.fxLayer.removeAll(true);
    }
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
    this.clearHint();
    this.deselectTool();
    this.destroyGhost();
    this.clearFx();
    this.nextButton.setVisible(false);
    this.trayRoot.setVisible(true).setAlpha(1);
    this.patientRoot.setScale(1);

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

    this.patientRoot.removeAll(true);
    const shadow = this.add.ellipse(0, 104, 198, 30, 0x50617d, 0.15);
    this.patientImage = this.add
      .image(0, 0, patient.animalKey)
      .setDisplaySize(patient.displaySize, patient.displaySize);
    this.booBooLayer = this.add.container(0, 0);
    this.patientRoot.add([shadow, this.patientImage, this.booBooLayer]);
    this.renderBooBooVisual();

    if (initial) {
      this.patientRoot.setPosition(640, 312).setAlpha(1);
      this.phase = 'treating';
      this.setPatientInput(true);
      this.scheduleHint(1500);
      return;
    }

    this.phase = 'transition';
    this.setPatientInput(false);
    this.patientRoot.setPosition(1230, 312).setAlpha(0);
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
        this.phase = 'treating';
        this.setPatientInput(true);
        this.scheduleHint(1600);
      },
    });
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
    this.clearHint();
    this.deselectTool();
    this.destroyGhost();
    this.setPatientInput(false);
    this.nextButton.setVisible(false);
    this.tweens.killTweensOf(this.patientRoot);
    this.patientRoot.setPosition(640, 312).setScale(1).setAlpha(1);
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
    const heart = this.add
      .image(this.patientRoot.x + 84, this.patientRoot.y - 70, 'heart')
      .setDisplaySize(26, 24)
      .setAlpha(0.95);
    this.fxLayer.add(heart);
    this.fxTween({
      targets: heart,
      y: heart.y - 44,
      alpha: 0,
      duration: 700,
      ease: 'Quad.easeOut',
      onComplete: () => heart.destroy(),
    });
  }

  private beginToolGesture(pointer: Phaser.Input.Pointer, toolId: ToolId): void {
    if (this.phase !== 'treating' || this.busy || this.gesture.active) {
      return;
    }
    AudioManager.sfx('click');
    this.selectTool(toolId);
    const ghost = createToolIcon(this, toolId, 76);
    ghost.setAlpha(0.95);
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
    this.slots.forEach((slot, id) => {
      const selected = id === toolId;
      slot.selectHalo.setVisible(selected);
      this.tweens.killTweensOf(slot.icon);
      this.tweens.add({
        targets: slot.icon,
        y: selected ? -18 : -10,
        scaleX: slot.baseScale * (selected ? 1.06 : 1),
        scaleY: slot.baseScale * (selected ? 1.06 : 1),
        duration: 140,
        ease: 'Back.easeOut',
      });
    });
    this.patientTargetRing.setVisible(true);
  }

  private deselectTool(): void {
    this.selectedToolId = null;
    this.slots.forEach((slot) => {
      slot.selectHalo.setVisible(false);
      this.tweens.killTweensOf(slot.icon);
      this.tweens.add({
        targets: slot.icon,
        y: -10,
        scaleX: slot.baseScale,
        scaleY: slot.baseScale,
        duration: 130,
        ease: 'Quad.easeOut',
      });
    });
    this.patientTargetRing.setVisible(false);
    this.patientTargetRing.setScale(1).setAlpha(0.75);
  }

  private clearHint(): void {
    if (this.hintTimer) {
      this.hintTimer.remove(false);
      this.hintTimer = null;
    }
    if (this.hintTween) {
      this.hintTween.stop();
      this.hintTween = null;
    }
    this.slots.forEach((slot) => {
      slot.hintHalo.setVisible(false).setScale(1).setAlpha(1);
    });
  }

  private scheduleHint(delay = 1600): void {
    if (this.hintTimer) {
      this.hintTimer.remove(false);
      this.hintTimer = null;
    }
    if (this.hintTween) {
      this.hintTween.stop();
      this.hintTween = null;
    }
    this.slots.forEach((slot) => slot.hintHalo.setVisible(false));
    this.hintTimer = this.later(delay, () => {
      this.hintTimer = null;
      if (this.phase !== 'treating') {
        return;
      }
      if (this.busy) {
        this.scheduleHint(500);
        return;
      }
      this.showHint();
    });
  }

  private showHint(): void {
    const toolId = this.currentPatient.needs[this.step];
    if (!toolId) {
      return;
    }
    const slot = this.slots.get(toolId);
    if (!slot) {
      return;
    }
    slot.hintHalo.setVisible(true).setScale(1).setAlpha(0.95);
    this.hintTween = this.tweens.add({
      targets: slot.hintHalo,
      scaleX: 1.05,
      scaleY: 1.05,
      alpha: 0.45,
      duration: 520,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private applyTool(toolId: ToolId): void {
    if (this.phase !== 'treating' || this.busy) {
      return;
    }
    const expected = this.currentPatient.needs[this.step];
    const correct = expected === toolId;
    this.busy = true;
    this.clearHint();
    this.deselectTool();
    this.destroyGhost();
    this.playToolEffect(toolId, correct);

    if (correct) {
      this.step += 1;
      WebAudioBus.sparkle(0.55);
      this.spawnBurst(
        this.patientRoot.x + this.currentPatient.booBooOffset.x,
        this.patientRoot.y + this.currentPatient.booBooOffset.y,
        [0xffd93d, 0x5eead4, 0xffffff],
        6,
        58,
      );
      this.renderBooBooVisual();
      if (this.step >= this.currentPatient.needs.length) {
        this.later(340, () => this.healPatient());
      } else {
        this.later(380, () => {
          this.busy = false;
          if (this.phase === 'treating') {
            this.scheduleHint(1600);
          }
        });
      }
    } else {
      this.later(420, () => {
        this.busy = false;
        if (this.phase === 'treating') {
          this.scheduleHint(1100);
        }
      });
    }
  }

  private playToolEffect(toolId: ToolId, correct: boolean): void {
    const px = this.patientRoot.x;
    const py = this.patientRoot.y;
    const offset = this.currentPatient.booBooOffset;
    const tx = px + offset.x;
    const ty = py + offset.y;

    switch (toolId) {
      case 'stethoscope': {
        const icon = createToolIcon(this, toolId, 92);
        const base = icon.scaleX;
        icon.setPosition(px - 18, py + 16).setScale(base * 0.5).setAlpha(0.3);
        this.fxLayer.add(icon);
        this.fxTween({
          targets: icon,
          scaleX: base,
          scaleY: base,
          alpha: 1,
          duration: 220,
          ease: 'Back.easeOut',
          onComplete: () => {
            this.fxTween({
              targets: icon,
              y: icon.y - 8,
              duration: 460,
              delay: 180,
              ease: 'Sine.easeInOut',
              onComplete: () => {
                this.fxTween({
                  targets: icon,
                  alpha: 0,
                  duration: 260,
                  onComplete: () => icon.destroy(),
                });
              },
            });
          },
        });
        this.spawnRing(px, py + 12, 0x38bdf8);
        this.later(180, () => this.spawnRing(px, py + 12, 0x38bdf8));
        WebAudioBus.heartbeat(0.85);
        this.wigglePatient();
        break;
      }
      case 'bandage': {
        const icon = createToolIcon(this, toolId, 96);
        const base = icon.scaleX;
        const bx = px + Phaser.Math.Between(-70, 70);
        const by = py + Phaser.Math.Between(-70, 40);
        icon
          .setPosition(bx, by - 92)
          .setScale(base * 0.5)
          .setAlpha(0.3)
          .setAngle(Phaser.Math.Between(-22, 22));
        this.fxLayer.add(icon);
        this.fxTween({
          targets: icon,
          y: by,
          scaleX: base,
          scaleY: base,
          alpha: 1,
          duration: 210,
          ease: 'Back.easeOut',
          onComplete: () => {
            this.fxTween({
              targets: icon,
              alpha: 0,
              duration: 240,
              delay: 560,
              onComplete: () => icon.destroy(),
            });
          },
        });
        AudioManager.sfx('pop');
        WebAudioBus.boing(0.35);
        this.wigglePatient();
        break;
      }
      case 'icepack': {
        const icon = createToolIcon(this, toolId, 90);
        const base = icon.scaleX;
        icon.setPosition(tx, ty - 90).setScale(base * 0.55).setAlpha(0.35);
        this.fxLayer.add(icon);
        this.fxTween({
          targets: icon,
          y: ty,
          scaleX: base,
          scaleY: base,
          alpha: 1,
          duration: 220,
          ease: 'Back.easeOut',
          onComplete: () => {
            this.fxTween({
              targets: icon,
              y: ty - 8,
              duration: 500,
              delay: 100,
              ease: 'Sine.easeInOut',
              onComplete: () => {
                this.fxTween({
                  targets: icon,
                  alpha: 0,
                  duration: 250,
                  onComplete: () => icon.destroy(),
                });
              },
            });
          },
        });
        this.spawnBurst(tx, ty, [0x93c5fd, 0xffffff, 0x38bdf8], 7, 58);
        WebAudioBus.ice(0.85);
        this.shiverPatient();
        break;
      }
      case 'comb': {
        const icon = createToolIcon(this, toolId, 88);
        icon.setPosition(px - 108, py - 46).setAngle(-24);
        this.fxLayer.add(icon);
        this.fxTween({
          targets: icon,
          x: px + 108,
          duration: 145,
          yoyo: true,
          repeat: 1,
          ease: 'Sine.easeInOut',
        });
        this.fxTween({
          targets: icon,
          alpha: 0,
          delay: 540,
          duration: 260,
          onComplete: () => icon.destroy(),
        });
        WebAudioBus.comb(0.85);
        this.wigglePatient();
        if (!correct) {
          this.spawnSmokePuffs(px, py - 60, 3, 0xffffff, 0.8);
        }
        break;
      }
      case 'toothbrush': {
        const icon = createToolIcon(this, toolId, 86);
        icon.setPosition(tx - 26, ty + 4);
        this.fxLayer.add(icon);
        this.fxTween({
          targets: icon,
          x: tx + 22,
          duration: 80,
          yoyo: true,
          repeat: 3,
          ease: 'Sine.easeInOut',
        });
        this.fxTween({
          targets: icon,
          alpha: 0,
          delay: 620,
          duration: 250,
          onComplete: () => icon.destroy(),
        });
        this.spawnBubbles(tx, ty + 4);
        WebAudioBus.comb(0.5);
        this.wigglePatient();
        break;
      }
      case 'feather': {
        const icon = createToolIcon(this, toolId, 84);
        const base = icon.scaleX;
        icon.setPosition(tx + 14, ty - 36).setAngle(-20).setScale(base * 0.6);
        this.fxLayer.add(icon);
        this.fxTween({
          targets: icon,
          scaleX: base,
          scaleY: base,
          angle: 18,
          duration: 230,
          yoyo: true,
          repeat: 1,
          ease: 'Sine.easeInOut',
        });
        this.fxTween({
          targets: icon,
          alpha: 0,
          delay: 580,
          duration: 240,
          onComplete: () => icon.destroy(),
        });
        WebAudioBus.feather(0.85);
        this.wigglePatient();
        if (correct && this.currentPatient.id === 'elephant') {
          this.later(360, () => {
            if (this.phase !== 'treating') {
              return;
            }
            AudioManager.sfx('whoosh');
            WebAudioBus.sneeze(0.75);
            this.spawnConfetti(px - 54, py + 26, 26);
            this.spawnBurst(px - 54, py + 26, PARTICLE_COLORS, 10, 85);
          });
        } else if (correct && this.currentPatient.id === 'rabbit') {
          this.later(320, () => {
            this.spawnBurst(px, py - 44, [0xfbcfe8, 0xffffff, 0x5eead4], 7, 62);
          });
        }
        break;
      }
    }
  }

  private healPatient(): void {
    if (this.phase !== 'treating') {
      return;
    }
    this.phase = 'healed';
    this.busy = true;
    this.clearHint();
    this.deselectTool();
    this.destroyGhost();
    this.setPatientInput(false);
    this.booBooLayer.removeAll(true);

    AudioManager.sfx('success');
    WebAudioBus.sparkle(0.85);
    this.tweens.killTweensOf(this.patientImage);
    this.patientImage.setAngle(0).setY(0);
    this.tweens.killTweensOf(this.patientRoot);
    this.patientRoot.setPosition(640, 312).setScale(1).setAlpha(1);
    this.tweens.add({
      targets: this.patientRoot,
      y: 282,
      duration: 170,
      yoyo: true,
      repeat: 1,
      ease: 'Quad.easeOut',
      onComplete: () => this.patientRoot.setY(312),
    });
    this.spawnBurst(640, 294, PARTICLE_COLORS, 16, 100);
    this.spawnConfetti(640, 250, 24);
    this.spawnSmokePuffs(640, 372, 3, 0xffffff, 0.7);
    this.showStamp();

    if (
      this.currentPatientIndex >= 0 &&
      !this.discovered.has(this.currentPatientIndex)
    ) {
      this.discovered.add(this.currentPatientIndex);
      this.lightProgress(this.currentPatientIndex);
      if (
        this.discovered.size === HOSPITAL_PATIENTS.length &&
        !this.milestoneHandled
      ) {
        this.milestoneHandled = true;
        this.pendingReward = true;
      }
    }

    this.trayRoot.setVisible(false);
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

  private lightProgress(index: number): void {
    const root = this.progressRoots[index];
    const graphics = this.progressGraphics[index];
    if (!root || !graphics) {
      return;
    }
    drawProgressBandage(graphics, true);
    this.tweens.add({
      targets: root,
      scaleX: 1.38,
      scaleY: 1.38,
      duration: 150,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => root.setScale(1),
    });
    const noteIndex = Phaser.Math.Clamp(this.discovered.size - 1, 0, 7);
    this.later(90, () => WebAudioBus.note(noteIndex, 0.45));
  }

  private renderBooBooVisual(): void {
    this.booBooLayer.removeAll(true);
    const g = this.add.graphics();
    const { x, y } = this.currentPatient.booBooOffset;
    const step = this.step;

    const miniStar = (
      cx: number,
      cy: number,
      outer: number,
      color: number,
      alpha = 1,
    ): void => {
      const points: Phaser.Geom.Point[] = [];
      for (let index = 0; index < 10; index += 1) {
        const angle = -Math.PI / 2 + (index * Math.PI) / 5;
        const radius = index % 2 === 0 ? outer : outer * 0.45;
        points.push(
          new Phaser.Geom.Point(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius),
        );
      }
      g.fillStyle(color, alpha);
      g.fillPoints(points, true);
    };

    switch (this.currentPatient.booBoo) {
      case 'itch': {
        if (step === 0) {
          g.lineStyle(5, 0xf472b6, 0.95);
          for (let index = 0; index < 3; index += 1) {
            const ox = x - 22 + index * 18;
            g.beginPath();
            g.moveTo(ox, y - 18);
            g.lineTo(ox + 8, y - 9);
            g.lineTo(ox - 4, y);
            g.lineTo(ox + 8, y + 9);
            g.lineTo(ox, y + 18);
            g.strokePath();
          }
          g.fillStyle(0xfb7185, 0.9);
          g.fillCircle(x, y, 10);
          g.fillStyle(0xffffff, 0.65);
          g.fillCircle(x - 3, y - 3, 3.5);
          miniStar(x + 34, y - 28, 9, 0xfde047, 0.95);
        }
        break;
      }
      case 'splinter': {
        if (step === 0) {
          g.fillStyle(0xfb7185, 0.92);
          g.fillCircle(x, y, 22);
          g.fillStyle(0xfecdd3, 0.85);
          g.fillCircle(x - 5, y - 5, 10);
          g.lineStyle(5, 0x92400e, 1);
          g.lineBetween(x + 2, y + 2, x + 31, y - 24);
          g.fillStyle(0x78350f, 1);
          g.fillCircle(x + 2, y + 2, 6);
          miniStar(x - 26, y - 22, 9, 0xfde047, 0.95);
        } else if (step === 1) {
          g.fillStyle(0xbfdbfe, 0.88);
          g.fillCircle(x, y, 19);
          g.lineStyle(4, 0x60a5fa, 0.85);
          g.strokeCircle(x, y, 19);
          g.fillStyle(0xffffff, 0.75);
          g.fillCircle(x - 5, y - 5, 7);
          g.lineStyle(3, 0xffffff, 0.95);
          g.lineBetween(x + 26, y - 14, x + 36, y - 22);
          g.lineBetween(x + 29, y - 5, x + 41, y - 7);
        }
        break;
      }
      case 'tangle': {
        if (step === 0) {
          g.lineStyle(5, 0x92400e, 0.75);
          g.strokeCircle(x - 46, y - 22, 22);
          g.strokeCircle(x + 46, y - 22, 22);
          g.strokeCircle(x - 20, y - 42, 20);
          g.strokeCircle(x + 20, y - 40, 20);
          g.lineStyle(4, 0x78350f, 0.7);
          g.lineBetween(x - 62, y - 4, x - 24, y - 24);
          g.lineBetween(x + 62, y - 4, x + 22, y - 20);
          g.lineBetween(x - 8, y - 22, x + 8, y - 2);
          miniStar(x - 72, y - 48, 10, 0xfde047, 0.9);
        } else if (step === 1) {
          g.lineStyle(4, 0xfb923c, 0.7);
          g.strokeCircle(x - 48, y - 22, 14);
          g.strokeCircle(x + 48, y - 22, 14);
          g.strokeCircle(x - 20, y - 42, 13);
          g.strokeCircle(x + 20, y - 40, 13);
          g.fillStyle(0xf472b6, 1);
          g.fillEllipse(x - 10, y - 44, 18, 26);
          g.fillEllipse(x + 10, y - 44, 18, 26);
          g.fillCircle(x, y - 44, 7);
          miniStar(x + 30, y - 65, 9, 0xffffff, 0.9);
        }
        break;
      }
      case 'candy': {
        if (step === 0) {
          g.fillStyle(0xf472b6, 1);
          g.fillRoundedRect(x - 16, y - 11, 32, 22, 8);
          g.fillTriangle(x - 16, y - 8, x - 35, y - 17, x - 35, y + 15);
          g.fillTriangle(x + 16, y - 8, x + 35, y - 17, x + 35, y + 15);
          g.fillStyle(0xffffff, 0.65);
          g.fillRoundedRect(x - 8, y - 6, 11, 6, 3);
          miniStar(x - 30, y - 26, 8, 0xfde047, 0.95);
          miniStar(x + 34, y + 20, 7, 0xfde047, 0.9);
        } else if (step === 1) {
          miniStar(x - 22, y - 22, 11, 0xffffff, 0.95);
          miniStar(x + 28, y - 16, 9, 0xfde047, 0.95);
          miniStar(x + 6, y - 34, 8, 0x5eead4, 0.95);
        }
        break;
      }
      case 'bump': {
        if (step === 0) {
          g.fillStyle(0xfb7185, 0.92);
          g.fillCircle(x, y, 24);
          g.fillStyle(0xfecdd3, 0.85);
          g.fillCircle(x - 5, y - 5, 12);
          g.lineStyle(3, 0xf43f5e, 0.6);
          g.strokeCircle(x, y, 24);
          miniStar(x - 34, y - 18, 10, 0xfde047, 0.95);
          miniStar(x + 34, y + 4, 8, 0xffffff, 0.9);
        } else if (step === 1) {
          g.fillStyle(0xbfdbfe, 0.9);
          g.fillCircle(x, y, 20);
          g.lineStyle(4, 0x60a5fa, 0.85);
          g.strokeCircle(x, y, 20);
          g.fillStyle(0xffffff, 0.75);
          g.fillCircle(x - 5, y - 5, 7);
          g.lineStyle(3, 0xffffff, 0.95);
          g.lineBetween(x + 28, y - 14, x + 38, y - 22);
          g.lineBetween(x + 31, y - 4, x + 43, y - 6);
        }
        break;
      }
      case 'hiccup': {
        const rings = step === 0 ? 3 : 2;
        g.lineStyle(4, 0x7dd3fc, 0.95);
        for (let index = 0; index < rings; index += 1) {
          g.strokeCircle(x + 24 + index * 15, y - 22 - index * 17, 6 + index * 2);
        }
        if (step === 1) {
          g.fillStyle(0xf472b6, 0.9);
          g.fillCircle(x + 66, y - 60, 8);
          g.fillCircle(x + 77, y - 60, 8);
          g.fillTriangle(x + 64, y - 56, x + 79, y - 56, x + 71, y - 42);
        }
        break;
      }
    }

    this.booBooLayer.add(g);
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

  private showStamp(): void {
    const stamp = this.add.container(760, 264).setAngle(-10).setScale(0.2);
    const g = this.add.graphics();
    g.fillStyle(0x50617d, 0.12);
    g.fillRoundedRect(-112, -36, 232, 86, 24);
    g.fillStyle(0xffffff, 0.96);
    g.fillRoundedRect(-116, -42, 232, 86, 24);
    g.lineStyle(6, 0xef4444, 0.9);
    g.strokeRoundedRect(-116, -42, 232, 86, 24);
    g.lineStyle(2, 0xef4444, 0.45);
    g.strokeRoundedRect(-105, -31, 210, 64, 17);
    const text = this.add
      .text(0, 0, '❤ 낫았어요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '29px',
        fontStyle: 'bold',
        color: '#e11d48',
      })
      .setOrigin(0.5);
    stamp.add([g, text]);
    this.fxLayer.add(stamp);
    this.fxTween({
      targets: stamp,
      scaleX: 1,
      scaleY: 1,
      duration: 260,
      ease: 'Back.easeOut',
    });
  }

  private spawnBurst(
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
      this.fxLayer.add(star);
      this.fxTween({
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

  private spawnConfetti(x: number, y: number, count = 24): void {
    for (let index = 0; index < count; index += 1) {
      const color = PARTICLE_COLORS[index % PARTICLE_COLORS.length] ?? 0xffffff;
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const distance = Phaser.Math.Between(80, 280);
      let piece: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle;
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
        piece = this.add
          .image(x, y, 'star')
          .setDisplaySize(Phaser.Math.Between(14, 24), Phaser.Math.Between(14, 24))
          .setTint(color);
      }
      piece.setAngle(Phaser.Math.Between(0, 180));
      this.fxLayer.add(piece);
      this.fxTween({
        targets: piece,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance + Phaser.Math.Between(20, 100),
        angle: piece.angle + Phaser.Math.Between(-360, 360),
        alpha: 0,
        duration: Phaser.Math.Between(560, 920),
        ease: 'Quad.easeOut',
        onComplete: () => piece.destroy(),
      });
    }
  }

  private spawnSmokePuffs(
    x: number,
    y: number,
    count = 3,
    tint = 0xffffff,
    scale = 0.8,
  ): void {
    for (let index = 0; index < count; index += 1) {
      const size = Phaser.Math.Between(34, 52) * scale;
      const puff = this.add
        .image(x + Phaser.Math.Between(-20, 20), y + Phaser.Math.Between(-12, 12), 'smoke')
        .setDisplaySize(size, size)
        .setTint(tint)
        .setAlpha(0.8);
      const base = puff.scaleX;
      puff.setScale(base * 0.45);
      this.fxLayer.add(puff);
      this.fxTween({
        targets: puff,
        x: puff.x + Phaser.Math.Between(-42, 42),
        y: puff.y - Phaser.Math.Between(16, 46),
        scaleX: base * 1.25,
        scaleY: base * 1.25,
        alpha: 0,
        duration: Phaser.Math.Between(420, 640),
        delay: index * 35,
        ease: 'Quad.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }

  private spawnRing(x: number, y: number, color: number): void {
    const ring = this.add
      .circle(x, y, 28, 0xffffff, 0)
      .setStrokeStyle(5, color, 0.85);
    this.fxLayer.add(ring);
    this.fxTween({
      targets: ring,
      scaleX: 2.1,
      scaleY: 2.1,
      alpha: 0,
      duration: 560,
      ease: 'Quad.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  private spawnBubbles(x: number, y: number): void {
    for (let index = 0; index < 6; index += 1) {
      const bubble = this.add
        .circle(
          x + Phaser.Math.Between(-32, 32),
          y + Phaser.Math.Between(-20, 20),
          Phaser.Math.Between(5, 11),
          0xffffff,
          0.45,
        )
        .setStrokeStyle(2, 0x7dd3fc, 0.85);
      this.fxLayer.add(bubble);
      this.fxTween({
        targets: bubble,
        x: bubble.x + Phaser.Math.Between(-26, 26),
        y: bubble.y - Phaser.Math.Between(22, 52),
        alpha: 0,
        duration: Phaser.Math.Between(450, 700),
        ease: 'Quad.easeOut',
        onComplete: () => bubble.destroy(),
      });
    }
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

    const title = this.add
      .text(0, -168, '🎉 동물 의사 선생님!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '38px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0.5);

    const stickerBg = this.add.graphics();
    stickerBg.fillStyle(0xd7fff7, 1);
    stickerBg.fillCircle(0, -82, 66);
    stickerBg.lineStyle(6, 0x14b8a6, 0.95);
    stickerBg.strokeCircle(0, -82, 66);
    stickerBg.fillStyle(0xffffff, 0.45);
    stickerBg.fillCircle(-18, -102, 20);

    const icon = this.add.image(0, -82, 'icon-hospital').setDisplaySize(94, 94);
    const label = this.add
      .text(0, -4, '동물 의사 스티커를 받았어요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#0f766e',
      })
      .setOrigin(0.5);
    const message = this.add
      .text(0, 30, '6마리 동물 친구를 모두 고쳤어요!', {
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
      this.phase = 'healed';
      this.busy = true;
      this.transitionToNextPatient();
    }
  }

  private cleanupOnShutdown(): void {
    this.resetFlowTimers();
    this.clearHint();
    this.destroyGhost();
    this.clearFx();
    this.ambientTweens.forEach((tween) => tween.stop());
    this.ambientTweens = [];
    if (this.rewardFxLayer) {
      this.tweens.killTweensOf(this.rewardFxLayer.list);
    }
    this.rewardOverlay?.destroy(true);
    this.rewardFxLayer?.destroy(true);
    this.rewardOverlay = null;
    this.rewardFxLayer = null;
    if (this.patientTargetTween) {
      this.patientTargetTween.stop();
      this.patientTargetTween = null;
    }
  }
}
