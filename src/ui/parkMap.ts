import Phaser from 'phaser';
import { band, marchers, insidePlace, MARCH_SPACING, paradePoint, ROAD, type Place } from '../data/parkMap';
import { findGameById } from '../game/GameRegistry';
import type { StickerDefinition } from '../types';
import { gameText } from './gameText';
import { INK } from './theme';

export function landmark(scene: Phaser.Scene, p: Place, earned: boolean) {
  const { x, y, width, height, size } = p;
  const gate = p.id === 'gate';
  const game = findGameById(p.id);
  const title = game?.title ?? (p.zone === 'park' ? '태리자니아' : '놀이동산');
  const model = scene.add.image(x, y + size * 42, 'scene-place-' + p.id)
    .setOrigin(.5, gate ? 515 / 640 : 435 / 560).setScale(size / 2);
  const label = scene.add.container(x, y + size * 57).setDepth(45);
  if (gate) {
    const sign = scene.add.graphics();
    sign.fillStyle(0x854434).fillRoundedRect(-116, -23, 232, 60, 25);
    sign.fillStyle(0xffbf35).fillRoundedRect(-116, -29, 232, 60, 25);
    sign.fillStyle(0xfff6bf).fillRoundedRect(-110, -24, 220, 48, 21);
    sign.fillStyle(0xe95548).fillTriangle(77, -15, 99, 0, 77, 15);
    label.add(sign);
    scene.tweens.add({ targets: label, y: label.y - 6, duration: 820, yoyo: true, repeat: -1 });
  }
  label.add(gameText(scene, gate ? -13 : 0, 0, title, {
    fontSize: gate ? '32px' : p.zone === 'town' ? '33px' : '28px',
    color: INK, stroke: '#fffdf2', strokeThickness: 8,
    shadow: { offsetY: 3, color: '#739960', fill: true, stroke: true },
  }).setOrigin(.5).fitTo(gate ? 171 : width - 8));
  if (earned) scene.add.image(x + 69 * size, y - 48 * size, 'star').setDisplaySize(42, 42).setDepth(5);
  const zone = scene.add.zone(x, p.hitY, width, height).setInteractive(
    new Phaser.Geom.Rectangle(0, 0, width, height),
    (_rect: Phaser.Geom.Rectangle, u: number, v: number) => insidePlace(width, height, u - width / 2, v - height / 2),
  ).setDepth(46);
  zone.setData({ place: p, label });
  return model;
}

// The family leads a little marching band even before the first sticker.
export function loadMarchers(scene: Phaser.Scene, stickers: StickerDefinition[]) {
  const cast = [...band.map(([actor]) => actor), ...stickers.map(s => marchers[s.gameId])];
  for (const name of cast) {
    const key = 'march-' + name;
    if (!scene.textures.exists(key)) scene.load.spritesheet(key, 'assets/toy/' + key + '.webp',
      { frameWidth: 120, frameHeight: 144 });
  }
}

export function parade(scene: Phaser.Scene, stickers: StickerDefinition[], newcomers: Set<string>) {
  const cast = [
    ...band.map(([actor, prop]) => ({ actor, prop, fresh: false })),
    ...stickers.map(s => ({ actor: marchers[s.gameId], prop: s.texture, fresh: newcomers.has(s.id) })),
  ];
  const walkers = cast.map(({ actor, prop, fresh }, i) => {
    const group = scene.add.container().setDepth(20).setName('march-' + actor);
    const shadow = scene.add.ellipse(0, 0, 70, 14, 0x86411a, .23);
    const body = scene.add.image(0, 0, 'march-' + actor).setOrigin(.5, .91);
    const toy = scene.add.image(0, 0, prop).setDisplaySize(43, 43);
    const accents = scene.add.graphics();
    const trim = scene.add.graphics();
    if (i === 0 || i === 1) {
      for (const side of [-1, 1]) {
        trim.lineStyle(2, 0xffffff).lineBetween(-20, -34, -31 + side * 13, -117);
        trim.fillStyle(side < 0 ? 0xff5280 : 0x22c8e2).fillEllipse(-31 + side * 13, -120, 28, 36);
        trim.fillStyle(0xffffff, .86).fillEllipse(-37 + side * 13, -127, 7, 10);
      }
    } else if (i % 4 === 0) {
      trim.lineStyle(4, 0x864d39).lineBetween(-31, -25, -31, -120);
      trim.fillStyle(i % 8 ? 0x16b6a2 : 0xef446b).fillTriangle(-30, -118, -74, -101, -30, -84);
      trim.fillStyle(0xffe456).fillCircle(-31, -121, 6);
    }
    group.add([shadow, trim, body, toy, accents]);
    const walker = { group, shadow, body, toy, trim, actor, accents, dance: fresh ? 1.1 : 0 };
    group.setSize(90, 118).setInteractive(new Phaser.Geom.Rectangle(0, -52, 90, 118), Phaser.Geom.Rectangle.Contains);
    group.on('pointerdown', () => {
      if (walker.dance <= 0) walker.dance = 1.1;
    });
    return walker;
  });
  const confetti = Array.from({ length: 30 }, (_, i) =>
    scene.add.rectangle(0, 0, 6, 11, [0xff4384, 0xffef6a, 0x389ff8, 0xfffbef, 0x22d9a0][i % 5]).setDepth(40));
  let t = 0;
  return (distance: number, dt: number) => {
    t += dt;
    walkers.forEach((w, i) => {
      const { group, body, toy, trim, shadow, actor, accents } = w;
      const at = distance - i * MARCH_SPACING;
      const { x, y } = paradePoint(at);
      const depth = Phaser.Math.Clamp((y - ROAD.top) / (ROAD.bottom - ROAD.top), 0, 1);
      const size = .47 + depth * .42;
      const dir = y < 395 ? -1 : 1;
      const step = at / 17 + i * .62;
      const turn = (t + i * 1.57) % 8.7;
      w.dance = Math.max(0, w.dance - dt);
      const dance = w.dance > 0 ? 1.1 - w.dance : turn;
      const spin = dance < 1.1;
      const jump = spin ? Math.sin(dance / 1.1 * Math.PI) * (16 + i % 4 * 7) : 0;
      const bounce = Math.abs(Math.sin(step)) * (4 + i % 3) + jump;
      group.setPosition(x, y + size * (i % 2 ? 12 : 2)).setScale(size);
      shadow.setScale(1 - jump / 89);
      const frame = spin ? 8 + Math.floor(dance / 1.1 * 8) : Math.floor((step / (2 * Math.PI) % 1 + 1) % 1 * 8);
      body.setFrame(frame).setFlipX(dir < 0).setY(-bounce).setAngle(Math.cos(step) * (spin ? 13 : 5));
      trim.setY(-bounce).setAngle(Math.sin(t * 3 + i) * 7).setScale(dir, 1);
      const sway = Math.sin(step + i);
      const juggle = (1 + Math.sin(t * 4 + i)) / 2;
      // Drummers play at the waist, others toss toys or wave them overhead.
      if (i === 3 || i === 4 || actor === 'monkey' || i % 4 === 2) toy.setPosition(dir * 17, -34 - bounce + sway * 5).setAngle(sway * 13);
      else if (i % 4 === 0) toy.setPosition(dir * 53, -46 - bounce - 89 * juggle ** 3).setAngle(t * 180);
      else toy.setPosition(dir * (51 + 6 * sway), -61 - 24 * sway - bounce).setAngle(sway * 31);
      accents.clear().setScale(dir, 1).setY(-bounce);
      if (actor === 'lion' || actor === 'tiger' || actor === 'monkey') {
        for (const s of [-1, 1]) {
          const y = -52 - s * sway * 14;
          accents.lineStyle(4, 0x794529).lineBetween(16 + s * 30, -45, 17 + s * 9, y);
          accents.fillStyle(0xfff1b1).fillCircle(17 + s * 9, y, 5);
        }
      } else if (actor === 'penguin' || actor === 'duck' || actor === 'firefighter') {
        for (let j = 0; j < 4; j++) {
          const f = (t + j / 4) % 1;
          accents.lineStyle(3, 0x78eeff, 1 - f).strokeCircle(47 + Math.sin(f * 7) * 13, -62 - 83 * f, 4 + 9 * f);
        }
      } else if (actor === 'elephant' || actor === 'sheep' || actor === 'kid') {
        for (let j = 0; j < 5; j++) {
          const a = t * 3 + j * 1.257;
          accents.fillStyle([0xff597c, 0xffcd49, 0x4ae0d2, 0x677dfc, 0xffa5ed][j])
            .fillCircle(Math.cos(a) * 52, -96 + Math.sin(a) * 19, 5);
        }
      }
    });
    confetti.forEach((piece, i) => {
      const { group } = walkers[i % walkers.length];
      const age = (t * .84 + i * .279) % 1;
      piece.setPosition(group.x + 47 * Math.sin(i * 7 + 3 * age), group.y - (165 - age * 168) * group.scaleY)
        .setAngle(i * 45 + 380 * age).setScale(group.scaleY * (1 - age * .6)).setAlpha(1 - age);
    });
  };
}
