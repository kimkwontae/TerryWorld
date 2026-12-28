import { coachNames } from '../data/rides';
import type Phaser from 'phaser';
import { frame, Ride } from '../games/coaster/track';
import { coachSpacing } from '../games/coaster/railway';
import { drawMapTrack, project } from './mapTrack';

// Composite once so both renderers place the entire track behind the buildings.
function paintTrack(scene: Phaser.Scene, key: string) {
  const image = scene.textures.get(key).getSourceImage() as HTMLImageElement;
  const texture = scene.textures.createCanvas('park-track', image.width, image.height)!;
  scene.events.once('shutdown', () => scene.textures.remove(texture.key));
  const ctx = texture.context;
  ctx.drawImage(image, 0, 0);
  ctx.save();
  ctx.translate(image.width / 2 - 640, image.height / 2 - 360);
  drawMapTrack(ctx);
  ctx.restore();
  texture.refresh();
  return scene.add.image(640, 360, texture.key).setDepth(-8);
}

export function mapTrain(scene: Phaser.Scene, key: string) {
  const surface = paintTrack(scene, key);
  const cars = coachNames.map((id, i) => scene.add.image(0, 0, id)
    .setOrigin(.5, .85).setDisplaySize(57, 57).setDepth(14 - i));
  const ride = new Ride();
  ride.distance = 152;
  ride.speed = 160;
  const update = (dt: number) => {
    if (ride.finished) ride.distance = 0;
    ride.step(dt);
    cars.forEach((car, i) => {
      const s = ride.distance - i * coachSpacing;
      const p = project(frame(s).center);
      const q = project(frame(s + 14).center);
      const dx = q.x - p.x;
      car.setPosition(p.x, p.y).setFlipX(dx < 0)
        .setRotation(Math.atan2(q.y - p.y, Math.abs(dx) + 6) * (dx < 0 ? -1 : 1));
    });
  };
  update(0);
  return { surface, update };
}
