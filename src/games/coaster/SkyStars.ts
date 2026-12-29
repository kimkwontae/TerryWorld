import Phaser from 'phaser';
import { AudioManager } from '../../systems/AudioManager';
import { Voice } from '../../systems/Voice';
import { gameText } from '../../ui/gameText';
import { drawToyPanel } from '../../ui/toyPanel';
import { INK } from '../../ui/theme';
import { StarHunt, starCount } from './stars';

export class SkyStars {
  private hunt = new StarHunt();
  private target: Phaser.GameObjects.Container;
  private score: Phaser.GameObjects.Text;
  private guide: Phaser.GameObjects.Text;
  private hand: Phaser.GameObjects.Image;

  constructor(private scene: Phaser.Scene) {
    const plate = scene.add.graphics().setDepth(7);
    drawToyPanel(plate, 152, 28, 193, 64, 32);
    scene.add.image(190, 60, 'star').setDisplaySize(53, 53).setDepth(8);
    this.score = gameText(scene, 265, 60, '0 / ' + starCount, { fontSize: 30, color: INK })
      .setOrigin(.5).setDepth(8);
    const halo = scene.add.graphics().fillStyle(0xffe77a, .45).fillCircle(0, 0, 74)
      .fillStyle(0xfffdde, .9).fillCircle(0, 0, 60).lineStyle(5, 0xffffff).strokeCircle(0, 0, 62);
    for (const [x, y] of [[-62, -47], [70, -16], [52, 59]]) {
      halo.fillStyle(0xfffaf0).fillEllipse(x, y, 10, 36).fillEllipse(x, y, 30, 9);
    }
    this.target = scene.add.container(0, 0, [halo, scene.add.image(0, 0, 'star').setDisplaySize(116, 116)])
      .setDepth(10).setVisible(false).setInteractive(new Phaser.Geom.Circle(0, 0, 96), Phaser.Geom.Circle.Contains)
      .on('pointerdown', () => this.collect());
    this.hand = scene.add.image(0, 0, 'help-hand').setDisplaySize(81, 94).setDepth(11).setVisible(false);
    this.guide = gameText(scene, 640, 542, '반짝이는 별을 톡 눌러 봐!', {
      fontSize: 32, color: INK, stroke: '#fffdf1', strokeThickness: 9,
    }).setOrigin(.5).setDepth(8).setVisible(false);
  }

  update(progress: number, time: number) {
    const point = this.hunt.target(progress);
    this.target.setVisible(!!point);
    const show = !!point && this.hunt.count === 0 && this.hunt.index < 2;
    this.hand.setVisible(show);
    this.guide.setVisible(show);
    if (!point) return;
    const { x, y, size } = point;
    this.target.setPosition(x, y).setScale(size / 116).setAngle(9 * Math.sin(time * 4));
    this.hand.setPosition(x + 52, y + 69 + 10 * Math.sin(time * 6));
  }

  private collect() {
    if (!this.target.visible || !this.hunt.collect()) return;
    this.target.setVisible(false);
    this.hand.setVisible(false);
    this.guide.setVisible(false);
    this.score.setText(this.hunt.count + ' / ' + starCount);
    AudioManager.sfx('happy');
    if (this.hunt.count === starCount) Voice.speakId('success-bumper-cars');
    const { x, y } = this.target;
    for (let i = 0; i <= 8; i++) {
      const fly = i === 8;
      const size = fly ? 96 : 35;
      const star = this.scene.add.image(x, y, 'star').setDisplaySize(size, size).setDepth(15);
      this.scene.tweens.add({ targets: star, x: fly ? 190 : x + Math.sin(i * Math.PI / 4) * 130,
        y: fly ? 60 : y + Math.cos(i * Math.PI / 4) * 130, angle: 240, alpha: 0,
        duration: fly ? 620 : 440, ease: fly ? 'Sine.inOut' : 'Quad.out', onComplete: () => star.destroy() });
    }
  }
}
