import * as T from 'three';
import type Phaser from 'phaser';
import { PLACES, band, marchers, MARCH_SPACING, MARCH_SPEED, paradePoint } from '../../data/parkMap';
import { pathWidth, curbWidth, promenade } from '../../data/promenade';
import { getEarnedStickers } from '../../systems/RewardManager';
import { coachColors } from '../../data/rides';
import { railway, coachSpacing, railRed } from '../../games/coaster/railway';
import { frame } from '../../games/coaster/track';
import { attraction, part } from './landmarks';
import { cream, gold, type Toys } from './Toys';

export const sites = PLACES.filter(p => p.zone === 'park' && p.id !== 'coaster');

export function parkGround(a: Toys, root: T.Group, paint: T.Material, omit?: string) {
  for (const p of sites) {
    if (p.id === 'wheel' || p.id === omit) continue;
    const mesh = attraction(p.id, paint);
    const size = p.id === 'gate' ? p.size : p.size * .91;
    mesh.scale.setScalar(size);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.x = -Math.PI / 10;
    mesh.rotation.y = Math.atan2(630 - p.x, Math.max(280, 530 - p.y)) * .72;
    mesh.position.set(p.x, 2, p.y);
    root.add(mesh);
    const water = p.id === 'aquarium' || p.id === 'duck-boat';
    a.ball(p.x, 0, p.y, 238 * size, 8, 177 * size, cream);
    a.ball(p.x, 2, p.y, 220 * size, 8, 158 * size, water ? 0x35d3ee : 0xffce88);
  }
  promenade.forEach(([x, z], i, path) => {
    const [u, v] = path[(i + 1) % path.length];
    const angle = Math.atan2(x - u, z - v);
    const span = Math.hypot(x - u, z - v) + 6;
    a.flat((x + u) / 2, 0, (z + v) / 2, pathWidth + 2 * curbWidth, 1, span, cream, angle);
    a.flat((x + u) / 2, .45, (z + v) / 2, pathWidth, 1, span, 0xffdc9a, angle);
  });
  a.ball(640, 1, 500, 196, 2, 116, cream);
  a.ball(640, 2, 500, 179, 2, 102, 0xffcb88);
  a.ball(640, 8, 565, 121, 22, 104, cream);
  a.ball(640, 16, 565, 110, 10, 94, 0x56d5ff);
  a.ball(640, 33, 565, 22, 54, 22, 0x56d5ff);
  a.ball(640, 50, 565, 68, 14, 68, 0x56d5ff);
  a.ball(640, 69, 565, 21, 34, 21, 0x56d5ff);
  a.ball(640, 88, 565, 23, 23, 23, gold);
}

// Keep the same banked rails in the distance, with fewer triangles at arena scale.
export function addRails(root: T.Group, distant = false) {
  const paint = new T.MeshPhongMaterial({ color: railRed, shininess: 40 });
  for (const rail of ['left', 'right'] as const) {
    const path = railway.map(section => section[rail]);
    const tube = new T.TubeGeometry(new T.CatmullRomCurve3(path, true),
      path.length * (distant ? 1 : 2), 2.35, distant ? 5 : 8, true);
    root.add(new T.Mesh(tube, paint));
  }
  return paint;
}

export function parkTrain(root: T.Group, paint: T.Material) {
  const cars = coachColors.map(color => {
    const car = part(`coach-${color}`, paint);
    car.scale.setScalar(.62);
    root.add(car);
    return car;
  });
  const basis = new T.Matrix4();
  return (distance: number) => cars.forEach((car, i) => {
    const { center, normal, forward, side } = frame(distance - i * coachSpacing);
    car.position.copy(center).addScaledVector(normal, 7);
    car.quaternion.setFromRotationMatrix(basis.makeBasis(forward, normal, side));
  });
}

export function paradeSheets(scene: Phaser.Scene) {
  return [...band.map(([actor]) => actor), ...getEarnedStickers().map(s => marchers[s.gameId])]
    .map(name => 'march-' + name).filter(key => scene.textures.exists(key));
}

// Use the hub's already loaded walking frames. Depth testing hides the band
// behind buildings, bridge piers and the train, including in the cabin view.
export function parkParade(scene: Phaser.Scene, root: T.Group) {
  const walkers = paradeSheets(scene).map(key => {
    const sheet = scene.textures.get(key).getSourceImage() as HTMLImageElement;
    const map = new T.Texture(sheet);
    map.colorSpace = T.SRGBColorSpace;
    map.needsUpdate = true;
    const sprite = new T.Sprite(new T.SpriteMaterial({ map, alphaTest: .28 }));
    sprite.center.set(.5, .09);
    sprite.scale.set(27, 32.4, 1);
    root.add(sprite);
    return { sprite, map };
  });
  return {
    update(time: number) {
      walkers.forEach(({ sprite, map }, i) => {
        const { x, y, dir } = paradePoint('park', time * MARCH_SPEED - i * MARCH_SPACING);
        const frame = Math.floor(time * 9 + i) % 8;
        map.repeat.set(dir / 8, .5);
        map.offset.set((frame + (dir < 0 ? 1 : 0)) / 8, .5);
        sprite.position.set(x, 3, y);
      });
    },
    dispose() {
      walkers.forEach(({ sprite, map }) => { sprite.material.dispose(); map.dispose(); });
    },
  };
}
