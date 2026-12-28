import { coachNames } from '../data/rides';
import type Phaser from 'phaser';
import { frame, Ride, samples } from '../games/coaster/track';

// Compress the real course into the home map's oblique projection, keeping
// the high sections above their supports and all turns within the viewport.
function project({ x, y, z }: { x: number; y: number; z: number }) {
  return { x: 624 + (x - 640) * .775, y: 67 + z * .825 - y * .206 };
}

// Composite once so both renderers place the entire track behind the buildings.
function paintTrack(scene: Phaser.Scene, key: string) {
  const image = scene.textures.get(key).getSourceImage() as HTMLImageElement;
  const texture = scene.textures.createCanvas('park-track', image.width, image.height)!;
  scene.events.once('shutdown', () => scene.textures.remove(texture.key));
  const ctx = texture.context;
  ctx.drawImage(image, 0, 0);
  ctx.save();
  ctx.translate(image.width / 2 - 640, image.height / 2 - 360);
  const points = samples.map(({ center }) => project(center));
  ctx.strokeStyle = '#338ebac0';
  ctx.lineWidth = 4;
  ctx.fillStyle = '#13a99c';
  points.forEach(({ x, y }, i) => {
    if (i % 5 !== 0) return;
    const bottom = y + samples[i].center.y * .18;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x, bottom, 5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.beginPath();
  points.forEach(({ x, y }) => ctx.lineTo(x, y));
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#fff1bb';
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = '#ea6256';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#ffbf35';
  for (const { x, y } of points) {
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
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
      const s = ride.distance - i * 55;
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
