import Phaser from 'phaser';
import { createToolIcon } from './hospitalArt';
import type { PatientDef, ToolId } from './patients';

export interface BooBooVisual {
  layer: Phaser.GameObjects.Container;
  halo: Phaser.GameObjects.Arc | null;
}

function drawMiniStar(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  outer: number,
  color: number,
  alpha = 1,
): void {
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
}

function drawCoolSparkle(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
): void {
  g.lineStyle(6, 0xffffff, 0.95);
  g.lineBetween(x - 12, y, x + 12, y);
  g.lineBetween(x, y - 12, x, y + 12);
  g.lineStyle(3, 0x60a5fa, 0.95);
  g.lineBetween(x - 12, y, x + 12, y);
  g.lineBetween(x, y - 12, x, y + 12);
}

/**
 * Draws the visible "where it hurts" layer on top of the patient. The halo is
 * returned separately so the scene can gently pulse it.
 */
export function createBooBooVisual(
  scene: Phaser.Scene,
  patient: PatientDef,
  step: number,
): BooBooVisual {
  const layer = scene.add.container(0, 0);
  const { x, y } = patient.booBooOffset;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  let halo: Phaser.GameObjects.Arc | null = null;

  const makeHalo = (radius: number): void => {
    halo = scene.add
      .circle(x, y, radius, 0xff8fa3, 0.2)
      .setStrokeStyle(5, 0xffffff, 0.9);
  };

  switch (patient.booBoo) {
    case 'itch': {
      if (step === 0) {
        makeHalo(44);
        // Itchy red trunk tip with tickle waves.
        g.fillStyle(0xffffff, 0.96);
        g.fillCircle(x, y, 21);
        g.fillStyle(0xfb7185, 1);
        g.fillCircle(x, y, 16);
        g.fillStyle(0xfecdd3, 0.9);
        g.fillCircle(x - 5, y - 5, 6);
        const waves: Array<[number, number]> = [
          [x - 34, y - 12],
          [x - 38, y + 6],
          [x - 28, y + 22],
        ];
        waves.forEach(([wx, wy]) => {
          g.lineStyle(8, 0xffffff, 0.95);
          g.beginPath();
          g.moveTo(wx, wy);
          g.lineTo(wx + 9, wy + 7);
          g.lineTo(wx + 1, wy + 13);
          g.lineTo(wx + 10, wy + 20);
          g.strokePath();
          g.lineStyle(4, 0xf472b6, 1);
          g.beginPath();
          g.moveTo(wx, wy);
          g.lineTo(wx + 9, wy + 7);
          g.lineTo(wx + 1, wy + 13);
          g.lineTo(wx + 10, wy + 20);
          g.strokePath();
        });
        drawMiniStar(g, x + 22, y - 26, 10, 0xfde047, 0.98);
      }
      break;
    }
    case 'splinter': {
      makeHalo(44);
      if (step === 0) {
        g.fillStyle(0xffffff, 0.96);
        g.fillCircle(x, y, 30);
        g.fillStyle(0xfb7185, 1);
        g.fillCircle(x, y, 24);
        g.fillStyle(0xfecdd3, 0.9);
        g.fillCircle(x - 6, y - 6, 11);
        g.lineStyle(4, 0xf43f5e, 0.6);
        g.strokeCircle(x, y, 24);
        // Splinter with a bright white outline so it reads at a glance.
        g.lineStyle(11, 0xffffff, 0.98);
        g.lineBetween(x + 2, y + 2, x + 33, y - 24);
        g.lineStyle(5, 0x92400e, 1);
        g.lineBetween(x + 2, y + 2, x + 33, y - 24);
        g.fillStyle(0xffffff, 0.98);
        g.fillCircle(x + 2, y + 2, 8);
        g.fillStyle(0x78350f, 1);
        g.fillCircle(x + 2, y + 2, 4.5);
        drawMiniStar(g, x - 32, y - 26, 10, 0xfde047, 0.98);
      } else {
        g.fillStyle(0xffffff, 0.96);
        g.fillCircle(x, y, 25);
        g.fillStyle(0xbfdbfe, 1);
        g.fillCircle(x, y, 20);
        g.fillStyle(0xffffff, 0.8);
        g.fillCircle(x - 5, y - 5, 7);
        g.lineStyle(4, 0x60a5fa, 0.9);
        g.strokeCircle(x, y, 20);
        drawCoolSparkle(g, x + 30, y - 18);
        drawMiniStar(g, x - 26, y - 20, 8, 0xffffff, 0.95);
      }
      break;
    }
    case 'tangle': {
      makeHalo(54);
      if (step === 0) {
        // Tangled mane loops, outlined in white.
        const loops: Array<[number, number, number]> = [
          [x - 46, y - 8, 22],
          [x + 46, y - 8, 22],
          [x - 20, y - 30, 20],
          [x + 20, y - 28, 20],
          [x, y + 4, 18],
        ];
        loops.forEach(([cx, cy, radius], index) => {
          g.lineStyle(11, 0xffffff, 0.96);
          g.strokeCircle(cx, cy, radius);
          g.lineStyle(6, index % 2 === 0 ? 0x92400e : 0x78350f, 1);
          g.strokeCircle(cx, cy, radius);
        });
        g.lineStyle(4, 0x78350f, 0.85);
        g.lineBetween(x - 62, y + 10, x - 21, y - 10);
        g.lineBetween(x + 62, y + 10, x + 21, y - 9);
        drawMiniStar(g, x - 70, y - 34, 10, 0xfde047, 0.98);
        drawMiniStar(g, x + 68, y - 28, 8, 0xffffff, 0.95);
      } else {
        // Combed curls; only a small sore spot is left for the bandage.
        g.lineStyle(6, 0xf59e0b, 0.8);
        g.strokeCircle(x - 48, y - 10, 14);
        g.strokeCircle(x + 48, y - 10, 14);
        g.strokeCircle(x - 20, y - 28, 13);
        g.strokeCircle(x + 20, y - 26, 13);
        g.fillStyle(0xffffff, 0.96);
        g.fillCircle(x, y + 4, 20);
        g.fillStyle(0xfb7185, 1);
        g.fillCircle(x, y + 4, 15);
        g.fillStyle(0xfecdd3, 0.9);
        g.fillCircle(x - 4, y, 5);
        drawMiniStar(g, x + 32, y - 42, 9, 0xfde047, 0.95);
      }
      break;
    }
    case 'candy': {
      makeHalo(40);
      if (step === 0) {
        // Bright wrapped candy stuck to the teeth.
        g.fillStyle(0xffffff, 0.98);
        g.fillRoundedRect(x - 23, y - 15, 46, 30, 12);
        g.fillTriangle(x - 20, y - 13, x - 45, y - 24, x - 45, y + 22);
        g.fillTriangle(x + 20, y - 13, x + 45, y - 24, x + 45, y + 22);
        g.fillStyle(0xf472b6, 1);
        g.fillRoundedRect(x - 18, y - 11, 36, 22, 8);
        g.fillTriangle(x - 18, y - 9, x - 38, y - 18, x - 38, y + 16);
        g.fillTriangle(x + 18, y - 9, x + 38, y - 18, x + 38, y + 16);
        g.fillStyle(0xffffff, 0.68);
        g.fillRoundedRect(x - 9, y - 6, 12, 6, 3);
        drawMiniStar(g, x - 38, y - 28, 9, 0xfde047, 0.98);
        drawMiniStar(g, x + 40, y + 20, 8, 0xfde047, 0.95);
      } else {
        drawMiniStar(g, x - 24, y - 20, 12, 0xffffff, 0.98);
        drawMiniStar(g, x + 28, y - 14, 10, 0xfde047, 0.98);
        drawMiniStar(g, x + 4, y - 30, 8, 0x5eead4, 0.98);
        g.fillStyle(0xffffff, 0.92);
        g.fillCircle(x - 42, y + 18, 6);
        g.fillCircle(x + 44, y + 12, 5);
      }
      break;
    }
    case 'bump': {
      makeHalo(46);
      if (step === 0) {
        g.fillStyle(0xffffff, 0.98);
        g.fillCircle(x, y, 30);
        g.fillStyle(0xfb7185, 1);
        g.fillCircle(x, y, 24);
        g.fillStyle(0xfecdd3, 0.92);
        g.fillCircle(x - 6, y - 6, 11);
        g.lineStyle(4, 0xf43f5e, 0.6);
        g.strokeCircle(x, y, 24);
        drawMiniStar(g, x - 36, y - 20, 10, 0xfde047, 0.98);
        drawMiniStar(g, x + 36, y + 4, 9, 0xffffff, 0.95);
      } else {
        g.fillStyle(0xffffff, 0.98);
        g.fillCircle(x, y, 26);
        g.fillStyle(0xbfdbfe, 1);
        g.fillCircle(x, y, 21);
        g.fillStyle(0xffffff, 0.8);
        g.fillCircle(x - 5, y - 5, 7);
        g.lineStyle(4, 0x60a5fa, 0.9);
        g.strokeCircle(x, y, 21);
        drawCoolSparkle(g, x + 32, y - 18);
        drawMiniStar(g, x - 28, y - 18, 8, 0xffffff, 0.95);
      }
      break;
    }
    case 'hiccup': {
      makeHalo(38);
      if (step === 0) {
        const bubbles: Array<[number, number, number]> = [
          [x + 20, y - 24, 10],
          [x + 38, y - 44, 12],
          [x + 58, y - 66, 14],
        ];
        bubbles.forEach(([bx, by, radius]) => {
          g.lineStyle(9, 0xffffff, 0.96);
          g.strokeCircle(bx, by, radius);
          g.lineStyle(4, 0x38bdf8, 1);
          g.strokeCircle(bx, by, radius);
          g.fillStyle(0xffffff, 0.7);
          g.fillCircle(bx - radius * 0.35, by - radius * 0.35, radius * 0.22);
        });
        drawMiniStar(g, x - 24, y - 22, 9, 0xfde047, 0.98);
      } else {
        const bubbles: Array<[number, number, number]> = [
          [x + 22, y - 22, 9],
          [x + 42, y - 40, 10],
        ];
        bubbles.forEach(([bx, by, radius]) => {
          g.lineStyle(8, 0xffffff, 0.95);
          g.strokeCircle(bx, by, radius);
          g.lineStyle(3.5, 0x93c5fd, 0.95);
          g.strokeCircle(bx, by, radius);
        });
        g.fillStyle(0xfbcfe8, 0.95);
        g.fillCircle(x - 26, y - 18, 8);
        g.fillCircle(x - 16, y - 18, 8);
        g.fillTriangle(x - 27, y - 14, x - 15, y - 14, x - 21, y - 3);
      }
      break;
    }
  }

  const children: Phaser.GameObjects.GameObject[] = [];
  if (halo) {
    children.push(halo);
  }
  children.push(g);
  layer.add(children);
  return { layer, halo };
}

/**
 * Speech bubble describing the patient's trouble, positioned to the left of
 * the animal. It gives parents a short readable cue while the emoji and
 * boo-boo art give the child a visual cue.
 */
export function createSymptomBubble(
  scene: Phaser.Scene,
  patient: PatientDef,
): Phaser.GameObjects.Container {
  const bubble = scene.add.container(0, 0);
  const g = scene.add.graphics();
  g.fillStyle(0x50617d, 0.1);
  g.fillRoundedRect(-123, -35, 250, 78, 24);
  // Tail first, outlined so it stays visible on the pale room background.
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
