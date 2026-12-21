import Phaser from 'phaser';
import { createToolIcon } from './hospitalArt';
import type { PatientDef, ToolId } from './patients';

export interface BooBooVisual {
  layer: Phaser.GameObjects.Container;
  halo: Phaser.GameObjects.Arc;
}

/**
 * Marks the sore spot with one clean translucent circle only. The animal stays
 * fully visible; the speech bubbles explain the problem and the tool to use.
 */
export function createBooBooVisual(
  scene: Phaser.Scene,
  patient: PatientDef,
): BooBooVisual {
  const layer = scene.add.container(0, 0);
  const { x, y } = patient.booBooOffset;
  const halo = scene.add
    .circle(x, y, patient.booBooRadius, 0xff7088, 0.3)
    .setStrokeStyle(4, 0xffffff, 0.55);
  layer.add(halo);
  return { layer, halo };
}

/**
 * Speech bubble describing the patient's trouble, positioned to the left of
 * the animal.
 */
export function createSymptomBubble(
  scene: Phaser.Scene,
  patient: PatientDef,
): Phaser.GameObjects.Container {
  const bubble = scene.add.container(0, 0);
  const g = scene.add.graphics();
  g.fillStyle(0x50617d, 0.1);
  g.fillRoundedRect(-123, -35, 250, 78, 24);
  g.fillStyle(0xffffff, 0.97);
  g.fillTriangle(104, 12, 150, 34, 112, 40);
  g.lineStyle(4, 0x8edfd2, 0.9);
  g.beginPath();
  g.moveTo(104, 12);
  g.lineTo(150, 34);
  g.lineTo(112, 40);
  g.strokePath();
  g.fillStyle(0xffffff, 0.97);
  g.fillRoundedRect(-125, -39, 250, 78, 24);
  g.lineStyle(4, 0x8edfd2, 0.9);
  g.strokeRoundedRect(-125, -39, 250, 78, 24);

  const emoji = scene.add
    .text(-94, 0, patient.symptomEmoji, { fontSize: '32px' })
    .setOrigin(0.5);
  const text = scene.add
    .text(-68, 0, patient.symptomText, {
      fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#14507a',
      lineSpacing: 2,
      wordWrap: { width: 172 },
    })
    .setOrigin(0, 0.5);

  bubble.add([g, emoji, text]);
  return bubble;
}

/**
 * Small speech bubble showing the exact tool needed for the current step.
 */
export function createNeedToolBubble(
  scene: Phaser.Scene,
  toolId: ToolId,
  accent: number,
): Phaser.GameObjects.Container {
  const bubble = scene.add.container(0, 0);
  const g = scene.add.graphics();
  g.fillStyle(0x50617d, 0.1);
  g.fillRoundedRect(-68, -41, 148, 92, 30);
  g.fillStyle(0xfffdf4, 1);
  g.fillTriangle(-62, 12, -110, 34, -66, 40);
  g.lineStyle(5, 0xfacc15, 0.96);
  g.beginPath();
  g.moveTo(-62, 12);
  g.lineTo(-110, 34);
  g.lineTo(-66, 40);
  g.strokePath();
  g.fillStyle(0xfffdf4, 1);
  g.fillRoundedRect(-72, -45, 148, 92, 30);
  g.lineStyle(5, 0xfacc15, 0.96);
  g.strokeRoundedRect(-72, -45, 148, 92, 30);
  g.fillStyle(accent, 0.14);
  g.fillCircle(2, -3, 34);
  g.fillStyle(0xffffff, 0.5);
  g.fillEllipse(-18, -28, 46, 14);

  const icon = createToolIcon(scene, toolId, 60);
  icon.setPosition(2, -5);
  const spark = scene.add
    .text(52, -36, '✨', { fontSize: '20px' })
    .setOrigin(0.5);

  bubble.add([g, icon, spark]);
  return bubble;
}
