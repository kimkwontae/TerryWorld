import Phaser from 'phaser';
import { band, marchers, insidePlace, MAP_DEPTH, MARCH_SPACING, marcherScale, paradePoint, type District, type Place } from '../data/parkMap';
import { findGameById } from '../game/GameRegistry';
import type { StickerDefinition } from '../types';
import { gameText } from './gameText';
import { INK } from './theme';

export function landmark(scene: Phaser.Scene, p: Place, earned: boolean) {
  const { x, y, width, height, size } = p;
  const gate = p.id === 'gate';
  const game = findGameById(p.id);
  const title = game?.title ?? (p.zone === 'park' ? '태리자니아' : '태리월드');
  const model = scene.add.image(x, y + size * 42, 'scene-place-' + p.id)
    .setOrigin(.5, gate ? 515 / 640 : 435 / 560).setScale(size / 2);
  const label = scene.add.container(x, p.labelY).setDepth(MAP_DEPTH.label);
  if (gate) {
    const sign = scene.add.graphics();
    sign.fillStyle(0x854434).fillRoundedRect(-100, -21, 200, 53, 23);
    sign.fillStyle(0xffbf35).fillRoundedRect(-100, -27, 200, 53, 23);
    sign.fillStyle(0xfff6bf).fillRoundedRect(-95, -22, 190, 43, 19);
    sign.fillStyle(0xe95548).fillTriangle(68, -13, 87, 0, 68, 13);
    label.add(sign);
    const pennants = [-74, 74].map((x, i) => {
      const pennant = scene.add.graphics();
      pennant.fillStyle(0x8a5c3a).fillRect(x - 2, -44, 4, 48);
      pennant.fillStyle(i ? 0xffc84b : 0xff6b7a).fillTriangle(x + 2, -44, x + 32, -35, x + 2, -26);
      label.add(pennant);
      return pennant;
    });
    scene.tweens.add({
      targets: pennants,
      scaleX: { from: 0.82, to: 1.08 },
      duration: 720,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    });
    scene.tweens.add({ targets: label, y: label.y - 6, duration: 820, yoyo: true, repeat: -1 });
  }
  label.add(gameText(scene, gate ? -13 : 0, 0, title, {
    fontSize: gate ? '29px' : p.zone === 'town' ? '33px' : '28px',
    color: INK, stroke: '#fffdf2', strokeThickness: 8,
    shadow: { offsetY: 3, color: '#739960', fill: true, stroke: true },
  }).setOrigin(.5).fitTo(gate ? 151 : width - 8));
  if (earned) scene.add.image(x + 69 * size, y - 48 * size, 'star').setDisplaySize(42, 42)
    .setDepth(p.zone === 'park' ? MAP_DEPTH.star : 5);
  const zone = scene.add.zone(x, p.hitY, width, height).setInteractive(
    new Phaser.Geom.Rectangle(0, 0, width, height),
    (_rect: Phaser.Geom.Rectangle, u: number, v: number) => insidePlace(width, height, u - width / 2, v - height / 2),
  ).setDepth(MAP_DEPTH.hit);
  zone.setData({ place: p, label });
  return model;
}

export function loadStickerMarcher(scene: Phaser.Scene, gameId: string) {
  const actor = marchers[gameId];
  if (!actor) return;
  const key = 'march-' + actor;
  if (!scene.textures.exists(key)) scene.load.spritesheet(key, 'assets/toy/' + key + '.webp',
    { frameWidth: 120, frameHeight: 144 });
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

function spawnFlower(scene: Phaser.Scene, x: number, y: number): void {
  if (scene.children.length > 170) return;
  const flower = scene.add.container(x, y).setDepth(17);
  const g = scene.add.graphics();
  g.lineStyle(4, 0x52a84f).lineBetween(0, 0, 0, -18);
  g.fillStyle(0x73c85a).fillEllipse(-7, -8, 14, 8);
  const petal = [0xff8fb1, 0xffd166, 0x9ad0ff][Math.floor(Math.abs(x + y)) % 3];
  g.fillStyle(petal);
  for (const [px, py] of [[-8, -24], [8, -24], [0, -32], [0, -16]]) g.fillCircle(px, py, 7);
  g.fillStyle(0xfff2a8).fillCircle(0, -24, 6);
  flower.add(g);
  flower.setScale(0.2).setAlpha(0.9);
  scene.tweens.add({
    targets: flower,
    scaleX: 1,
    scaleY: 1,
    y: y - 5,
    duration: 420,
    ease: 'Back.easeOut',
  });
  scene.tweens.add({
    targets: flower,
    alpha: 0,
    delay: 1100,
    duration: 700,
    onComplete: () => flower.destroy(),
  });
}

/** Gentle strolling visitors and castle flags on the illustrated map. */
export function parkLife(scene: Phaser.Scene, district: District) {
  const colors = [0x6fd3ff, 0xffa6c9, 0xffd166];
  const visitors = colors.map((color, i) => {
    const group = scene.add.container().setDepth(19);
    const g = scene.add.graphics();
    g.fillStyle(0x5b3b2e).fillRoundedRect(-9, -30, 18, 32, 9);
    g.fillStyle(color).fillRoundedRect(-14, -46, 28, 34, 12);
    g.fillStyle(0xffd9b8).fillCircle(0, -56, 12);
    g.fillStyle(0x5b3b2e).fillCircle(0, -61, 11);
    g.fillStyle(0x3b2b20).fillCircle(-4, -55, 1.8).fillCircle(4, -55, 1.8);
    group.add(g);
    return { group, offset: 140 + i * 217, speed: 27 + i * 7, phase: i * 1.7 };
  });
  let t = 0;
  return (dt: number) => {
    t += dt;
    visitors.forEach((visitor, i) => {
      const point = paradePoint(district, visitor.offset + t * visitor.speed);
      const depth = Phaser.Math.Clamp((point.y - 245) / 390, 0, 1);
      const size = 0.20 + depth * 0.08;
      const bob = Math.abs(Math.sin(t * 5 + visitor.phase)) * 4;
      visitor.group
        .setPosition(point.x + Math.sin(t * 1.2 + i) * 4, point.y - bob)
        .setScale(size * (point.dir < 0 ? -1 : 1), size)
        .setDepth(18 + depth * 4);
    });
  };
}

export function parade(scene: Phaser.Scene, district: District, stickers: StickerDefinition[], newcomers: Set<string>) {
  const cast = [
    ...band.map(([actor, prop]) => ({ actor, prop, fresh: false })),
    ...stickers.map(s => ({ actor: marchers[s.gameId], prop: s.texture, fresh: newcomers.has(s.id) })),
  ];
  const walkers = cast.map(({ actor, prop, fresh }, i) => {
    const group = scene.add.container().setDepth(MAP_DEPTH.parade).setName('march-' + actor);
    const shadow = scene.add.ellipse(0, 0, 70, 14, 0x86411a, .23);
    const companion = actor === 'doctor'
      ? scene.add.image(0, -10, 'animal-rabbit').setDisplaySize(78, 78)
      : undefined;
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
    const ducklings: Phaser.GameObjects.Container[] = [];
    if (actor === 'duck') {
      for (let j = 0; j < 3; j += 1) {
        const duckling = scene.add.container().setDepth(19);
        const dg = scene.add.graphics();
        dg.fillStyle(0xffe066).fillEllipse(0, 0, 26, 18).fillCircle(11, -10, 10);
        dg.fillStyle(0xff9f43).fillTriangle(19, -10, 28, -6, 19, -2);
        dg.fillStyle(0x3b2b20).fillCircle(14, -12, 2);
        duckling.add(dg);
        ducklings.push(duckling);
      }
    }
    group.add([shadow]);
    if (companion) group.add(companion);
    group.add([trim, body, toy, accents]);
    const walker = {
      group,
      shadow,
      companion,
      body,
      toy,
      trim,
      actor,
      accents,
      ducklings,
      flowerAt: 0,
      dance: fresh ? 1.1 : 0,
    };
    group.setSize(90, 118).setInteractive(new Phaser.Geom.Rectangle(-40, -87, 170, 188), Phaser.Geom.Rectangle.Contains);
    group.on('pointerdown', () => {
      if (walker.dance <= 0) walker.dance = 1.1;
    });
    return walker;
  });
  const confetti = Array.from({ length: 30 }, (_, i) =>
    scene.add.rectangle(0, 0, 6, 11, [0xff4384, 0xffef6a, 0x389ff8, 0xfffbef, 0x22d9a0][i % 5]).setDepth(MAP_DEPTH.confetti));
  let t = 0;
  return (distance: number, dt: number) => {
    t += dt;
    walkers.forEach((w, i) => {
      const { group, body, toy, trim, shadow, companion, actor, accents, ducklings } = w;
      const at = distance - i * MARCH_SPACING;
      const { x, y, dir } = paradePoint(district, at);
      const depth = Phaser.Math.Clamp((y - 245) / 390, 0, 1);
      const size = marcherScale(depth);
      const step = t * 6.5 + i * .62;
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
      if (companion) {
        companion.setPosition(-dir * 42, -20 - bounce * 0.45).setFlipX(dir < 0).setAngle(sway * 5);
      }
      ducklings.forEach((duckling, j) => {
        const point = paradePoint(district, at - (j + 1) * 16);
        const ddepth = Phaser.Math.Clamp((point.y - 245) / 390, 0, 1);
        const dsize = 0.18 + ddepth * 0.09;
        duckling
          .setPosition(point.x + Math.sin(t * 5 + j) * 4, point.y + Math.cos(t * 4 + j) * 3)
          .setScale(dsize * (point.dir < 0 ? -1 : 1), dsize)
          .setDepth(18 + ddepth * 4);
      });
      if (actor === 'sheep' && t - w.flowerAt > 0.42) {
        w.flowerAt = t;
        spawnFlower(scene, group.x - dir * 18, group.y + 2);
      }
      accents.clear().setScale(dir, 1).setY(-bounce);
      if (actor === 'police') {
        for (const side of [-1, 1]) {
          const glow = .5 + side * .36 * Math.sin(t * 5);
          accents.fillStyle(side < 0 ? 0x368bff : 0xff5578, glow).fillCircle(side * 12, -140, 10);
          accents.lineStyle(4, 0xfff7bb, glow).lineBetween(side * 21, -146, side * 30, -154);
        }
      } else if (actor === 'firefighter') {
        for (let j = 0; j < 5; j += 1) {
          const f = (t * 1.6 + j * 0.2) % 1;
          accents.fillStyle(0x7ee7ff, 0.9 - f * 0.5)
            .fillCircle(36 + Math.sin(t * 6 + j) * 16, -66 - f * 96, 4 + f * 4);
        }
        accents.lineStyle(4, 0x8ff0ff, 0.78).beginPath().arc(34, -66, 35, -1.25, -0.2).strokePath();
      } else if (actor === 'kid') {
        const coneY = -54 - bounce;
        accents.fillStyle(0xd99a5a).fillTriangle(38, coneY, 64, coneY, 51, coneY + 32);
        const cupY = coneY - 10 - Math.sin(juggle * Math.PI) * 42;
        accents.fillStyle(0xff8fb1).fillCircle(51, cupY, 12);
        accents.fillStyle(0xfff1c9).fillCircle(51, cupY - 10, 10);
      } else if (actor === 'grandma') {
        const cartY = -34 - bounce * 0.3;
        accents.fillStyle(0xfff4dc).fillRoundedRect(40, cartY - 22, 52, 24, 8);
        accents.lineStyle(4, 0x8d6a56).strokeRoundedRect(40, cartY - 22, 52, 24, 8);
        accents.fillStyle(0x4a4a55).fillCircle(48, cartY + 8, 7).fillCircle(84, cartY + 8, 7);
        const fruitBounce = Math.abs(Math.sin(step * 1.7)) * 18;
        accents.fillStyle(0xef4b4b).fillCircle(52, cartY - 30 - fruitBounce, 9);
        accents.fillStyle(0xffb52e).fillCircle(70, cartY - 33 - fruitBounce * 0.7, 9);
        accents.fillStyle(0x7ac943).fillCircle(78, cartY - 27 - fruitBounce * 0.4, 8);
      } else if (actor === 'panda') {
        const stackY = -66 - bounce + sway * 2;
        accents.fillStyle(0x7c9cff).fillRoundedRect(-8, stackY, 14, 14, 4);
        accents.fillStyle(0xffcf5c).fillRoundedRect(2 + sway * 3, stackY - 15, 14, 14, 4);
        accents.fillStyle(0xff8fa3).fillRoundedRect(-4 - sway * 2, stackY - 30, 14, 14, 4);
      } else if (actor === 'doctor') {
        const pulse = 0.7 + Math.sin(t * 5) * 0.3;
        accents.fillStyle(0xff7d9c, 0.8).fillCircle(-46, -68 - bounce * 0.4, 5 * pulse);
        accents.fillStyle(0xff7d9c, 0.65).fillCircle(28, -82 - sway * 6, 4 * pulse);
      } else if (actor === 'sheep') {
        for (let j = 0; j < 3; j += 1) {
          accents.fillStyle(0xffb3cf, 0.85)
            .fillCircle(-30 + j * 26, -82 - Math.abs(Math.sin(t * 3 + j)) * 12, 4);
        }
      } else if (actor === 'lion' || actor === 'tiger' || actor === 'monkey') {
        for (const s of [-1, 1]) {
          const y = -52 - s * sway * 14;
          accents.lineStyle(4, 0x794529).lineBetween(16 + s * 30, -45, 17 + s * 9, y);
          accents.fillStyle(0xfff1b1).fillCircle(17 + s * 9, y, 5);
        }
      } else if (actor === 'penguin') {
        for (let j = 0; j < 4; j++) {
          const f = (t + j / 4) % 1;
          accents.lineStyle(3, 0x78eeff, 1 - f).strokeCircle(47 + Math.sin(f * 7) * 13, -62 - 83 * f, 4 + 9 * f);
        }
      } else if (actor === 'elephant') {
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
      piece.setPosition(group.x + 76 * group.scaleY * Math.sin(i * 7 + 3 * age), group.y - (165 - age * 168) * group.scaleY)
        .setAngle(i * 45 + 380 * age).setScale(group.scaleY * (1 - age * .6)).setAlpha(1 - age);
    });
  };
}
