import Phaser from 'phaser';
import { drawToyPanel } from '../../ui/toyPanel';
import {
  createToolIcon,
  drawProgressBandage,
  drawToolSlotBackground,
} from './hospitalArt';
import {
  HOSPITAL_PATIENTS,
  HOSPITAL_TOOLS,
  type ToolId,
} from './patients';

export class HospitalProgress {
  private readonly layer: Phaser.GameObjects.Container;
  private readonly roots: Phaser.GameObjects.Container[] = [];
  private readonly graphics: Phaser.GameObjects.Graphics[] = [];

  constructor(private readonly scene: Phaser.Scene) {
    this.layer = scene.add.container(0, 0).setDepth(300);
    const panel = scene.add.graphics();
    panel.fillStyle(0x50617d, 0.08);
    panel.fillRoundedRect(470, 112, 352, 52, 26);
    panel.fillStyle(0xffffff, 0.96);
    panel.fillRoundedRect(465, 106, 350, 52, 26);
    panel.lineStyle(4, 0x7dd3c7, 0.85);
    panel.strokeRoundedRect(465, 106, 350, 52, 26);
    this.layer.add(panel);

    const count = HOSPITAL_PATIENTS.length;
    for (let index = 0; index < count; index += 1) {
      const x = 640 + (index - (count - 1) / 2) * 50;
      const root = scene.add.container(x, 132);
      const badge = scene.add.graphics();
      drawProgressBandage(badge, false);
      this.graphics.push(badge);
      this.roots.push(root);
      root.add(badge);
      this.layer.add(root);
    }
  }

  light(index: number): void {
    const root = this.roots[index];
    const badge = this.graphics[index];
    if (!root || !badge) {
      return;
    }
    drawProgressBandage(badge, true);
    this.scene.tweens.add({
      targets: root,
      scaleX: 1.36,
      scaleY: 1.36,
      duration: 150,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => root.setScale(1),
    });
  }

  destroy(): void {
    this.layer.destroy(true);
  }
}

interface TraySlot {
  tool: (typeof HOSPITAL_TOOLS)[number];
  root: Phaser.GameObjects.Container;
  hintHalo: Phaser.GameObjects.Graphics;
  selectHalo: Phaser.GameObjects.Graphics;
  arrow: Phaser.GameObjects.Graphics;
  icon: Phaser.GameObjects.Container;
  baseScale: number;
  selected: boolean;
  guided: boolean;
}

export type PromptEmphasis = 'normal' | 'select' | 'oops';

export class HospitalTray {
  private readonly layer: Phaser.GameObjects.Container;
  private readonly slots = new Map<ToolId, TraySlot>();
  private readonly guideTweens: Phaser.Tweens.Tween[] = [];
  private readonly promptText: Phaser.GameObjects.Text;
  private readonly promptBackground: Phaser.GameObjects.Graphics;

  constructor(
    private readonly scene: Phaser.Scene,
    onToolPointerDown: (pointer: Phaser.Input.Pointer, toolId: ToolId) => void,
  ) {
    this.layer = scene.add.container(0, 0).setDepth(310);

    const panel = scene.add.graphics();
    drawToyPanel(panel, 88, 552, 1104, 154, 34, 0xfffcf6);
    panel.lineStyle(4, 0x99e6d8, 0.75);
    panel.strokeRoundedRect(98, 562, 1084, 134, 26);
    this.layer.add(panel);

    HOSPITAL_TOOLS.forEach((tool, index) => {
      const x = 190 + index * 180;
      const root = scene.add.container(x, 634);

      const background = scene.add.graphics();
      drawToolSlotBackground(background, tool.accent);

      const hintHalo = scene.add.graphics().setVisible(false);
      hintHalo.lineStyle(6, 0xfacc15, 0.95);
      hintHalo.strokeRoundedRect(-85, -57, 170, 118, 27);

      const selectHalo = scene.add.graphics().setVisible(false);
      selectHalo.lineStyle(5, 0x14b8a6, 0.95);
      selectHalo.strokeRoundedRect(-82, -54, 164, 112, 24);

      const arrow = scene.add.graphics().setVisible(false);
      arrow.fillStyle(0xffffff, 0.98);
      arrow.fillTriangle(-13, -75, 13, -75, 0, -58);
      arrow.lineStyle(3, 0xeab308, 0.95);
      arrow.strokeTriangle(-13, -75, 13, -75, 0, -58);

      const icon = createToolIcon(scene, tool.id, 88);
      icon.setPosition(0, -10);
      const baseScale = icon.scaleX;

      const label = scene.add
        .text(0, 39, tool.label, {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '17px',
          fontStyle: 'bold',
          color: '#1e3a5f',
        })
        .setOrigin(0.5);

      const hit = scene.add
        .rectangle(0, -2, 164, 118, 0xffffff, 0.001)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        onToolPointerDown(pointer, tool.id);
      });

      root.add([background, hintHalo, selectHalo, arrow, icon, label, hit]);
      this.layer.add(root);
      this.slots.set(tool.id, {
        tool,
        root,
        hintHalo,
        selectHalo,
        arrow,
        icon,
        baseScale,
        selected: false,
        guided: false,
      });
    });

    this.promptBackground = scene.add.graphics();
    this.promptText = scene.add
      .text(0, 0, '', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0.5);
    const promptRoot = scene.add.container(640, 526, [
      this.promptBackground,
      this.promptText,
    ]);
    this.layer.add(promptRoot);
    this.setPrompt('도구를 골라 동물을 눌러요!');
  }

  setPrompt(text: string, emphasis: PromptEmphasis = 'normal'): void {
    this.promptText.setText(text);
    this.promptText.setColor(
      emphasis === 'oops'
        ? '#b45309'
        : emphasis === 'select'
          ? '#0f766e'
          : '#14507a',
    );
    const width = Math.max(360, Math.min(660, this.promptText.width + 76));
    const left = -width / 2;
    const background = this.promptBackground;
    background.clear();
    background.fillStyle(0x50617d, 0.09);
    background.fillRoundedRect(left, -15, width, 40, 20);
    background.fillStyle(0xffffff, 0.96);
    background.fillRoundedRect(left, -19, width, 38, 19);
    background.lineStyle(4, emphasis === 'oops' ? 0xfbbf24 : 0x99e6d8, 0.9);
    background.strokeRoundedRect(left, -19, width, 38, 19);
  }

  setSelected(toolId: ToolId | null): void {
    this.slots.forEach((slot, id) => {
      slot.selected = id === toolId;
      slot.selectHalo.setVisible(slot.selected);
      this.refreshIconTransform(slot);
    });
  }

  showGuide(toolId: ToolId | null): void {
    this.guideTweens.forEach((tween) => tween.stop());
    this.guideTweens.length = 0;
    this.slots.forEach((slot) => {
      slot.guided = false;
      slot.hintHalo.setVisible(false).setScale(1).setAlpha(1);
      slot.arrow.setVisible(false).setY(0);
    });
    if (!toolId) {
      this.slots.forEach((slot) => this.refreshIconTransform(slot));
      return;
    }
    const target = this.slots.get(toolId);
    if (!target) {
      return;
    }
    target.guided = true;
    target.hintHalo.setVisible(true).setScale(1).setAlpha(0.95);
    target.arrow.setVisible(true).setY(0);
    this.guideTweens.push(
      this.scene.tweens.add({
        targets: target.hintHalo,
        scaleX: 1.045,
        scaleY: 1.045,
        alpha: 0.5,
        duration: 520,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      }),
      this.scene.tweens.add({
        targets: target.arrow,
        y: 4,
        duration: 420,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      }),
    );
    this.refreshIconTransform(target);
  }

  private refreshIconTransform(slot: TraySlot): void {
    const y = slot.selected ? -19 : slot.guided ? -15 : -10;
    const scaleFactor = slot.selected ? 1.07 : slot.guided ? 1.05 : 1;
    this.scene.tweens.killTweensOf(slot.icon);
    this.scene.tweens.add({
      targets: slot.icon,
      y,
      scaleX: slot.baseScale * scaleFactor,
      scaleY: slot.baseScale * scaleFactor,
      duration: 150,
      ease: 'Back.easeOut',
    });
  }

  setVisible(visible: boolean): void {
    this.layer.setVisible(visible);
  }

  destroy(): void {
    this.guideTweens.forEach((tween) => tween.stop());
    this.guideTweens.length = 0;
    this.layer.destroy(true);
  }
}
