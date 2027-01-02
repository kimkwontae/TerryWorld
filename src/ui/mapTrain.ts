import { coachNames } from '../data/rides';
import { AudioManager } from '../systems/AudioManager';
import Phaser from 'phaser';
import { MAP_DEPTH } from '../data/parkMap';
import { loop, Ride } from '../games/coaster/track';
import { coachSpacing, railway } from '../games/coaster/railway';
import { drawMapTrack, mapCoach, mapSection } from './mapTrack';

function paintTrack(scene: Phaser.Scene, models: Phaser.GameObjects.Image[]) {
  const texture = scene.textures.createCanvas('park-track', 1280, 720)!;
  scene.events.once('shutdown', () => scene.textures.remove(texture.key));
  const ctx = texture.context;
  drawMapTrack(ctx);
  const rails = scene.add.image(640, 360, texture.key).setDepth(MAP_DEPTH.rails).setVisible(false);
  const station = models.find(model => model.texture.key === 'scene-place-coaster')!;
  station.setDepth(MAP_DEPTH.station);

  // Make the bulbs follow the same projected rails, including the vertical loop.
  function cutOutModels(ctx: CanvasRenderingContext2D, keepStation: boolean) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    for (const model of models) {
      if (keepStation && model === station) continue;
      const { x, y, width, height } = model.getBounds();
      ctx.drawImage(model.texture.getSourceImage() as HTMLImageElement, x, y, width, height);
    }
    ctx.restore();
  }

  let bulbs: Phaser.GameObjects.Image | undefined;
  function lightTrack(alpha: number) {
    if (!bulbs && alpha > 0) {
      const lights = scene.textures.createCanvas('park-lights', 1280, 720)!;
      scene.events.once('shutdown', () => scene.textures.remove(lights.key));
      const g = lights.context;
      // The flat renderer keeps its rails separate from the night terrain.
      if (rails.blendMode !== Phaser.BlendModes.ERASE) {
        g.drawImage(texture.canvas, 0, 0);
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = 'rgba(20, 20, 70, .65)';
        g.fillRect(0, 0, 1280, 720);
        g.globalCompositeOperation = 'source-over';
      }
      railway.forEach((section, i) => {
        if (i % 4) return;
        const { left, right } = mapSection(section, i);
        const color = ['#ffdb64', '#66faff', '#ff85ae'][i % 3];
        for (const { x, y } of [left, right]) {
          const glow = g.createRadialGradient(x, y, 0, x, y, 8);
          glow.addColorStop(0, color);
          glow.addColorStop(1, 'transparent');
          g.fillStyle = glow;
          g.fillRect(x - 8, y - 8, 16, 16);
          g.fillStyle = '#fff9ce';
          g.beginPath();
          g.arc(x, y, 2.1, 0, Math.PI * 2);
          g.fill();
        }
      });
      cutOutModels(g, false);
      lights.refresh();
      bulbs = scene.add.image(640, 360, lights.key).setDepth(MAP_DEPTH.station + .1);
    }
    bulbs?.setAlpha(alpha);
  }

  function showTrack(three: boolean) {
    if (three) {
      // Three renders below Phaser. Clear only the rail and station silhouettes
      // from the parade layer so the original 3D view shows through.
      rails.setBlendMode(Phaser.BlendModes.ERASE);
      station.setVisible(true).setBlendMode(Phaser.BlendModes.ERASE);
    } else {
      // The flat map shares Phaser's canvas. Cut out buildings once so the
      // foreground rails stay behind their silhouettes.
      cutOutModels(ctx, true);
    }
    texture.refresh();
    rails.setVisible(true);
  }
  return { canvas: texture.canvas, showTrack, lightTrack };
}

export function mapTrain(scene: Phaser.Scene, models: Phaser.GameObjects.Image[]) {
  const track = paintTrack(scene, models);
  const cars = coachNames.map((id, i) => scene.add.image(0, 0, id)
    .setOrigin(.5, .85).setDisplaySize(57, 57).setDepth(MAP_DEPTH.train - i * .5));
  const ride = new Ride();
  ride.distance = loop.crest - 200;
  ride.speed = 160;
  const update = (dt: number) => {
    if (ride.finished) ride.distance = 0;
    ride.step(dt);
    const near = Phaser.Math.Clamp(cars[0].y / 720, 0, 1);
    AudioManager.layer('track', .025 + .135 * near * near, .85 + .25 * near);
    cars.forEach((car, i) => {
      const { x, y, flip, rotation, size } = mapCoach(ride.distance - i * coachSpacing);
      car.setPosition(x, y).setDisplaySize(size, size).setFlipX(flip).setRotation(rotation);
    });
  };
  update(0);
  return { ...track, update };
}
