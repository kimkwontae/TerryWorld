import Phaser from 'phaser';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { gameText } from '../../ui/gameText';
import { crossedKeys, keyBottom, keyHeight, keyX } from './performance';
import { BAR_COLORS, NOTE_LABELS, type SongStep } from './songs';

const players = [
  { animal: 'animal-cow', instrument: 'music-drum', color: 0xff8377 },
  { animal: 'animal-rabbit', instrument: 'icon-music', color: 0x54ccba },
  { animal: 'animal-bear', instrument: 'music-bells', color: 0xffbb48 },
];

function position(step: SongStep) {
  if (typeof step === 'number') {
    return { x: keyX(step), top: keyBottom - keyHeight(step), player: 1, color: BAR_COLORS[step] };
  }
  const player = step === 'drum' ? 0 : 2;
  return { x: player ? 1157 : 122, top: 372, player, color: players[player].color };
}

export class BandStage {
  private readonly instruments = new Map<SongStep, Phaser.GameObjects.Container>();
  private readonly band: ReturnType<BandStage['performer']>[];
  private readonly halo: Phaser.GameObjects.Graphics;
  private readonly star: Phaser.GameObjects.Image;
  private readonly hand: Phaser.GameObjects.Image;
  private readonly gesture: ScenePointerGesture;
  private readonly rainbow: Phaser.GameObjects.Graphics;
  private target?: SongStep;
  private lastKey = 0;

  constructor(private scene: Phaser.Scene, private strike: (step: SongStep) => void) {
    this.gesture = new ScenePointerGesture(scene);
    this.rainbow = scene.add.graphics();
    this.band = players.map(({ animal, instrument, color }, i) =>
      this.performer(i, animal, instrument, color));
    this.halo = scene.add.graphics().setDepth(10);
    this.star = scene.add.image(0, 0, 'star').setDisplaySize(52, 52).setDepth(38)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        if (this.target !== undefined) this.strike(this.target);
      });
    scene.tweens.add({ targets: this.star, angle: { from: -10, to: 10 }, duration: 410, yoyo: true, repeat: -1 });
    this.hand = scene.add.image(0, 0, 'help-hand').setOrigin(.32, .04)
      .setDisplaySize(79, 92).setAngle(-12).setDepth(42).setVisible(false);
    NOTE_LABELS.forEach((name, i) => this.instrument(i, 'bar-' + i, name));
    this.instrument('drum', 'music-drum', '북');
    this.instrument('tambourine', 'music-bells', '탬버린');
  }

  private performer(i: number, animal: string, instrument: string, color: number) {
    const { scene } = this;
    const x = 380 + 260 * i;
    const light = scene.add.graphics().setAlpha(.23);
    light.fillStyle(0xfffaca).fillTriangle(x, -180, x - 128, 253, x + 128, 253);
    const stand = scene.add.graphics();
    stand.fillStyle(0x622644, .17).fillEllipse(x, 258, 231, 42);
    stand.fillStyle(color).fillEllipse(x, 250, 222, 48);
    stand.fillStyle(0xfff5dc).fillEllipse(x, 240, 222, 43);
    stand.fillStyle(color, .45).fillEllipse(x, 240, 200, 32);
    stand.fillStyle(0xffffec);
    for (let n = -3; n <= 3; n++) stand.fillCircle(x + 26 * n, 267 - n * .65 * n, 3);
    const friend = scene.add.image(0, 0, animal).setDisplaySize(156, 156);
    const prop = scene.add.image(i === 1 ? 0 : 39, 41, instrument).setDisplaySize(96, 96);
    const root = scene.add.container(x, 184, [friend, prop]).setDepth(5);
    scene.tweens.add({ targets: friend, angle: { from: -4, to: 4 }, duration: 740 + i * 95, yoyo: true, repeat: -1 });
    scene.add.zone(x, 186, 215, 173).setDepth(6).setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        const note = typeof this.target === 'number' ? this.target : this.lastKey;
        this.strike(i === 0 ? 'drum' : i === 2 ? 'tambourine' : note);
      });
    return { root, prop, light };
  }

  private instrument(step: SongStep, texture: string, label: string) {
    const { scene } = this;
    const { x, top } = position(step);
    const key = typeof step === 'number';
    const root = scene.add.container(x, keyBottom).setDepth(20);
    const art = scene.add.image(0, key ? 0 : -24, texture).setOrigin(.5, 1)
      .setDisplaySize(key ? 92 : 188, key ? keyHeight(step) : 188);
    const name = gameText(scene, 0, key ? -29 : -9, label, {
      fontSize: key ? 29 : 25, color: '#ffffff', stroke: key ? '#18325a' : '#793e28', strokeThickness: 5,
    }).setOrigin(.5).fitTo(key ? 84 : 202);
    root.add([art, name]);
    this.instruments.set(step, root);
    const zone = scene.add.zone(x, (top + keyBottom) / 2, key ? 103 : 203, keyBottom - top + 36)
      .setInteractive({ useHandCursor: true }).setDepth(30);
    zone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.strike(step);
      if (!key) return;
      let previous = step;
      const move = ({ x, y }: Phaser.Math.Vector2) => {
        const next = Math.round((x - keyX(0)) / (keyX(1) - keyX(0)));
        if (y < 350 || y > 596 || next < 0 || next > 7) {
          previous = -1;
          return;
        }
        for (const index of crossedKeys(previous, next)) this.strike(index);
        previous = next;
      };
      this.gesture.begin(pointer, { move, release: move, cancel: () => {} });
    });
  }

  cancelSwipe() {
    this.gesture.cancel();
  }

  highlight(step?: SongStep) {
    this.target = step;
    this.scene.tweens.killTweensOf(this.hand);
    this.hand.setVisible(false);
    this.halo.clear();
    this.star.setVisible(step !== undefined);
    if (step === undefined) return;
    const { x, top } = position(step);
    const key = typeof step === 'number';
    const width = key ? 101 : 199;
    const height = keyBottom - top + (key ? 12 : -10);
    this.halo.fillStyle(0xfff38a).fillRoundedRect(x - width / 2, top - 8, width, height, 23);
    this.halo.lineStyle(5, 0xffffff).strokeRoundedRect(x - width / 2, top - 8, width, height, 23);
    this.star.setPosition(x, top - 24);
  }

  hint() {
    if (this.target === undefined || this.hand.visible) return;
    const { x, top } = position(this.target);
    this.hand.setVisible(true).setPosition(x, top + 40);
    this.scene.tweens.add({ targets: this.hand, y: top + 57, duration: 360, yoyo: true, repeat: -1 });
  }

  showRainbow(fraction: number) {
    this.rainbow.clear();
    if (!fraction) return;
    BAR_COLORS.forEach((color, i) => {
      this.rainbow.lineStyle(7, color, .82).beginPath();
      for (let n = 0; n <= 90 * fraction; n++) {
        const t = Math.PI * n / 90;
        const x = 640 - 309 * Math.cos(t);
        const y = 245 - (143 - i * 7) * Math.sin(t);
        if (n === 0) this.rainbow.moveTo(x, y);
        else this.rainbow.lineTo(x, y);
      }
      this.rainbow.strokePath();
    });
  }

  play(step: SongStep, songId?: string) {
    const { scene } = this;
    if (typeof step === 'number') this.lastKey = step;
    const { player, x, top, color } = position(step);
    const instrument = this.instruments.get(step)!;
    scene.tweens.killTweensOf(instrument);
    instrument.setScale(1).setAngle(0);
    scene.tweens.add({ targets: instrument, scaleY: .89, angle: step === 'tambourine' ? 8 : 0,
      duration: 88, yoyo: true, ease: 'Sine.easeOut' });

    this.band.forEach(({ root, prop, light }, i) => {
      if (songId !== 'animal-march' && i !== player) return;
      scene.tweens.killTweensOf([root, prop, light]);
      root.setY(184).setAngle(0);
      prop.setAngle(0);
      light.setAlpha(.23);
      scene.tweens.add({ targets: root, y: i === player ? (i === 1 ? 170 : 162) : 174, angle: i === 2 ? 8 : -7,
        duration: 155, ease: 'Quad.easeOut', yoyo: true });
      scene.tweens.add({ targets: prop, angle: i === 2 ? 27 : -16, duration: 78, yoyo: true, repeat: 1 });
      scene.tweens.add({ targets: light, alpha: .69, duration: 145, yoyo: true });
    });

    if (songId === 'twinkle') {
      for (const direction of [-1, 1]) {
        const star = scene.add.image(this.band[player].root.x + direction * 59, 185, 'star')
          .setDisplaySize(30, 30).setDepth(7);
        scene.tweens.add({ targets: star, x: star.x + direction * 55, y: 115, angle: direction * 80,
          alpha: 0, duration: 650, ease: 'Quad.easeOut', onComplete: () => star.destroy() });
      }
    }
    const note = scene.add.graphics().setPosition(x, top + 39).setDepth(35);
    for (const [paint, radius] of [[0xffffff, 10], [color, 7]]) {
      note.fillStyle(paint).fillEllipse(-7, 0, radius * 2.5, radius * 2);
      note.lineStyle(radius * 2 - 9, paint).beginPath().moveTo(0, 0).lineTo(0, -32).lineTo(16, -26).strokePath();
    }
    scene.tweens.add({ targets: note, y: top - 102, x: x + 56, angle: 25, alpha: 0, duration: 650,
      ease: 'Quad.easeOut', onComplete: () => note.destroy() });
  }
}
