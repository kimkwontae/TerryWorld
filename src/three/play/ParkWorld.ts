import * as T from 'three';
import type Phaser from 'phaser';
import { ThreeSceneBase } from '../ThreeSceneBase';
import { VIEW } from '../../game/viewport';
import { nightMap } from '../../ui/parkNight';
import type { District, Place } from '../../data/parkMap';
import { attraction, disposeShapes, toyPaint, wheelModel } from './landmarks';

export class ParkWorld extends ThreeSceneBase {
  private readonly paint = toyPaint();
  private wheel?: ReturnType<typeof wheelModel>;
  private readonly park = new T.Group();
  private readonly ground = new T.Mesh(new T.PlaneGeometry(1792, 960), new T.MeshBasicMaterial());
  private readonly night = new T.Mesh(this.ground.geometry, new T.MeshBasicMaterial({ transparent: true, depthWrite: false }));
  private readonly sun = new T.DirectionalLight(0xfff5e5, 2.3);
  private readonly rim = new T.DirectionalLight(0xfff1de, 1.4);
  private readonly ambient = new T.HemisphereLight(0xffffff, 0xffd8cc, 1.9);
  private elapsed = 0;

  constructor(scene: Phaser.Scene) { super(scene); }

  build(places: Place[], key: string, track?: HTMLCanvasElement) {
    const image = this.phaser.textures.get(key).getSourceImage() as HTMLImageElement;
    let surface: HTMLCanvasElement | HTMLImageElement = image;
    if (track) {
      const ground = document.createElement('canvas');
      ground.width = image.width;
      ground.height = image.height;
      const ctx = ground.getContext('2d')!;
      ctx.drawImage(image, 0, 0);
      ctx.drawImage(track, (ground.width - track.width) / 2, (ground.height - track.height) / 2);
      surface = ground;
    }
    const texture = new T.Texture(surface);
    texture.colorSpace = T.SRGBColorSpace;
    texture.needsUpdate = true;
    this.ground.material.map = texture;
    this.ground.position.set(640, -360, -500);
    this.night.position.set(640, -360, -499);
    this.night.visible = false;
    this.sun.position.set(-5, 8, 6);
    this.rim.position.set(3, 4, -5);
    this.scene.add(this.ambient, this.sun, this.rim, this.park, this.ground, this.night);
    for (const p of places) {
      if (p.id === 'wheel') this.wheel = wheelModel(this.paint);
      const mesh = p.id === 'wheel' ? this.wheel!.root : attraction(p.id, this.paint);
      if (p.id === 'wheel') mesh.rotation.x = Math.PI / 10;
      mesh.name = p.id;
      mesh.position.set(p.x, -p.y - 42 * p.size, 0);
      mesh.scale.setScalar(p.size);
      this.park.add(mesh);
    }
  }

  setNight(alpha: number, district: District) {
    const material = this.night.material;
    if (alpha > 0 && !material.map) {
      const source = this.ground.material.map!.image as HTMLImageElement | HTMLCanvasElement;
      material.map = new T.CanvasTexture(nightMap(source, district));
      material.map.colorSpace = T.SRGBColorSpace;
      material.map.repeat.copy(this.ground.material.map!.repeat);
      material.map.offset.copy(this.ground.material.map!.offset);
    }
    this.night.visible = alpha > 0;
    material.opacity = alpha;
    this.sun.intensity = 2.3 - alpha * 1.1;
    this.sun.color.setRGB(1 - .48 * alpha, .913 - .33 * alpha, .784 + .216 * alpha);
    this.rim.intensity = 1.4 + alpha * .45;
    this.ambient.intensity = 1.9 - .72 * alpha;
    this.ambient.color.setRGB(1 - .38 * alpha, 1 - .32 * alpha, 1);
  }

  override resize() {
    super.resize();
    // Extend the illustrated border only. Keep the paths aligned with the
    // projected building footprints even on ultra-wide phones.
    const map = this.ground.material.map;
    if (!map) return;
    const sx = Math.max(1, VIEW.width / 1792), sy = Math.max(1, VIEW.height / 960);
    this.ground.scale.set(sx, sy, 1);
    this.night.scale.copy(this.ground.scale);
    for (const texture of [map, this.night.material.map]) {
      texture?.repeat.set(sx, sy);
      texture?.offset.set((1 - sx) / 2, (1 - sy) / 2);
    }
  }

  protected onUpdate(dt: number) {
    this.elapsed += dt;
    this.wheel?.turn(this.elapsed * .29);
    const pointer = this.phaser.input.activePointer;
    const look = pointer.isDown ? (pointer.worldX - 640) / 1800 : 0;
    this.park.children.forEach((building, i) => {
      const turn = Math.sin(this.elapsed * .8 + i * 2) * .094 + look;
      building.rotation.y += (turn - building.rotation.y) * Math.min(1, dt * 5);
    });
  }

  protected onDispose() {
    disposeShapes(this.park);
    this.paint.dispose();
    this.night.material.map?.dispose();
    this.night.material.dispose();
    this.ground.geometry.dispose();
    this.ground.material.map?.dispose();
    this.ground.material.dispose();
  }
}
