import { Toys, cream, gold, navy, pi, mix } from '../../three/play/Toys';

const blue = 0x296adc, white = 0xfffcf6, skin = 0xffca95;
export const caps = [0xad74f5, 0x22bc9f, 0xff8544];
const sides = [-1, 1];

// Facing the camera at yaw zero. Keep the cuffs attached to the moving
// hands as the runner walks from the officer to the rear door.
export function person(a: Toys, id: number, step: number, cuff = 0, reach = 0, seated = false) {
  const police = id < 0, color = police ? blue : caps[id];
  a.push(0, Math.abs(step) * 2, 0);
  a.ball(0, 20, 0, 20, 23, 15, police ? 0x62bbff : white);
  a.rod(0, 14, 0, 19, 5, navy);
  a.rod(0, 22, 0, 20, 3, police ? blue : navy);
  if (police) a.ball(5, 24, 7, 5, 6, 2, gold);
  else a.ball(0, 24, -8, 22, 22, 16, 0xd99243);
  for (const s of sides) {
    if (!seated) {
      a.link(s * 5, 14, 0, s * 6, 4, step * s * 8, 7, navy);
      a.ball(s * 6, 3, 2 + step * s * 8, 10, 7, 13, 0x384265);
    }
    const hx = s * mix(13, 6.3, cuff);
    const hy = 16 + 3 * cuff + 4 * reach;
    const hz = mix(4 - s * step * 7, 13, cuff) + 21 * reach;
    const elbowX = s * mix(13, 10, reach);
    a.link(s * 9, 24, 0, elbowX, 18, hz / 2, 6.6, color);
    a.ball(elbowX, 18, hz / 2, 6.8, 6.8, 6.8, color);
    a.link(elbowX, 18, hz / 2, hx, hy, hz, 6.4, color);
    a.ball(hx, hy, hz, 8.7, 8.7, 9, skin);
    if (cuff > .5) {
      for (let j = 0; j < 12; j++) {
        const t = j * pi / 6;
        a.ball(hx + 5.1 * Math.sin(t), hy + 5.1 * Math.cos(t), hz + 2, 3.4, 3.4, 4, j < 4 ? 0xe3f8ff : 0x637a98);
      }
    }
    a.ball(15 * s, 37, 0, 6, 8, 7, skin);
  }
  if (cuff > .5) a.rod(0, 19, 16, 3, 6, 0xb2def7, pi / 2);
  a.ball(0, 39, -2, 34, 32, 31, 0x573d47);
  a.ball(0, 37, 1, 32, 29, 30, skin);
  if (!police) {
    for (const s of sides) a.ball(6.6 * s, 38, 14, 16, 11, 4, navy);
  }
  for (const s of sides) {
    a.ball(6.4 * s, 38, 16, 4.9, 6, 2.5, police ? navy : white);
    a.ball(6.4 * s, 38, 17, 3.6, 4.7, 2, navy);
    a.light(6.4 * s - .6, 38.8, 18, 1.3, 1.4, 1, white);
    a.ball(9.5 * s, 32.5, 12.4, 4, 2, 2.4, 0xff887d);
  }
  a.ball(0, 31, 15, 5, police ? 3 : 1.5, 2, navy);
  a.ball(0, 49, 0, 36, 17, 34, color);
  a.rod(0, 46, 0, 37, 5, police ? navy : color);
  if (police) {
    a.ball(0, 45, 14, 34, 3, 21, navy);
    a.ball(0, 50, 16.5, 9, 9, 3, gold);
  } else a.ball(0, 57, -2, 10, 9, 10, color);
  a.pop();
}

// Local +X is the bonnet. Each door rotates about its front hinge.
export function patrolCar(a: Toys, time: number, travel: number, front: number, rear: number) {
  a.ball(0, .6, 0, 114, 1.2, 66, 0x5a8293);
  a.box(0, 19, 0, 112, 26, 56, white);
  a.box(0, 15, 0, 115, 11, 57, blue);
  a.box(0, 10, 0, 116, 6, 57, navy);
  a.box(-5, 52, 0, 70, 7, 54, white);
  a.box(-5, 56, 0, 14, 3, 40, navy);
  a.box(55, 20, 0, 4, 11, 28, navy);
  for (const side of sides) {
    const lit = side * Math.sin(time * 8) > 0;
    const c = side > 0 ? 0xff404e : 0x328dff;
    a.box(-5, 60, side * 11, 13, 9, 19, c);
    a.light(-5, 62, side * 11, 12, 7, 17, lit ? 0xfff4cb : c);
    a.box(55, 23, side * 19, 6, 10, 12, gold);
    a.light(57, 24, side * 19, 4, 8, 9, 0xfffce1);
    a.box(-55, 24, side * 19, 6, 10, 12, 0xff465d);
    for (const x of [-36, 36]) {
      a.rod(x, 12, 27 * side, 25, 9, navy, 0, pi / 2);
      a.rod(x, 12, 32 * side, 15, 3, cream, 0, pi / 2);
      a.box(x, 12, 34 * side, 5, 12, 2, blue, travel / 12);
    }
    for (const x of [-38, -5, 28]) a.box(x, 40, side * 24, 4, 23, 4, navy);
    for (const x of [-5, 28]) {
      a.push(x, 0, 27 * side, side > 0 ? (x === 28 ? front : rear) * 1.24 : 0);
      a.box(-16, 24, 0, 32, 19, 4, white);
      a.box(-16, 18, 0, 32, 8, 5, blue);
      a.box(-25, 29, 2 * side, 8, 2, 2, navy);
      if (x === 28) a.ball(-13, 24, 3 * side, 12, 13, 3, gold);
      a.pop();
    }
  }
  a.box(-42, 40, 0, 4, 21, 47, 0x536e98, .19);
  a.box(33, 40, 0, 4, 21, 47, 0x8ddffc, .31);
  a.box(40, 32, 0, 21, 3, 36, blue);
  a.box(-54, 25, 0, 6, 9, 24, white);
}
