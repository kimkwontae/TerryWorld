import Phaser from 'phaser';
import { FLOAT_SPACING, HIT_HEIGHT, paradePoint, PLACES, ROAD } from '../data/parkMap';
import type { MiniGameDefinition } from '../game/GameRegistry';
import type { StickerDefinition } from '../types';
import { gameText } from './gameText';
import { INK } from './theme';

// A single, static canvas for the walking paths and the parade lane. Its
// bounds never depend on phone aspect ratio, just like the game hit areas.
export function drawPaths(scene: Phaser.Scene): void {
  const key = 'park-paths';
  const paths = scene.textures.createCanvas(key, 1280, 720)!;
  const ctx = paths.context;
  ctx.lineCap = 'round';
  const stroke = (color: string, width: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  ctx.beginPath();
  for (const place of PLACES) {
    const { x, y } = place;
    if (place.row === 1) continue;
    const direction = place.row === 0 ? 1 : -1;
    for (const neighbor of PLACES.filter(p => p.row === 1 && Math.abs(p.x - x) < 120)) {
      ctx.moveTo(x, y + 31);
      ctx.bezierCurveTo(x, y + 31 + direction * 94, neighbor.x,
        390 - direction * 94, neighbor.x, 390);
    }
  }
  stroke('#a5ce6b', 35);
  stroke('#ffebad', 29);
  const { left, right, top, bottom, radius } = ROAD;
  ctx.beginPath();
  ctx.moveTo(left + radius, top);
  ctx.arcTo(right, top, right, bottom, radius);
  ctx.arcTo(right, bottom, left, bottom, radius);
  ctx.arcTo(left, bottom, left, top, radius);
  ctx.arcTo(left, top, right, top, radius);
  ctx.closePath();
  stroke('#7abe72', 79);
  stroke('#fff4c4', 73);
  stroke('#eba563', 62);
  stroke('#ffd597', 56);
  ctx.setLineDash([13, 21]);
  stroke('#fff2cd', 5);
  // Leave tree clusters away from all names and the parade.
  for (const [x, y] of [[134, 225], [1146, 225], [134, 528], [1146, 528]]) {
    scene.add.ellipse(x, y + 23, 66, 16, 0x397742, .16).setDepth(-3);
    scene.add.image(x - 10, y - 6, 'bg-pine').setDisplaySize(80, 80).setDepth(-2);
    scene.add.image(x + 14, y + 6, 'bg-tree').setDisplaySize(59, 59).setDepth(-2);
  }
  paths.refresh();
  scene.add.image(0, 0, key).setOrigin(0).setDepth(-4);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.textures.remove(key));
}

export function landmark(scene: Phaser.Scene, game: MiniGameDefinition, { x, y, width }: typeof PLACES[number], earned: boolean) {
  const place = scene.add.container(x, y);
  const shadow = scene.add.ellipse(1, 32, 146, 29, 0x255f40, .22);
  const model = scene.add.image(0, -6, 'scene-place-' + game.id).setScale(.37);
  const name = gameText(scene, 0, 51, game.title, {
    fontSize: '26px', color: INK, stroke: '#fffdf2', strokeThickness: 8,
    shadow: { offsetY: 3, color: '#46865b', fill: true, stroke: true },
  }).setOrigin(.5).fitTo(width - 4);
  place.add([shadow, model, name]);
  if (earned) {
    place.add(scene.add.image(62, -39, 'star').setDisplaySize(38, 38));
  }
  return place.setSize(width, HIT_HEIGHT).setInteractive(
    new Phaser.Geom.Rectangle(0, 0, width, HIT_HEIGHT),
    (rect: Phaser.Geom.Rectangle, u: number, v: number) => {
      const dx = Math.max(0, Math.abs(u - rect.centerX) - rect.centerX + 32);
      const dy = Math.max(0, Math.abs(v - rect.centerY) - rect.centerY + 32);
      return dx * dx + dy * dy <= 32 * 32;
    },
  ).setData('game', game);
}

const family = [
  { id: '', texture: 'character-terri', color: 0xff597b },
  { id: '', texture: 'character-mom', color: 0x18bea5 },
  { id: '', texture: 'character-dad', color: 0x6587eb },
];

export function parade(scene: Phaser.Scene, stickers: StickerDefinition[], newcomers: Set<string>) {
  const floats = [...family, ...stickers].map((member, i) => {
    const float = scene.add.container(0, 0).setName('float-' + member.texture);
    const base = scene.add.graphics();
    base.fillStyle(0x975027, .20).fillEllipse(0, 17, 63, 13);
    for (const x of [-17, 17]) {
      base.fillStyle(0x304463).fillCircle(x, 14, 8);
      base.fillStyle(0xffdf57).fillCircle(x, 14, 4);
    }
    base.fillStyle(member.color).fillRoundedRect(-30, -1, 60, 14, 7);
    base.fillStyle(0xfff7da).fillRoundedRect(-30, -2, 60, 5, 2);
    for (const x of [-19, -9, 0, 9, 19]) base.fillStyle(0xfff1ac).fillCircle(x, 7, 2);
    const toy = scene.add.image(0, 4, member.texture).setOrigin(.5, 1).setDisplaySize(59, 59);
    float.add([base, toy]);
    if (i === 0) {
      const balloons = scene.add.graphics();
      for (const side of [-1, 1]) {
        balloons.lineStyle(2, 0xffffff).lineBetween(side * 17, 2, side * 30, -44);
        balloons.fillStyle(side < 0 ? 0xff5c88 : 0x18b9c5).fillEllipse(side * 31, -43, 20, 26);
        balloons.fillStyle(0xffffff, .8).fillCircle(side * 31 - 3, -48, 3);
      }
      float.addAt(balloons, 0);
    }
    if (newcomers.has(member.id)) {
      const star = scene.add.image(0, -50, 'star').setDisplaySize(34, 34);
      float.add(star);
      scene.tweens.add({ targets: star, y: -78, alpha: 0, duration: 1750, onComplete: () => star.destroy() });
      scene.tweens.add({ targets: toy, y: -9, duration: 320, yoyo: true, repeat: 2 });
    }
    return { float, toy };
  });
  return (distance: number) => {
    floats.forEach(({ float, toy }, i) => {
      const at = distance - i * FLOAT_SPACING;
      const { x, y } = paradePoint(at);
      float.setPosition(x, y);
      toy.setAngle(Math.sin(at / 17) * 4);
      toy.setFlipX(y < (ROAD.top + ROAD.bottom) / 2);
    });
  };
}
