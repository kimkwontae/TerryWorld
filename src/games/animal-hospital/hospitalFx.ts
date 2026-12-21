import Phaser from 'phaser';
import { AudioManager } from '../../systems/AudioManager';
import { WebAudioBus } from '../../systems/WebAudioBus';
import { createToolIcon } from './hospitalArt';
import type { PatientDef, ToolId } from './patients';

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

/**
 * Owns all transient hospital visuals and timers: particles, confetti, the
 * stamp and the little tool animations. Everything is tracked so leaving or
 * changing patients never leaks a tween or timer.
 */
export class HospitalFx {
  private readonly layer: Phaser.GameObjects.Container;
  private readonly targets = new Set<object>();
  private timers: Phaser.Time.TimerEvent[] = [];

  constructor(private readonly scene: Phaser.Scene) {
    this.layer = scene.add.container(0, 0).setDepth(400);
  }

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig): Phaser.Tweens.Tween {
    const rawTargets = config.targets;
    const targets = Array.isArray(rawTargets) ? rawTargets : [rawTargets];
    targets.forEach((target) => {
      if (target && typeof target === 'object') {
        this.targets.add(target as object);
      }
    });
    return this.scene.tweens.add(config);
  }

  private later(delay: number, callback: () => void): void {
    const timer = this.scene.time.delayedCall(delay, () => {
      this.timers = this.timers.filter((item) => item !== timer);
      callback();
    });
    this.timers.push(timer);
  }

  clear(): void {
    this.timers.forEach((timer) => timer.remove(false));
    this.timers = [];
    if (this.targets.size > 0) {
      this.scene.tweens.killTweensOf(Array.from(this.targets));
      this.targets.clear();
    }
    if (this.layer.list.length > 0) {
      this.scene.tweens.killTweensOf(this.layer.list);
      this.layer.removeAll(true);
    }
  }

  destroy(): void {
    this.clear();
    this.layer.destroy(true);
  }

  playToolEffect(
    toolId: ToolId,
    patient: PatientDef,
    rootX: number,
    rootY: number,
    correct: boolean,
  ): void {
    const px = rootX;
    const py = rootY;
    const offset = patient.booBooOffset;
    const tx = px + offset.x;
    const ty = py + offset.y;

    switch (toolId) {
      case 'stethoscope': {
        const icon = createToolIcon(this.scene, toolId, 96);
        const base = icon.scaleX;
        icon.setPosition(px - 14, py + 16).setScale(base * 0.5).setAlpha(0.3);
        this.layer.add(icon);
        this.tween({
          targets: icon,
          scaleX: base,
          scaleY: base,
          alpha: 1,
          duration: 220,
          ease: 'Back.easeOut',
          onComplete: () => {
            this.tween({
              targets: icon,
              y: icon.y - 8,
              duration: 460,
              delay: 180,
              ease: 'Sine.easeInOut',
              onComplete: () => {
                this.tween({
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
        break;
      }
      case 'bandage': {
        const icon = createToolIcon(this.scene, toolId, 98);
        const base = icon.scaleX;
        const bx = px + Phaser.Math.Between(-68, 68);
        const by = py + Phaser.Math.Between(-68, 36);
        icon
          .setPosition(bx, by - 90)
          .setScale(base * 0.5)
          .setAlpha(0.3)
          .setAngle(Phaser.Math.Between(-22, 22));
        this.layer.add(icon);
        this.tween({
          targets: icon,
          y: by,
          scaleX: base,
          scaleY: base,
          alpha: 1,
          duration: 210,
          ease: 'Back.easeOut',
          onComplete: () => {
            this.tween({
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
        break;
      }
      case 'icepack': {
        const icon = createToolIcon(this.scene, toolId, 94);
        const base = icon.scaleX;
        icon.setPosition(tx, ty - 90).setScale(base * 0.55).setAlpha(0.35);
        this.layer.add(icon);
        this.tween({
          targets: icon,
          y: ty,
          scaleX: base,
          scaleY: base,
          alpha: 1,
          duration: 220,
          ease: 'Back.easeOut',
          onComplete: () => {
            this.tween({
              targets: icon,
              y: ty - 8,
              duration: 500,
              delay: 100,
              ease: 'Sine.easeInOut',
              onComplete: () => {
                this.tween({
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
        break;
      }
      case 'comb': {
        const icon = createToolIcon(this.scene, toolId, 92);
        icon.setPosition(px - 110, py - 48).setAngle(-24);
        this.layer.add(icon);
        this.tween({
          targets: icon,
          x: px + 110,
          duration: 145,
          yoyo: true,
          repeat: 1,
          ease: 'Sine.easeInOut',
        });
        this.tween({
          targets: icon,
          alpha: 0,
          delay: 540,
          duration: 260,
          onComplete: () => icon.destroy(),
        });
        WebAudioBus.comb(0.85);
        if (!correct) {
          this.spawnSmokePuffs(px, py - 60, 3, 0xffffff, 0.8);
        }
        break;
      }
      case 'toothbrush': {
        const icon = createToolIcon(this.scene, toolId, 90);
        icon.setPosition(tx - 26, ty + 4);
        this.layer.add(icon);
        this.tween({
          targets: icon,
          x: tx + 24,
          duration: 80,
          yoyo: true,
          repeat: 3,
          ease: 'Sine.easeInOut',
        });
        this.tween({
          targets: icon,
          alpha: 0,
          delay: 620,
          duration: 250,
          onComplete: () => icon.destroy(),
        });
        this.spawnBubbles(tx, ty + 4);
        WebAudioBus.comb(0.5);
        break;
      }
      case 'feather': {
        const icon = createToolIcon(this.scene, toolId, 88);
        const base = icon.scaleX;
        icon.setPosition(tx + 14, ty - 36).setAngle(-20).setScale(base * 0.6);
        this.layer.add(icon);
        this.tween({
          targets: icon,
          scaleX: base,
          scaleY: base,
          angle: 18,
          duration: 230,
          yoyo: true,
          repeat: 1,
          ease: 'Sine.easeInOut',
        });
        this.tween({
          targets: icon,
          alpha: 0,
          delay: 580,
          duration: 240,
          onComplete: () => icon.destroy(),
        });
        WebAudioBus.feather(0.85);
        if (correct && patient.id === 'elephant') {
          this.later(360, () => {
            AudioManager.sfx('whoosh');
            WebAudioBus.sneeze(0.75);
            this.spawnConfetti(px - 54, py + 26, 26);
            this.spawnBurst(px - 54, py + 26, PARTICLE_COLORS, 10, 85);
          });
        } else if (correct && patient.id === 'rabbit') {
          this.later(320, () => {
            this.spawnBurst(px, py - 44, [0xfbcfe8, 0xffffff, 0x5eead4], 7, 62);
          });
        }
        break;
      }
    }
  }

  showStamp(): void {
    const stamp = this.scene.add.container(776, 242).setAngle(-9).setScale(0.2);
    const g = this.scene.add.graphics();
    g.fillStyle(0x50617d, 0.12);
    g.fillRoundedRect(-106, -33, 220, 82, 24);
    g.fillStyle(0xffffff, 0.97);
    g.fillRoundedRect(-110, -39, 220, 82, 24);
    g.lineStyle(6, 0xef4444, 0.9);
    g.strokeRoundedRect(-110, -39, 220, 82, 24);
    g.lineStyle(2, 0xef4444, 0.45);
    g.strokeRoundedRect(-99, -28, 198, 60, 17);
    const text = this.scene.add
      .text(0, 0, '❤ 낫았어요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#e11d48',
      })
      .setOrigin(0.5);
    stamp.add([g, text]);
    this.layer.add(stamp);
    this.tween({
      targets: stamp,
      scaleX: 1,
      scaleY: 1,
      duration: 260,
      ease: 'Back.easeOut',
    });
  }

  spawnHeart(x: number, y: number): void {
    const heart = this.scene.add
      .image(x, y, 'heart')
      .setDisplaySize(26, 24)
      .setAlpha(0.95);
    this.layer.add(heart);
    this.tween({
      targets: heart,
      y: y - 44,
      alpha: 0,
      duration: 700,
      ease: 'Quad.easeOut',
      onComplete: () => heart.destroy(),
    });
  }

  spawnBurst(
    x: number,
    y: number,
    colors: number[],
    count = 8,
    radius = 70,
  ): void {
    for (let index = 0; index < count; index += 1) {
      const angle = (index / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.5;
      const distance = radius * Phaser.Math.FloatBetween(0.55, 1.1);
      const star = this.scene.add
        .image(x, y, 'star')
        .setDisplaySize(Phaser.Math.Between(14, 24), Phaser.Math.Between(14, 24))
        .setTint(colors[index % colors.length] ?? 0xffd93d);
      const baseX = star.scaleX;
      const baseY = star.scaleY;
      star.setScale(baseX * 0.2, baseY * 0.2);
      this.layer.add(star);
      this.tween({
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

  spawnConfetti(x: number, y: number, count = 24): void {
    for (let index = 0; index < count; index += 1) {
      const color = PARTICLE_COLORS[index % PARTICLE_COLORS.length] ?? 0xffffff;
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const distance = Phaser.Math.Between(80, 280);
      let piece: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle;
      if (index % 3 === 0) {
        piece = this.scene.add.rectangle(
          x,
          y,
          Phaser.Math.Between(8, 13),
          Phaser.Math.Between(14, 22),
          color,
          1,
        );
      } else {
        piece = this.scene.add
          .image(x, y, 'star')
          .setDisplaySize(Phaser.Math.Between(14, 24), Phaser.Math.Between(14, 24))
          .setTint(color);
      }
      piece.setAngle(Phaser.Math.Between(0, 180));
      this.layer.add(piece);
      this.tween({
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

  spawnSmokePuffs(
    x: number,
    y: number,
    count = 3,
    tint = 0xffffff,
    scale = 0.8,
  ): void {
    for (let index = 0; index < count; index += 1) {
      const size = Phaser.Math.Between(34, 52) * scale;
      const puff = this.scene.add
        .image(
          x + Phaser.Math.Between(-20, 20),
          y + Phaser.Math.Between(-12, 12),
          'smoke',
        )
        .setDisplaySize(size, size)
        .setTint(tint)
        .setAlpha(0.8);
      const base = puff.scaleX;
      puff.setScale(base * 0.45);
      this.layer.add(puff);
      this.tween({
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

  spawnRing(x: number, y: number, color: number): void {
    const ring = this.scene.add
      .circle(x, y, 28, 0xffffff, 0)
      .setStrokeStyle(5, color, 0.85);
    this.layer.add(ring);
    this.tween({
      targets: ring,
      scaleX: 2.1,
      scaleY: 2.1,
      alpha: 0,
      duration: 560,
      ease: 'Quad.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  spawnBubbles(x: number, y: number): void {
    for (let index = 0; index < 6; index += 1) {
      const bubble = this.scene.add
        .circle(
          x + Phaser.Math.Between(-32, 32),
          y + Phaser.Math.Between(-20, 20),
          Phaser.Math.Between(5, 11),
          0xffffff,
          0.45,
        )
        .setStrokeStyle(2, 0x7dd3fc, 0.85);
      this.layer.add(bubble);
      this.tween({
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
}
