import { Toys, cream, gold, mint, navy, pi } from './Toys';

const red = 0xf33e34, blue = 0x52ade8, glass = 0x7bd4ee;

export function person(t: Toys, shirt: number, wave: number, helmet = false, spraying = false) {
  const skin = 0xffc693;
  for (const s of [-1, 1]) {
    t.box(s * .135, .17, 0, .203, .33, .23, navy);
    t.box(s * .135, .08, .05, .22, .15, .32, helmet ? gold : cream);
    if (spraying) {
      t.link(s * .23, .55, 0, s * .12, .63, .42, .18, navy);
      t.ball(s * .12, .63, .42, .21, .21, .21, gold);
      continue;
    }
    t.push(s * .24, .58, 0, 0, 1, s * (.35 + wave * 2.25));
    t.rod(0, -.13, 0, .17, .27, shirt);
    t.ball(0, -.28, 0, .19, .2, .19, skin);
    t.pop();
  }
  t.box(0, .47, 0, .53, .51, .38, shirt);
  t.box(0, .36, 0, .54, .069, .39, gold);
  t.ball(0, .99, 0, .78, .73, .69, skin);
  t.ball(0, 1.19, -.09, .83, .54, .74, 0x623a32);
  t.face(0, .96, .34, .57);
  for (const s of [-1, 1]) t.ball(s * .36, 1.08, -.15, .28, .34, .29, 0x603129);
  if (helmet) {
    t.ball(0, 1.3, 0, .92, .6, .87, red);
    t.rod(0, 1.17, .04, 1, .08, red);
    t.ball(0, 1.32, .43, .24, .24, .07, gold);
  }
}

export function truck(t: Toys, distance: number, flash: number, turn: number) {
  t.ball(0, .04, 0, 2.56, .05, 4.35, 0x475670);
  t.box(0, .52, 0, 1.88, .38, 3.82, navy);
  for (const side of [-1, 1]) {
    for (const z of [-1.17, 1.12]) {
      t.push(side * .95, .46, z, z < 0 ? turn : 0, 1, pi / 2, -distance / .445);
      t.rod(0, 0, 0, .89, .39, navy);
      t.rod(0, -side * .21, 0, .55, .06, 0xacc3da);
      t.rod(0, -side * .248, 0, .29, .06, red);
      t.box(0, -side * .284, .08, .12, .025, .09, cream);
      t.pop();
    }
    t.box(side * .98, 1.11, .64, .12, .87, 1.61, 0xe3edf1);
    for (let i = 0; i < 5; i++) t.box(side * 1.05, .84 + i * .146, .63, .03, .043, 1.53, 0x8da3b2);
    t.box(side * .96, 1.21, -1.18, .18, .17, 1.34, cream);
    t.box(side * 1.09, 1.81, -1.64, .23, .38, .22, navy);
  }
  t.box(0, 1.06, .54, 1.99, 1.25, 2.43, red);
  t.box(0, 1.23, -1.29, 1.95, 1.52, 1.56, red);
  t.box(0, 1.77, -1.32, 1.99, .78, 1.51, glass);
  t.box(0, 2.16, -1.32, 2.1, .23, 1.65, red);
  t.box(0, 2.31, -1.31, 1.42, .15, .45, cream);
  for (const s of [-1, 1]) {
    t.box(s * .92, 1.78, -1.97, .13, .71, .16, red);
    t.rod(s * .46, 2.45, -1.31, .42, .27, s > 0 ? blue : red);
    if ((flash > 0 ? 1 : -1) === s) t.light(s * .46, 2.47, -1.31, .55, .46, .55, s > 0 ? 0x8eefff : 0xff9180);
    t.rod(s * .74, 1.01, -2.06, .33, .12, 0xffeb88, 0, pi / 2);
    t.box(s * .61, 1.85, .55, .12, .13, 2.55, 0xffedbc);
    t.box(s * .75, .9, 1.81, .29, .56, .12, navy);
    t.light(s * .75, 1, 1.89, .21, .21, .1, 0xffad56);
    t.light(s * .75, .78, 1.89, .2, .16, .1, 0xfff3d9);
  }
  for (let i = 0; i < 8; i++) t.box(0, 1.84, -.52 + i * .31, 1.21, .08, .095, 0xe9edf7);
  t.box(0, .49, 1.93, 2.04, .26, .32, cream);
  t.box(0, 1.19, 1.78, 1.02, .82, .11, cream);
  for (let i = 0; i < 2; i++) t.box(0, 1.19, 1.86, .58, .21, .065, red, i * pi / 2);
  t.box(0, .57, -2.08, 2.07, .3, .25, cream);
  t.box(0, .92, -2.08, .86, .34, .15, navy);
}

export function tree(t: Toys, x: number, z: number, size: number, sway = 0) {
  t.push(x, 0, z, 0, size, sway);
  t.ball(0, .031, 0, 2.9, .063, 2.2, 0x76b454);
  t.rod(0, 1.09, 0, .48, 2.21, 0xae693c);
  t.ball(0, 2.57, 0, 2.35, 3.68, 2.26, 0x4db667);
  t.ball(-.64, 2.34, .24, 1.73, 2.32, 1.76, 0x83c94c);
  t.ball(.65, 2.14, .41, 1.85, 2.08, 1.79, 0x65c75c);
  t.pop();
}

export function home(t: Toys, style: number) {
  const roof = [red, 0xff9960, mint, 0x826bd6, blue][style % 5];
  t.box(0, .14, 0, 6.9, .31, 5.6, 0xffd990);
  t.box(0, 1.84, 0, 6, 3.56, 4.34, [cream, 0xffca9c, 0xffeba9][style % 3]);
  for (const s of [-1, 1]) {
    t.box(s * 1.56, 4.11, 0, 3.99, .52, 5, roof, -s * .43);
    t.box(s * 1.88, 2.04, 2.18, 1.33, 1.52, .19, cream);
    t.box(s * 1.88, 2.04, 2.29, 1.1, 1.29, .14, glass);
    t.box(s * 1.88, 2.04, 2.4, 1.1, .1, .1, cream);
    t.box(s * 1.88, 2.04, 2.4, .1, 1.32, .11, cream);
  }
  t.box(0, 3.8, 0, 3.8, 1.26, 4.34, cream);
  t.rod(0, 3.76, 2.23, .83, .21, roof, 0, pi / 2);
  t.rod(0, 3.76, 2.35, .55, .1, gold, 0, pi / 2);
  t.box(0, 1.3, 2.2, 1.27, 2.32, .28, roof);
  t.ball(.4, 1.25, 2.36, .21, .21, .18, gold);
  t.box(1.86, 4.25, -.81, .66, 1.8, .8, 0xbb623a);
}

export function station(t: Toys, opening: number, passing: number) {
  for (const s of [-1, 1]) {
    t.push(s * passing * 6, 0, 0);
    t.box(s * 3.62, 2.66, 0, 2, 5.2, 1.5, red);
    t.box(s * 2.76, 2.24, .8, .26, 4.5, .4, cream);
    t.box(s * 3.73, 2.37, .79, .53, 4.3, .2, gold);
    t.pop();
  }
  t.push(0, passing * 4, 0);
  t.box(0, 5, 0, 9.7 + passing * 12, 1.64, 1.69, red);
  t.box(0, 5.81, 0, 10 + passing * 12, .38, 1.98, cream);
  t.rod(0, 5, .98, 1.59, .27, cream, 0, pi / 2);
  for (let j = 0; j < 2; j++) t.box(0, 5, 1.19, 1.04, .34, .11, red, j * pi / 2);
  t.pop();
  for (let j = 0; j < 9; j++) {
    const y = j * .5 + .25 + opening * 4.6;
    if (y < 4.56) t.box(0, y, .34, 5.45, .53, .44, j === 4 ? glass : 0x8595b5);
  }
}

export function landmark(t: Toys, n: number) {
  if (n === 0) {
    tree(t, 0, .85, 1.12);
    t.box(0, .35, -.35, 5.4, .65, .6, 0xf1ab6c);
    return;
  }
  if (n === 2) {
    for (let j = 0; j < 3; j++) {
      t.push(j === 2 ? 0 : j * 2.2 - 1.1, j === 2 ? 2.18 : .73, 1.62);
      t.box(0, 0, 0, 2.16, 1.49, 1.6, gold);
      for (let k = -1; k <= 1; k += 2) t.box(k * .56, 0, 0, .11, 1.52, 1.62, 0xc98642);
      t.pop();
    }
    return;
  }
  if (n === 4) {
    for (const s of [-1, 1]) t.box(s * 1.1, 1.58, 1.15, .28, 4.19, 3.81, s < 0 ? gold : mint, s * .61);
    t.box(0, .84, 1.32, 2.02, 1.77, 2.75, 0xffb964);
    tree(t, -2.9, -.46, 1.23);
    tree(t, 2.98, -1.2, 1.08);
    return;
  }
  home(t, n === 3 ? 2 : n);
  if (n === 1 || n === 3) {
    for (let j = -4; j <= 4; j++) {
      t.box(j * .68, 2.97, 2.62, .7, .55, 1.4, j % 2 ? cream : n === 1 ? red : mint, 0, .34);
    }
    if (n === 1) {
      t.ball(0, 4.07, 2.62, 3.2, 1.26, .77, 0xe99741);
      for (let i = -1; i <= 1; i++) t.ball(i * .72, 4.21, 2.95, .17, .62, .13, cream, -.52);
    }
  }
}
