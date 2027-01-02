import Phaser from 'phaser';
import { AttractionScene } from '../attractions/AttractionScene';
import { PLACES } from '../../data/parkMap';
import { loadSet } from '../../game/toySets';
import { VIEW } from '../../game/viewport';
import { isThreeEnabled } from '../../three/config';
import { getPerformanceProfile } from '../../systems/PerformanceProfile';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { Voice } from '../../systems/Voice';
import { voicePrompt } from '../../systems/speechPath';
import { AudioManager } from '../../systems/AudioManager';
import { cabins, paints } from '../../data/rides';
import { SaveManager } from '../../systems/SaveManager';
import { setBackdrop } from '../../game/backdrop';
import { withinTouchSlop } from '../../systems/touch';
import { SkyPlay } from './SkyPlay';
import { Orbit, duration } from './orbit';
import type { Ride, ScenicRide, CoasterWorld } from '../coaster/ride';

export class WheelScene extends AttractionScene {
  private orbit?: Orbit;
  private phase: Orbit['activity'] = 'view';
  private skyPlay!: SkyPlay;
  private rideNumber?: number;
  private train?: Ride;
  private world?: CoasterWorld;
  private fallback?: ScenicRide;
  private gesture!: ScenePointerGesture;
  private station!: Phaser.GameObjects.Container;
  private cabinFrame!: Phaser.GameObjects.Graphics;
  private hint!: Phaser.GameObjects.Text;
  private selected = -1;
  private visit = 0;
  private module?: typeof import('../coaster/ride');

  constructor() { super('WheelScene'); }

  preload() {
    super.preload();
    for (const p of PLACES) {
      if (p.zone === 'park' && p.id !== 'coaster') loadSet(this, 'scene-place-' + p.id);
    }
  }

  create() {
    this.open('park');
    this.selected = -1;
    this.gesture = new ScenePointerGesture(this);
    this.hint = this.label(640, 658, voicePrompt('start-wheel')!, 995).setDepth(15);
    this.station = this.boarding();
    Voice.speakId('start-wheel');
    const visit = ++this.visit;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.visit++;
      this.world?.dispose();
      this.orbit = this.world = this.train = this.fallback = undefined;
      this.scene.setVisible(true, 'BackdropScene');
    });
    void import('../coaster/ride').then(module => {
      if (this.visit === visit) this.module = module;
    }).catch(() => {
      if (this.visit === visit) this.hint.setText('이 기기에서는 3D 놀이를 열 수 없어요');
    });
  }

  private boarding() {
    const g = this.add.graphics();
    for (let i = -5; i <= 5; i++) {
      const x = 640 + i * 217;
      g.fillStyle(0xffffff, .85).fillEllipse(x * 2 - 640, 187, 214, 61)
        .fillCircle(x * 2 - 662, 153, 55).fillCircle(x * 2 - 593, 171, 42);
      g.fillStyle(i % 2 ? 0x62cd92 : 0x91de79).fillEllipse(x, 685, 454, 465 - 124 * Math.cos(i));
    }
    g.fillStyle(0x99dd78).fillRect(-800, 572, 2800, 800);
    const group = this.add.container(0, 0, [g]);
    for (const [x, key] of [[129, 'carousel'], [1138, 'gate']] as const) {
      group.add(this.add.image(x, 489, 'scene-place-' + key).setScale(.43));
    }
    const axle = this.add.graphics();
    group.add(axle);
    const arc = (i: number) => ({
      x: 640 + Math.sin((i - 2) * .57) * 495, y: 690 - Math.cos((i - 2) * .57) * 492,
    });
    for (let i = 0; i < 5; i++) {
      const { x, y } = arc(i);
      const next = arc(i + 1);
      axle.lineStyle(22, 0xffbc36).lineBetween(x, y, next.x, next.y);
      axle.lineStyle(9, 0xfff6c7).lineBetween(x, y, next.x, next.y);
      axle.lineStyle(18, 0xffffff).lineBetween(x, y, 640, 690);
      const car = this.add.image(x, y, 'wheel-' + cabins[i]).setDisplaySize(202, 202).setInteractive();
      group.add(car);
      this.tweens.add({ targets: car, y: y + 9, yoyo: true, duration: 870, delay: 120 * i, repeat: -1 });
      car.on('pointerdown', () => {
        if (this.selected >= 0) return;
        this.selected = i;
        this.tweens.killTweensOf(car);
        group.bringToTop(car);
        this.burst(car.x, car.y);
        AudioManager.sfx('latch');
        this.tweens.add({ targets: car, x: 640, y: 365, scale: 2.3, duration: 625, ease: 'Cubic.inOut',
          onComplete: () => { this.readyToBoard = true; } });
      });
    }
    axle.fillStyle(0x23aebe).fillCircle(640, 675, 179).fillStyle(0xfffbdf).fillCircle(640, 675, 156);
    group.add(this.add.image(640, 561, 'star').setDisplaySize(102, 102));
    for (let i = 0; i < 5; i++) {
      const { x, y } = arc(i);
      const sparkle = this.add.image(x + 71, y - 56, 'star').setDisplaySize(46, 46);
      group.add(sparkle);
      this.tweens.add({ targets: sparkle, angle: 32, alpha: .32, yoyo: true, repeat: -1, duration: 610, delay: 122 * i });
    }
    this.readyToBoard = false;
    return group;
  }

  private readyToBoard = false;
  private board(module: typeof import('../coaster/ride')) {
    this.readyToBoard = false;
    this.rideNumber ??= SaveManager.get().playedGames.wheel ?? 0;
    const orbit = this.orbit = new Orbit(this.rideNumber++);
    AudioManager.layer('gears', .16);
    setBackdrop(this, orbit.sky.sky, orbit.sky.horizon);
    const train = this.train = new module.Ride();
    // The train turns upside down as the cabin reaches its highest view.
    train.distance = module.loop.top - 2040;
    train.speed = 148;
    if (isThreeEnabled('wheel') && getPerformanceProfile().webgl) {
      const world = new module.CoasterWorld(this, train, orbit);
      try {
        if (world.start()) {
          world.build();
          this.world = world;
          this.scene.setVisible(false, 'BackdropScene');
        }
      } catch (error) { console.warn('Using scenic view', error); }
      if (!this.world) world.dispose();
    }
    if (!this.world) this.fallback = new module.ScenicRide(this, train, orbit);
    if (!this.world && orbit.light) {
      this.add.rectangle(640, 360, 4096, 4096, orbit.light === 2 ? 0x241353 : 0xff6329,
        orbit.light === 2 ? .35 : .16).setDepth(.5);
    }
    this.station.destroy();
    this.phase = 'view';
    this.skyPlay = new SkyPlay(this, orbit);
    this.cabinFrame = this.add.graphics().setDepth(5);
    this.cameras.main.fadeIn(490, 255, 250, 221);
    this.hint.setY(620).setText(voicePrompt('wheel-look')!);
    Voice.speakId('wheel-look');
    this.add.zone(640, 360, 4096, 4096).setInteractive()
      .on('pointerdown', (p: Phaser.Input.Pointer) => {
        if (this.gesture.active || orbit.finished) return;
        const startX = p.worldX, startY = p.worldY;
        let x = startX, y = startY, panning = false;
        this.gesture.begin(p, {
          move: q => {
            if (!panning && withinTouchSlop(startX, startY, q.x, q.y)) return;
            panning = true;
            orbit.pan(q.x - x, q.y - y);
            x = q.x;
            y = q.y;
            this.hint.setVisible(false);
          },
          release: q => {
            if (!panning && withinTouchSlop(startX, startY, q.x, q.y)) this.skyPlay.tap(startX, startY);
          },
          cancel: () => {},
        });
      });
  }

  update(_time: number, delta: number) {
    if (this.readyToBoard && this.module) this.board(this.module);
    const orbit = this.orbit;
    if (!orbit || !this.train || orbit.finished) return;
    const previous = orbit.time;
    orbit.step(delta / 1000, this.gesture.active);
    if (this.train.finished) this.train.distance = 0;
    this.train.step(delta / 1000);
    this.world?.update(delta);
    this.fallback?.update(delta);
    const g = this.cabinFrame.clear();
    const { left, top, width, height } = VIEW;
    g.lineStyle(77, paints[this.selected]).strokeRoundedRect(left, top - 8, width, height + 8, 128)
      .lineStyle(13, 0xffe5a7).strokeRoundedRect(left + 38, top + 30, width - 76, height - 68, 96);
    const bar = top + height - 30;
    g.fillStyle(0xfffbec).fillRoundedRect(482, bar - 5, 316, 10, 5)
      .fillStyle(0x235681).fillCircle(490 + orbit.time / duration * 300, bar, 14);
    if (this.phase !== orbit.activity) {
      this.phase = orbit.activity;
      if (orbit.activity === 'view' || orbit.time >= 19) this.hint.setVisible(false);
      else this.rideHint(this.hint, `wheel-${orbit.activity}`);
    }
    if (previous < duration / 2 && orbit.time >= duration / 2) {
      Voice.followId('wheel-sky');
      this.skyPlay.firework(640, 243);
    }
    this.skyPlay.update();
    if (orbit.finished) {
      this.gesture.cancel();
      Voice.speakId('wheel-done');
      this.hint.setVisible(true).setY(178).setText(voicePrompt('wheel-done')!);
      this.finish(270);
    }
  }
}
