import { FlatFireworks } from '../attractions/FlatFireworks';
import type Phaser from 'phaser';
import { setBackdrop } from '../../game/backdrop';
import { AudioManager } from '../../systems/AudioManager';
import { skies } from '../wheel/orbit';
import { StarDrive } from './StarDrive';

export class BumperArena2D extends StarDrive {
  private readonly fireworks?: FlatFireworks;
  private readonly car;
  private readonly pickups;
  private readonly lamps;
  private readonly rivals;
  private accelerate = false;
  private steer = 0;

  constructor(private scene: Phaser.Scene, light: number,
    private onStar: (count: number, total: number) => void, private onComplete: () => void) {
    super();
    const sky = skies[light];
    setBackdrop(scene, sky.sky, sky.horizon);
    if (light === 2) this.fireworks = new FlatFireworks(scene, 'arena');
    const floor = scene.add.graphics();
    floor.fillStyle(0x55477c).fillRoundedRect(180, 116, 920, 489, 85);
    floor.fillStyle(0xff8877).fillRoundedRect(180, 110, 920, 480, 80);
    floor.fillStyle(light === 2 ? 0x304088 : 0x5ab8d2).fillRoundedRect(216, 140, 848, 428, 56);
    floor.lineStyle(5, 0xfff8dc).strokeRoundedRect(216, 140, 848, 428, 56);
    for (const x of [530, 750]) {
      for (let y = 220; y < 536; y += 68) floor.fillStyle(0xffffff, .4).fillRoundedRect(x, y, 7, 42, 3);
    }
    this.lamps = [199, 1081].flatMap(x => Array.from({ length: 8 }, (_, i) =>
      scene.add.circle(x, 195 + i * 46, 10, i % 2 ? 0xfff6ba : 0xb3ffff)));
    this.rivals = [310, 970].map((x, i) => scene.add.image(x, 277, 'bumper-toy')
      .setDisplaySize(107, 107).setFlipX(!i).setTint(i ? 0xffcfed : 0xadffcf));
    this.pickups = this.stars.map(() => scene.add.image(0, 0, 'star').setDisplaySize(80, 80));
    this.car = scene.add.image(this.x, 467, 'bumper-toy').setDisplaySize(172, 172);
    this.update(0);
  }

  setDriveInput(accelerate: boolean, steer: number) {
    this.accelerate = accelerate;
    this.steer = steer;
  }

  update(delta: number) {
    if (this.done) return;
    this.fireworks?.update(delta / 1000);
    const count = this.collected;
    this.step(delta, this.accelerate, this.steer);
    this.lamps.forEach((light, i) => light.setAlpha(.7 + .3 * Math.sin(this.distance / 36 - i)));
    this.rivals.forEach((car, i) => {
      const y = 382 + 113 * Math.sin(this.distance / 154 + i * Math.PI);
      car.setY(y);
      if (Math.abs(this.x - car.x) < 106 && Math.abs(y - 467) < 89) {
        this.x += i ? -110 : 110;
        AudioManager.sfx('bumper');
        this.scene.tweens.add({ targets: car, angle: i ? 18 : -18, duration: 130, yoyo: true });
      }
    });
    this.car.setX(this.x).setAngle(this.steer * 9);
    this.stars.forEach((star, i) => {
      const image = this.pickups[i];
      if (star.taken) {
        if (image.visible && image.alpha === 1 && !this.scene.tweens.isTweening(image)) {
          this.scene.tweens.add({ targets: image, x: 560, y: 139, alpha: 0, duration: 395,
            onComplete: () => image.setVisible(false) });
        }
        return;
      }
      image.setPosition(star.x, star.y).setVisible(star.y >= 195 && star.y < 548)
        .setAngle(Math.sin(this.distance * .024) * 12);
    });
    if (this.collected > count) {
      AudioManager.sfx('pop');
      this.onStar(this.collected, this.starsTotal);
      if (this.done) this.onComplete();
    }
  }

  // Phaser owns this scene's images and tweens.
  dispose() {}
}
