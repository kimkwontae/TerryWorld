import * as T from 'three';
import { skies } from '../../games/wheel/orbit';
import { railway } from '../../games/coaster/railway';
import type { Toys } from './Toys';

export function parkLight(scene: T.Scene, light: number) {
  const sky = skies[light];
  if (light) {
    const night = light === 2;
    for (const node of scene.children) {
      if (node instanceof T.HemisphereLight) {
        node.color.setHex(night ? 0xadb5ff : 0xffdfbb);
        node.groundColor.setHex(night ? 0xb884c8 : 0xffabaa);
        node.intensity = night ? .85 : 1.45;
      }
      if (node instanceof T.DirectionalLight) {
        node.color.setHex(night ? 0x9bb7ff : 0xffaf64);
        node.intensity *= night ? .48 : .94;
        node.position.y *= .4;
      }
    }
  }
  return sky;
}

export function railLights(a: Toys) {
  railway.forEach(({ left, right }, i) => {
    if (i % 3) return;
    for (const p of [left, right]) a.light(p.x, p.y + 3, p.z, 7, 7, 7,
      [0xffea86, 0xff86b0, 0x69fff6][i / 3 % 3]);
  });
}
