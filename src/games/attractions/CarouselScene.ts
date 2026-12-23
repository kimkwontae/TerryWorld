import Phaser from 'phaser';
import { AttractionScene } from './AttractionScene';
import { lap } from './play';
import { AudioManager } from '../../systems/AudioManager';
import { Voice } from '../../systems/Voice';

export class CarouselScene extends AttractionScene {
  protected readonly toySet = 'scene-carousel';
  private ponies!: { group: Phaser.GameObjects.Container; horse: Phaser.GameObjects.Image;
    tag: Phaser.GameObjects.Text }[];
  private bar!: Phaser.GameObjects.Graphics;
  private rider!: Phaser.GameObjects.Image;
  private chosen = -1;
  private riding = false;
  private seconds = 0;
  private spring = 0;
  private railBulbs!: Phaser.GameObjects.Arc[];
  private passing!: Phaser.GameObjects.Container[];
  private prompt!: Phaser.GameObjects.Text;

  constructor() { super('CarouselScene'); }

  create() {
    this.open('park');
    this.chosen = -1;
    this.seconds = this.spring = 0;
    this.riding = false;
    this.railBulbs = Array.from({ length: 23 }, (_, i) =>
      this.add.circle(76 * i - 152, 666, 11, 0xffe459).setAlpha(.8).setVisible(false));
    this.passing = ['star', 'garden-sunflower', 'little-fountain', 'flag', 'bg-tree', 'bg-house']
      .map((key, i) => {
        const item = this.add.container(0, 391).setDepth(-2).setVisible(false);
        if (key === 'flag') {
          const g = this.add.graphics().fillStyle(0xffffff).fillRoundedRect(-5, -182, 10, 259, 5);
          g.fillStyle(0xff4870).fillTriangle(4, -177, 126, -139, 4, -93);
          item.add([g, this.add.image(39, -137, 'star').setDisplaySize(46, 46)]);
        } else {
          const size = i === 0 ? 112 : 248;
          item.add(this.add.image(0, 0, key).setDisplaySize(size, size));
        }
        return item;
      });
    this.ponies = ['별빛이', '꽃송이', '구름이'].map((name, i) => {
      const x = 216 + i * 424;
      const group = this.add.container(x, 400);
      const pole = this.add.graphics().fillStyle(0xe49432).fillRoundedRect(-31, -303, 28, 474, 14)
        .fillStyle(0xffdd72).fillRect(-25, -296, 13, 445)
        .fillStyle(0xfff6bb).fillRect(-25, -296, 4, 445);
      const plate = this.add.ellipse(0, 165, 347, 70, 0xb95835);
      const board = this.add.ellipse(0, 154, 347, 70, 0xffefb1);
      const horse = this.add.image(0, -7, 'pony-' + i).setDisplaySize(394, 340);
      const tag = this.label(0, 155, name, 254);
      group.add([pole, plate, board, horse, tag]);
      group.setSize(403, 427).setInteractive().on('pointerdown', () => this.choose(i));
      this.tweens.add({ targets: horse, angle: 4, yoyo: true, repeat: -1, repeatDelay: 2300,
        delay: i * 920, duration: 320 });
      return { group, horse, tag };
    });
    this.rider = this.add.image(417, 490, 'terri-wave').setDisplaySize(196, 229);
    this.prompt = this.label(640, 666, '어느 말 탈까?');
    Voice.speak('어느 말 탈까?');
  }

  private choose(i: number) {
    if (this.chosen >= 0) return;
    this.chosen = i;
    const { group: mount, horse, tag } = this.ponies[i];
    this.ponies.forEach(({ group }, j) => {
      group.disableInteractive();
      if (j !== i) this.tweens.add({ targets: group, alpha: 0, duration: 360 });
    });
    this.tweens.killTweensOf(horse);
    horse.setAngle(0);
    tag.destroy();
    this.prompt.setText('톡 누르면 폴짝!');
    this.tweens.add({ targets: mount, x: 640, scale: 1.19, duration: 590, ease: 'Sine.inOut' });
    this.tweens.add({ targets: this.rider, x: 596, y: 311, duration: 700, ease: 'Quad.out',
      onComplete: () => {
        this.rider.setTexture('pony-rider').setPosition(-37, -74).setDisplaySize(158, 184);
        const bar = this.bar = this.add.graphics().lineStyle(10, 0x109a9a).beginPath()
          .moveTo(-88, -38).lineTo(-82, -53).lineTo(5, -53).lineTo(9, -38).strokePath();
        bar.lineStyle(3, 0x78f5dd).lineBetween(-82, -55, 5, -55);
        for (const x of [-88, 9]) bar.fillStyle(0xffc346).fillCircle(x, -38, 7);
        mount.add([this.rider, bar]);
        this.tweens.add({ targets: bar.setY(-59), y: 0, duration: 340, onComplete: () => {
          this.riding = true;
          this.passing.forEach(item => item.setVisible(true));
          this.railBulbs.forEach(item => item.setVisible(true));
          AudioManager.sfx('happy');
        } });
      } });
    this.add.zone(640, 360, 4096, 4096).setInteractive().on('pointerdown', () => {
      if (!this.riding || this.spring > 0 || this.seconds > 11.41) return;
      this.spring = .59;
      AudioManager.sfx((['happy', 'pop', 'bump'] as const)[i]);
      this.burst(442, 337, 'charm-' + i);
      if (i === 1) this.tweens.add({ targets: horse, angle: 7, duration: 230, yoyo: true });
    });
  }

  update(_time: number, dt: number) {
    if (!this.riding) return;
    this.seconds += dt / 1000;
    this.spring = Math.max(0, this.spring - dt / 1000);
    const f = lap(this.seconds);
    this.passing.forEach((item, i) => item.setX(((2780 + i * 400 - f * 2400) % 2400) - 300));
    this.railBulbs.forEach((light, i) => light.setX(76 * i - 152 + (f * 1520) % 76));
    const { horse } = this.ponies[this.chosen];
    const lift = Math.sin(f * Math.PI * 10) * 22 + Math.sin(this.spring * Math.PI / .59) * 42;
    horse.y = -7 - lift;
    this.rider.y = -74 - lift;
    this.bar.y = -lift;
    if (f === 1) {
      this.riding = false;
      this.prompt.setVisible(false);
      this.tweens.add({ targets: this.rider, angle: -10, duration: 260, yoyo: true });
      this.burst(776, 279, 'charm-' + this.chosen);
      this.finish();
    }
  }
}
