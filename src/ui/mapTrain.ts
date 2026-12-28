import { coachNames } from '../data/rides';
import Phaser from 'phaser';
import { MAP_DEPTH } from '../data/parkMap';
import { frame, Ride } from '../games/coaster/track';
import { coachSpacing } from '../games/coaster/railway';
import { drawMapTrack, project } from './mapTrack';

function paintTrack(scene: Phaser.Scene, models: Phaser.GameObjects.Image[]) {
  const texture = scene.textures.createCanvas('park-track', 1280, 720)!;
  scene.events.once('shutdown', () => scene.textures.remove(texture.key));
  const ctx = texture.context;
  drawMapTrack(ctx);
  const rails = scene.add.image(640, 360, texture.key).setDepth(MAP_DEPTH.rails).setVisible(false);
  const station = models.find(model => model.texture.key === 'scene-place-coaster')!;
  station.setDepth(MAP_DEPTH.station);

  function showTrack(three: boolean) {
    if (three) {
      // Three renders below Phaser. Clear only the rail and station silhouettes
      // from the parade layer so the original 3D view shows through.
      rails.setBlendMode(Phaser.BlendModes.ERASE);
      station.setVisible(true).setBlendMode(Phaser.BlendModes.ERASE);
    } else {
      // The flat map shares Phaser's canvas. Cut out buildings once so the
      // foreground rails stay behind their silhouettes.
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      for (const model of models) {
        if (model === station) continue;
        const { x, y, width, height } = model.getBounds();
        ctx.drawImage(model.texture.getSourceImage() as HTMLImageElement, x, y, width, height);
      }
      ctx.restore();
    }
    texture.refresh();
    rails.setVisible(true);
  }
  return { canvas: texture.canvas, showTrack };
}

export function mapTrain(scene: Phaser.Scene, models: Phaser.GameObjects.Image[]) {
  const track = paintTrack(scene, models);
  const cars = coachNames.map((id, i) => scene.add.image(0, 0, id)
    .setOrigin(.5, .85).setDisplaySize(57, 57).setDepth(MAP_DEPTH.train - i * .5));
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
  return { ...track, update };
}
