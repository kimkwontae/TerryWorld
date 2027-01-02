import type Phaser from 'phaser';
import { paradePoint, ROUTES, type District } from '../data/parkMap';
import { AudioManager } from '../systems/AudioManager';
import type { ParkClock } from '../systems/ParkClock';
import { Button } from './Button';
import { CREAM } from './theme';
import { showSet } from '../game/toySets';

// Bake the night lighting once per visit, never per frame. Both renderers
// use the same map coordinates, including the border on wider phones.
export function nightMap(source: CanvasImageSource & { width: number; height: number }, district: District) {
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const ctx = canvas.getContext('2d')!;
  const dx = (canvas.width - 1280) / 2, dy = (canvas.height - 720) / 2;
  ctx.translate(dx, dy);
  ctx.drawImage(source, -dx, -dy);
  const sky = ctx.createLinearGradient(0, -dy, 0, 230);
  sky.addColorStop(0, '#15174b');
  sky.addColorStop(.42, '#332775');
  sky.addColorStop(.69, '#495397');
  sky.addColorStop(1, '#465994');
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = sky;
  ctx.fillRect(-dx, -dy, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#050b27';
  ctx.fillRect(-dx, -dy, canvas.width, canvas.height);

  function glow(x: number, y: number, radius: number, color: string) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, 'transparent');
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  function dot(x: number, y: number, r: number, color: string) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fill();
  }
  for (let i = 0; i < 136; i++) {
    const x = (i * 193.3) % canvas.width - dx;
    const y = (i * 81.7) % (dy + 61) - dy;
    dot(x, y, .7 + i % 4 * .4, i % 3 ? '#8796cc' : '#ffdc89');
    if (i % 5 === 0) glow(x, y, 9, '#7dbaff');
  }

  // Light the edges of the actual parade path, leaving the middle for the band.
  const length = ROUTES[district].length;
  const count = Math.round(length / 66);
  for (let i = 0; i < count; i++) {
    const d = i * length / count;
    const p = paradePoint(district, d), q = paradePoint(district, d + 1);
    const margin = 17 + (p.y - 200) * .014;
    const x = p.x + (q.y - p.y) * margin;
    const y = p.y - (q.x - p.x) * margin;
    glow(x, y, 53, '#653614');
    glow(x, y, 14, '#ffb947');
    dot(x, y, 3.1, '#fff4ac');
  }
  const park = district === 'park';
  if (!park) glow(640, 365, 86, '#d99237');
  glow(640, park ? 301 : 212, park ? 207 : 165, '#6c315d');
  for (const x of park ? [640] : [404, 876]) glow(x, park ? 551 : 340, 78, '#189aca');
  return canvas;
}

export function flatNight(scene: Phaser.Scene, key: string, district: District) {
  const texture = 'night-' + key;
  const image = scene.textures.get(key).getSourceImage() as HTMLImageElement;
  scene.textures.addCanvas(texture, nightMap(image, district));
  scene.events.once('shutdown', () => scene.textures.remove(texture));
  const show = showSet(scene, texture);
  return (alpha: number) => show(alpha > 0, alpha);
}

export function timeButton(scene: Phaser.Scene, clock: ParkClock) {
  const button = new Button(scene, 201, 41, 74, 64, '', () => {
    AudioManager.sfx('click');
    clock.toggle();
  }, { fill: CREAM, radius: 32 });
  button.setDepth(70);
  const sun = scene.add.graphics();
  sun.lineStyle(4, 0xff912b);
  for (let i = 0; i < 8; i++) {
    const x = Math.cos(i * Math.PI / 4), y = Math.sin(i * Math.PI / 4);
    sun.lineBetween(x * 16, y * 16, x * 22, y * 22);
  }
  sun.fillStyle(0xff9c22).fillCircle(0, 0, 13).fillStyle(0xffda3a).fillCircle(0, -1, 11);
  const moon = scene.add.graphics();
  moon.fillStyle(0x35396e).fillCircle(0, 0, 25);
  moon.fillStyle(0xffe185).fillCircle(-2, 0, 17);
  moon.fillStyle(0x35396e).fillCircle(5, -5, 15);
  moon.fillStyle(0xfff1a8).fillCircle(10, -8, 3).fillCircle(3, 1, 1.8);
  button.add([sun, moon]);
  return (alpha: number) => {
    sun.setAlpha(1 - alpha);
    moon.setAlpha(alpha);
  };
}
