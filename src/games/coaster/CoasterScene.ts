import Phaser from 'phaser';
import { AttractionScene } from '../attractions/AttractionScene';
import { AudioManager } from '../../systems/AudioManager';
import { SaveManager } from '../../systems/SaveManager';
import { Voice } from '../../systems/Voice';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { withinTouchSlop } from '../../systems/touch';
import { getPerformanceProfile } from '../../systems/PerformanceProfile';
import { isThreeEnabled } from '../../three/config';
import { loadSet } from '../../game/toySets';
import { VIEW } from '../../game/viewport';
import { PLACES } from '../../data/parkMap';
import { onSeat } from './boarding';
import type { CoasterWorld } from './CoasterWorld';
import type { ScenicRide } from './ScenicRide';
import type { Ride } from './track';

const boarding = '친구를 끌어서 롤러코스터에 태워 줘!';
const arrived = '도착했어! 한 번 더 탈까?';

export class CoasterScene extends AttractionScene {
  private world?: CoasterWorld;
  private fallback?: ScenicRide;
  private ride?: Ride;
  private platform!: Phaser.GameObjects.Container;
  private car!: Phaser.GameObjects.Container;
  private hand!: Phaser.GameObjects.Image;
  private guest!: Phaser.GameObjects.Image;
  private gesture!: ScenePointerGesture;
  private dash!: Phaser.GameObjects.Graphics;
  private wheels?: HTMLAudioElement;
  private elapsed = 0;
  private visit = 0;
  private phase: 'boarding' | 'seated' | 'riding' | 'done' = 'boarding';
  private route?: typeof import('./ride');

  constructor() { super('CoasterScene'); }

  preload() {
    super.preload();
    for (const site of PLACES) {
      if (site.zone === 'park' && site.id !== 'coaster') loadSet(this, 'scene-place-' + site.id);
    }
  }

  create() {
    this.open('bumper');
    this.elapsed = 0;
    this.phase = 'boarding';
    this.gesture = new ScenePointerGesture(this);
    this.station();
    const silence = () => this.wheels?.pause();
    this.events.on(Phaser.Scenes.Events.PAUSE, silence);
    this.events.on(Phaser.Scenes.Events.RESUME, this.playWheels, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.PAUSE, silence);
      this.events.off(Phaser.Scenes.Events.RESUME, this.playWheels, this);
      silence();
      this.wheels = undefined;
      this.visit++;
      this.world?.dispose();
      this.world = this.fallback = this.ride = undefined;
      this.scene.setVisible(true, 'BackdropScene');
    });
    const visit = ++this.visit;
    void import('./ride').then(module => {
      if (this.visit !== visit) return;
      this.route = module;
      if (this.phase === 'seated') this.launch();
    }).catch(error => {
      if (this.visit !== visit) return;
      console.warn('Cannot load coaster', error);
      this.label(640, 227, '이 기기에서는 3D 놀이를 열 수 없어요', 800).setDepth(10);
    });
    Voice.speak(boarding);
  }

  private station() {
    const bg = this.add.graphics();
    for (let i = -5; i < 14; i++) {
      const x = i * 160;
      bg.fillStyle(i % 2 ? 0x5fcda4 : 0x82db89).fillEllipse(x, 472, 372, 265 + 90 * Math.cos(i * 4));
      bg.fillStyle(0xfffdf5, .86).fillEllipse(x * 2, 183, 168, 55).fillCircle(x * 2 + 15, 157, 41);
    }
    bg.fillStyle(0xa2df83).fillRect(-900, 415, 3200, 950);
    bg.fillStyle(0x91d872).fillEllipse(527, 430, 467, 169);
    const castle = this.add.image(516, 268, 'scene-place-gate').setScale(.46);
    const floor = this.add.graphics();
    floor.fillStyle(0xffde9a).fillRect(-900, 504, 3200, 900);
    for (let i = -10; i < 26; i++) {
      floor.fillStyle(0xe8ab6e).fillRect(i * 92, 507, 5, 820);
      if (i % 2) floor.fillStyle(0xfff8de).fillRoundedRect(i * 92, 588, 88, 12, 6);
    }
    for (const y of [535, 577]) {
      floor.fillStyle(0x9e4457).fillRoundedRect(563, y, 1850, 21, 10);
      floor.fillStyle(0xff5563).fillRoundedRect(563, y, 1850, 13, 6);
    }
    floor.fillStyle(0x9b6738, .26).fillEllipse(242, 568, 246, 44);
    const ring = this.add.circle(852, 370, 199, 0xffedab, .58).setStrokeStyle(9, 0xfffcdf);
    this.tweens.add({ targets: ring, scale: 1.08, yoyo: true, repeat: -1, duration: 680 });
    const arrow = this.add.graphics().fillStyle(0xffffff)
      .fillRoundedRect(402, 407, 111, 31, 13).fillTriangle(494, 379, 558, 422, 494, 465);
    this.tweens.add({ targets: arrow, x: 29, yoyo: true, repeat: -1, duration: 610 });
    this.car = this.add.container(853, 377, [
      this.add.image(0, 0, 'coaster-seat'), this.add.image(0, 0, 'coaster-front'),
    ]).setScale(.89);
    this.guest = this.add.image(244, 427, 'person-kid').setDisplaySize(305, 305).setFlipX(true);
    const hint = this.label(640, 663, boarding, 905);
    this.hand = this.add.image(0, 0, 'help-hand').setDisplaySize(88, 97);
    this.platform = this.add.container(0, 0, [bg, castle, floor, ring, arrow, this.car, this.guest, hint, this.hand]);
    this.add.zone(244, 427, 327, 360).setInteractive()
      .on('pointerdown', (p: Phaser.Input.Pointer) => {
        if (this.phase !== 'boarding' || this.gesture.active) return;
        const start = { x: p.worldX, y: p.worldY };
        this.guest.setScale(this.guest.scaleX * 1.09);
        this.hand.setVisible(false);
        AudioManager.sfx('pop');
        const restore = () => {
          this.elapsed = 0;
          this.guest.setPosition(244, 427).setDisplaySize(305, 305);
        };
        this.gesture.begin(p, {
          move: q => this.guest.setPosition(q.x, q.y - 30),
          cancel: restore,
          release: q => {
            if (!withinTouchSlop(start.x, start.y, q.x, q.y) &&
                !onSeat(q.x, q.y)) return restore();
            this.guest.setVisible(false);
            this.car.addAt(this.add.image(0, -62, 'rider-kid').setDisplaySize(282, 321), 1);
            ring.setVisible(false);
            arrow.setVisible(false);
            hint.setText('자, 출발한다!');
            this.phase = 'seated';
            this.elapsed = 0;
            this.burst(853, 313);
            AudioManager.sfx('click');
            Voice.speak('자, 출발한다!');
            this.tweens.add({ targets: this.car, y: 391, duration: 175, yoyo: true, ease: 'Sine.inOut' });
            this.tweens.add({ targets: this.car, x: 2080, duration: 720, delay: 590, ease: 'Quad.in' });
          },
        });
      });
  }

  private playWheels() {
    if (this.phase === 'riding' && this.wheels && SaveManager.getSettings().sfx) {
      void this.wheels.play().catch(() => {});
    }
  }

  private launch() {
    if (!this.route || this.elapsed < 1.28 || this.phase !== 'seated') return;
    const { Ride, CoasterWorld, ScenicRide } = this.route;
    this.ride = new Ride();
    if (isThreeEnabled('coaster') && getPerformanceProfile().webgl) {
      const world = new CoasterWorld(this, this.ride);
      try {
        if (world.start()) {
          world.build();
          this.world = world;
          this.scene.setVisible(false, 'BackdropScene');
        }
      } catch (error) {
        console.warn('Using scenic coaster', error);
      }
      if (!this.world) world.dispose();
    }
    if (!this.world) this.fallback = new ScenicRide(this, this.ride);
    this.phase = 'riding';
    this.wheels = new Audio('assets/audio/sfx/coaster.ogg');
    this.wheels.loop = true;
    this.wheels.preservesPitch = false;
    this.wheels.volume = 0;
    this.playWheels();
    this.platform.setVisible(false);
    this.cameras.main.fadeIn(330, 255, 248, 217);
    this.dash = this.add.graphics().setDepth(4);
    this.add.image(640, 681, 'star').setDisplaySize(67, 67).setDepth(5);
    AudioManager.sfx('whoosh');
  }

  update(_time: number, delta: number) {
    this.elapsed += Math.min(delta, 80) / 1000;
    if (this.phase === 'boarding') {
      const f = Phaser.Math.Easing.Sine.InOut(Math.min(1, (this.elapsed % 3) / 2));
      this.hand.setVisible(!this.gesture.active && f < 1)
        .setPosition(256 + 569 * f, 467 - 47 * f - 84 * Math.sin(f * Math.PI));
    }
    if (this.phase === 'seated') this.launch();
    if (!this.ride || this.phase !== 'riding') return;
    const r = this.ride, before = r.distance;
    r.step(delta / 1000);
    if (this.wheels) {
      this.wheels.volume = .44 * r.speed / 296;
      const rate = .65 + r.speed / 330;
      if (Math.abs(this.wheels.playbackRate - rate) > .04) this.wheels.playbackRate = rate;
    }
    this.world?.update(delta);
    this.fallback?.update(delta);
    for (const { distance, cheer } of this.route!.drops) {
      if (before < distance && r.distance >= distance) {
        AudioManager.sfx('whoosh');
        if (cheer) Voice.speak('우와, 신난다!');
      }
    }
    const { lift, crest, entry, exit } = this.route!.loop;
    const onLift = (r.distance > 180 && r.distance < 635) || (r.distance > lift && r.distance < crest);
    if (onLift && Math.floor(before / 48) < Math.floor(r.distance / 48)) {
      AudioManager.sfx('click');
    }
    if (before < entry && r.distance >= entry) AudioManager.sfx('whoosh');
    if (before < exit && r.distance >= exit) AudioManager.sfx('happy');
    const top = 641 + 2 * Math.sin(r.distance * .23) * r.speed / 295;
    this.dash.clear().fillStyle(0xd63853).fillRoundedRect(183, top, 914, 530, 83)
      .fillStyle(0xff5260).fillRoundedRect(175, top + 12, 930, 530, 81)
      .fillStyle(0xffca3a).fillRoundedRect(197, top + 19, 886, 357, 60)
      .fillStyle(0xf04456).fillRoundedRect(196, top + 32, 888, 339, 59)
      .fillStyle(0xffefc7).fillCircle(640, 680, 51).fillStyle(0x2e94d5).fillCircle(640, 680, 42);
    for (const x of [363, 917]) {
      this.dash.lineStyle(25, 0x304774).strokeRoundedRect(x - 82, top - 19, 164, 69, 26)
        .lineStyle(6, 0x527aa0).lineBetween(x - 55, top - 23, x + 55, top - 23);
    }
    if (VIEW.padY > 350) this.dash.fillStyle(0xf04456).fillRect(246, 944, 788, VIEW.padY);
    if (r.finished) {
      this.phase = 'done';
      this.wheels?.pause();
      Voice.speak(arrived);
      this.label(640, 206, arrived, 750).setDepth(70);
      this.burst(640, 360);
      this.finish(380);
    }
  }
}
