import type Phaser from 'phaser';
import { PASTEL } from '../../ui/isometric';
import { drawToyPanel } from '../../ui/toyPanel';
import { gameText } from '../../ui/gameText';
import { BAR_COLORS, NOTE_LABELS, SONGS, type SongStep } from './songs';
import { TAKE_SIZE } from './performance';

export class Score {
  private readonly title;
  private readonly stars;
  private readonly chips;
  private readonly empty;

  constructor(scene: Phaser.Scene) {
    drawToyPanel(scene.add.graphics(), 65, 607, 1150, 91, 34, PASTEL.cream);
    this.title = gameText(scene, 226, 635, '', { fontSize: 27, color: '#14507a' }).setOrigin(.5);
    this.stars = SONGS.map((_, i) => scene.add.image(226 + (i - 1) * 44, 672, 'star').setDisplaySize(36, 36));
    this.empty = gameText(scene, 640, 653, '건반을 옆으로 쓸어 봐!', {
      fontSize: 25, color: '#3a6284',
    }).setOrigin(.5);
    this.chips = Array.from({ length: TAKE_SIZE }, () => {
      const bg = scene.add.graphics();
      const label = gameText(scene, 0, 0, '', { fontSize: 25, color: '#143457' }).setOrigin(.5);
      const image = scene.add.image(0, 0, 'music-drum');
      const root = scene.add.container(0, 0, [bg, label, image]);
      return { bg, label, image, root };
    });
  }

  display(title: string, completed: boolean[], steps: SongStep[], current: number) {
    this.title.setText(title).fitTo(255);
    this.stars.forEach((star, i) => star.setAlpha(completed[i] ? 1 : .32));
    this.empty.setVisible(!steps.length);
    const spacing = Math.min(58, 550 / steps.length);
    this.chips.forEach(({ root, bg, label, image }, i) => {
      root.setVisible(i < steps.length);
      if (!root.visible) return;
      const step = steps[i];
      const playing = i === current;
      root.setPosition(640 + (i - (steps.length - 1) / 2) * spacing, playing ? 647 : 654)
        .setScale(Math.min(1, spacing / 56));
      const color = typeof step === 'number' ? BAR_COLORS[step] : 0xffbb65;
      bg.clear().fillStyle(0xffffff).fillRoundedRect(-24, -25, 48, 50, 15);
      bg.fillStyle(color, i <= current ? .83 : .14).fillRoundedRect(-24, -25, 48, 50, 15);
      bg.lineStyle(playing ? 5 : 2, playing ? 0x18466e : color).strokeRoundedRect(-24, -25, 48, 50, 15);
      image.setVisible(typeof step !== 'number');
      label.setVisible(!image.visible);
      if (typeof step === 'number') label.setText(NOTE_LABELS[step]).fitTo(42);
      else image.setTexture(step === 'drum' ? 'music-drum' : 'music-bells').setDisplaySize(40, 40);
    });
  }
}
