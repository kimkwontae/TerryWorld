import { plant, type Plot, type Species } from '../../games/garden/plants';
import { Toys, cream, gold, pi, smooth } from './Toys';

const green = 0x3f9e48;
const leaves = 0x7ac73e;
const tau = pi * 2;

function bloom(t: Toys, id: Species, opening: number, color: number, age: number) {
  if (id === 'tulip') {
    for (let i = 0; i < 6; i++) {
      t.push(0, 0, 0, i * pi / 3);
      t.ball(0, 18, 10 + 12 * opening, 34, 58, 20, i % 2 ? color : 0xff83a5, 0, opening * .42);
      t.pop();
    }
    return;
  }
  const puff = id === 'dandelion' && age > 14;
  const sunflower = id === 'sunflower';
  const petals = puff ? 28 : sunflower ? 16 : id === 'dandelion' ? 21 : 6;
  t.push(0, 0, 0, 0, 1, 0, -.57);
  for (let i = 0; i < petals; i++) {
    const a = i * tau / petals;
    t.push(0, 0, 0, 0, 1, a);
    if (puff) {
      t.ball(0, 34, i % 2 * 9, 14, 19, 15, cream);
    } else {
      t.ball(0, (sunflower ? 38 : 23) * opening, 16 * (1 - opening), petals > 18 ? 10 : 23,
        sunflower ? 42 : 34, 16, color, 0, (1 - opening) * 1.15);
    }
    t.pop();
  }
  const r = sunflower ? 63 : puff ? 69 : 32;
  t.ball(0, 0, 6, r, r, puff ? 60 : 25, sunflower ? 0x984825 : puff ? cream : gold);
  if (sunflower) {
    for (let i = 0; i < 12; i++) {
      t.ball(22 * Math.sin(i * pi / 6), 22 * Math.cos(i * pi / 6), 16, 6, 8, 5, 0xffb04d);
    }
  }
  t.pop();
}

function crop(t: Toys, id: Species, color: number, age: number, pull = 0) {
  const ripeColor = age < 12.6 ? 0x82c945 : age < 14 ? 0xbad94b : color;
  if (id === 'corn' || id === 'peas') {
    t.ball(0, 0, 0, 48, 101, 43, green);
    if (id === 'corn') {
      for (let j = 0; j < 6; j++) {
        for (let i = -1; i <= 1; i++) t.ball(13 * i, j * 13 - 27, 14 - 4 * i * i, 16, 16, 16, j % 2 ? gold : 0xffdf68);
      }
    } else {
      for (let j = -1; j <= 1; j++) t.ball(0, 26 * j, 19, 28, 28, 24, 0xb0e857);
    }
    for (const s of [-1, 1]) t.ball((22 + 30 * pull) * s, -11 - 23 * pull, 12, 16, 84, 20, leaves, -s * (.24 + pull));
  } else if (id === 'cucumber') {
    t.ball(0, 0, 0, 34, 98, 35, 0x429638);
    for (let i = -2; i <= 2; i++) t.ball(6 * (-1) ** i, 13 * i, 16, 4, 5, 3, leaves);
  } else if (id === 'pumpkin' || id === 'watermelon') {
    t.ball(0, 0, 0, 86, 82, 86, ripeColor);
    for (let i = 0; i < 9; i++) {
      t.push(0, 0, 0, i * tau / 9);
      if (id === 'pumpkin') t.ball(0, 0, 32, 44, 76, 43, ripeColor);
      else t.ball(0, 0, 0, 10, 84, 89, 0x19774c);
      t.pop();
    }
    t.rod(2, 42, 0, 10, 28, green, -.23);
  } else if (id === 'strawberry' || id === 'tomato') {
    const berry = id === 'strawberry';
    t.ball(0, 0, 0, berry ? 47 : 61, 54, berry ? 47 : 61, ripeColor);
    if (berry) {
      for (let j = 0; j < 3; j++) {
        for (let i = -1; i <= 1; i++) t.ball(i * 12, j * 11 - 10, 23 - i * i * 4 - (j - 1) ** 2 * 2, 3, 6, 4, cream);
      }
    }
    for (let i = 0; i < 5; i++) {
      t.push(0, 23, 0, i * tau / 5);
      t.ball(0, 0, 10, 10, 6, 29, green, 0, .27);
      t.pop();
    }
  } else if (id === 'potato' || id === 'sweet') {
    for (let i = -1; i <= 1; i++) {
      t.ball(i * 31, 0, Math.abs(i) * 24, 43, id === 'sweet' ? 78 : 54, 48, color, i * .32);
    }
  } else {
    t.ball(0, 0, 0, 53, 81, 54, color);
    t.ball(0, -26, 0, 35, 70, 35, color);
    t.rod(0, -56, 0, 5, 29, color);
  }
}

export function drawPlant(t: Toys, plot: Plot, time: number, pull: number, wet: boolean) {
  const { id, water } = plot;
  const [, , , kind, color] = plant(id);
  const root = kind === 'root', vine = kind === 'vine';
  const height = root ? 59 : vine ? 66 : kind === 'flower' ? 119 : 112;
  const sprout = smooth(water / 3);
  const grown = smooth((water - 2) / 7);
  const h = (12 * sprout + grown * (height - 12)) * (id === 'tulip' ? .78 : 1);
  const swing = .032 * Math.sin(time * 2) + (wet ? .055 * Math.sin(time * 12) : 0);
  t.push(0, pull * 70, 0, 0, 1 - pull * .38, swing);
  if (water < 2) {
    t.ball(0, 4, 0, 36, 15, 26, 0xfbd48b, -.28);
    t.ball(0, 0, 0, 105, 18, 75, 0x925333);
  }
  if (root) {
    t.push(0, -42 + 49 * grown, 23 * grown, 0, .04 + grown * .96);
    crop(t, id, color, water);
    t.pop();
  }
  if (water > .2) {
    t.rod(0, h * .5, 0, 10 * sprout, h, green);
    if (id === 'cucumber' || id === 'peas') t.rod(-15, 72, -16, 8, 146, 0xc18a59);
    for (let i = 0; i < 6; i++) {
      const s = i % 2 ? 1 : -1;
      const length = (35 * sprout + 35 * grown) * smooth((water - i * .74) / 1.8);
      t.push(0, h * (root ? .65 : .26 + i * .087), 0, (i % 3 - 1) * .85);
      t.ball(s * length * .38, length * .25, 0, length * .51, length, length * .25,
        i % 2 ? leaves : green, -s * (.69 + .4 * grown), -.42);
      t.pop();
    }
  }
  if (!root && water > 6) {
    const flower = kind === 'flower';
    const opening = smooth((water - 7) / 4);
    if (flower || water < 13) {
      t.push(0, h, 0, id === 'sunflower' ? .28 * Math.sin(time) : 0,
        (.1 + .9 * smooth((water - 6) / 3)) * (flower ? 1 : .63 * (1 - smooth((water - 10) / 3))));
      bloom(t, id, opening, flower ? color : id === 'strawberry' ? cream : gold, water);
      t.pop();
    }
    if (!flower && water > 10) {
      const growth = .05 + .95 * smooth((water - 10) / 6);
      const multiple = id === 'tomato' || id === 'strawberry';
      for (const side of multiple ? [-1, 1] : [1]) {
        const y = vine ? 38 : h - 18 - 25 * growth;
        const x = vine ? 64 : side * (multiple ? 54 : 46);
        const z = multiple ? 34 : 18;
        const stalk = Math.min(h, y + 46);
        t.link(0, stalk, 0, x, stalk, z, 6, green);
        t.link(x, stalk, z, x, y, z, 5, green);
        t.push(x, y, z, 0, growth, side * .12, -.32);
        crop(t, id, color, water, pull);
        t.pop();
      }
    }
  }
  t.pop();
}
