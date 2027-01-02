import { UI } from '../../ui/theme';
import type { PoliceWorld } from './PoliceWorld';
import { getPerformanceProfile } from '../../systems/PerformanceProfile';
import { isThreeEnabled } from '../../three/config';
import Phaser from 'phaser';
import { AttractionScene } from '../attractions/AttractionScene';
import { AudioManager } from '../../systems/AudioManager';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { Voice } from '../../systems/Voice';
import { TOUCH_SLOP } from '../../systems/touch';
import { completeGame, type GameReward } from '../../systems/RewardManager';
import { createStickerCard } from '../../ui/StickerCelebration';
import { Button } from '../../ui/Button';
import { BLOCK, CAPS, Chase, distance, station, TOWN, type Point, type Runner } from './chase';
import { stationPose } from './station';

const clamp = Phaser.Math.Clamp;
const colors = [0xae78ff, 0x1fbea9, 0xff823e];
const progress = (n: number) => Phaser.Math.Easing.Sine.InOut(clamp(n, 0, 1));

export class PoliceScene extends AttractionScene {
  private chase!: Chase;
  private world?: PoliceWorld;
  private visit = 0;
  private loading = false;
  private patrol!: Phaser.GameObjects.Image;
  private receiver!: Phaser.GameObjects.Image;
  private seatPanel!: Phaser.GameObjects.Graphics;
  private seatFaces!: Phaser.GameObjects.Image[];
  private seats!: Phaser.GameObjects.Container;
  private town!: Phaser.GameObjects.Container;
  private officer!: Phaser.GameObjects.Image;
  private views!: ReturnType<PoliceScene['createRunner']>[];
  private hand!: Phaser.GameObjects.Image;
  private hint!: Phaser.GameObjects.Text;
  private stage!: Phaser.GameObjects.Text;
  private stationName!: Phaser.GameObjects.Text;
  private effects!: Phaser.GameObjects.Graphics;
  private flashes!: Phaser.GameObjects.Graphics;
  private gesture!: ScenePointerGesture;
  private reward?: GameReward;
  private elapsed = 0;
  private idle = 0;
  private zoom = 1;

  constructor() { super('PoliceScene'); }

  preload() {
    super.preload();
    for (const name of CAPS) {
      const key = 'march-' + name;
      if (!this.textures.exists(key)) this.load.spritesheet(key, 'assets/toy/' + key + '.webp',
        { frameWidth: 160, frameHeight: 192 });
    }
  }

  private createRunner(name: string, id: number) {
    const key = 'march-' + name;
    const face = () => this.add.image(0, 0, key, 0).setScale(.46);
    const badge = this.add.container(196 + id * 95, 61, [
      this.add.circle(0, 0, 42, colors[id]).setStrokeStyle(5, 0xffffff),
      face(),
    ]).setDepth(12);
    const collected = this.add.image(badge.x, badge.y, 'star').setDisplaySize(72, 72).setDepth(13);
    const marker = this.add.container(0, 0, [
      this.add.circle(0, 0, 44, colors[id]).setStrokeStyle(6, 0xffffff),
      face(),
    ]).setDepth(7);
    const arrow = this.add.triangle(0, 0, 0, 0, 30, 16, 0, 32, colors[id])
      .setStrokeStyle(4, 0xffffff).setDepth(6);
    const body = this.add.image(0, 0, key, 0).setOrigin(.5, .92);
    const star = this.add.image(0, 0, 'star').setDisplaySize(53, 53).setDepth(5);
    const surprise = this.label(0, 0, '!').setFontSize(48).setColor('#fa4a40').setDepth(8);
    return { badge, collected, marker, arrow, body, star, surprise };
  }

  create() {
    this.open('bumper');
    this.chase = new Chase();
    this.reward = undefined;
    this.elapsed = this.idle = 0;
    this.zoom = 1;
    this.town = this.add.container().setDepth(-2);
    const visit = ++this.visit;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.visit++;
      this.world = undefined;
      this.scene.setVisible(true, 'BackdropScene');
    });
    this.loading = isThreeEnabled('police') && getPerformanceProfile().webgl;
    if (this.loading) void this.loadWorld(visit);
    else this.drawTown();
    this.effects = this.add.graphics().setDepth(-1);
    this.flashes = this.add.graphics().setDepth(4);
    this.patrol = this.add.image(0, 0, 'vehicle-police').setDisplaySize(154, 154).setOrigin(.5, .74);
    this.officer = this.add.image(0, 0, 'march-police', 0).setOrigin(.5, .92);
    this.receiver = this.add.image(0, 0, 'march-police', 0).setOrigin(.5, .92).setFlipX(true).setVisible(false);
    this.seatPanel = this.add.graphics();
    this.seatFaces = CAPS.map((cap, i) => this.add.image(101 + i * 65, 0, 'march-' + cap, 0).setScale(.36));
    this.seats = this.add.container(28, 654, [
      this.seatPanel, this.add.image(40, 0, 'vehicle-police').setDisplaySize(71, 71), ...this.seatFaces,
    ]).setDepth(10).setVisible(false);
    this.views = CAPS.map((name, i) => this.createRunner(name, i));
    this.stage = this.label(944, 60, '', 132).setDepth(12);
    this.hand = this.add.image(0, 0, 'help-hand').setDisplaySize(79, 91).setDepth(9);
    this.hint = this.label(640, 671, '도둑을 톡 눌러 봐!', 640).setDepth(10);
    this.stationName = this.label(0, 0, '경찰서', 230).setDepth(7);
    this.gesture = new ScenePointerGesture(this);
    if (this.loading) {
      this.hint.setText('준비하고 있어요!');
      this.patrol.setPosition(640, 376);
      this.officer.setVisible(false);
      this.hand.setVisible(false);
      this.stationName.setVisible(false);
      for (const v of this.views) for (const item of Object.values(v)) item.setVisible(false);
    } else this.beginPatrol();
    this.add.zone(640, 360, 4096, 4096).setInteractive().setDepth(-3)
      .on('pointerdown', (p: Phaser.Input.Pointer) => {
        if (this.loading || this.chase.phase !== 'chase' || this.gesture.active) return;
        const origin = { x: p.worldX, y: p.worldY };
        this.steer(origin);
        AudioManager.sfx('pop');
        this.gesture.begin(p, {
          move: q => { if (distance(q, origin) > TOUCH_SLOP) this.steer(q); },
          release: () => {},
          cancel: () => {},
        });
      });
  }

  private async loadWorld(visit: number) {
    let world: PoliceWorld | undefined;
    try {
      const { PoliceWorld } = await import('./PoliceWorld');
      if (visit !== this.visit) return;
      world = new PoliceWorld(this, this.chase);
      if (world.start()) {
        world.update(0);
        this.world = world;
        this.scene.setVisible(false, 'BackdropScene');
        this.patrol.setVisible(false);
        this.officer.setVisible(false);
      }
    } catch (error) { console.warn('Using flat patrol map', error); }
    if (visit !== this.visit) return;
    if (!this.world) {
      world?.dispose();
      this.drawTown();
    }
    this.beginPatrol();
  }

  private beginPatrol() {
    this.loading = false;
    this.startSearch();
    this.paint(0);
  }

  private drawTown() {
    const { x: w, y: h } = BLOCK;
    const { x, y } = TOWN;
    const ground = this.add.graphics();
    this.town.add(ground);
    ground.fillStyle(0x83ce92).fillRect(-2400, -1600, x + 4800, y + 3200);
    ground.fillStyle(0xffedc2).fillRoundedRect(-63, -63, x + 126, y + 126, 63);
    ground.fillStyle(0x89b2c3).fillRoundedRect(-53, -53, x + 106, y + 106, 53);
    ground.fillStyle(0xfff4d5, .85);
    for (let u = 0; u <= x; u += w) {
      for (let v = 0; v <= y; v += h) {
        if (u < x && v < y) {
          const isStation = station.x === u + w / 2 && station.y === v + h;
          const type = (u / w * 3 + v / h * 5 + (u / w % 2) * 2) % 8;
          const tile = isStation ? 5 : type === 5 ? 0 : type;
          this.town.add(this.add.image(u + w / 2, v + h / 2, 'patrol-' + tile));
        }
        if (u < x) {
          for (let i = 0; i < 5; i++) ground.fillRoundedRect(u + 82 + i * 48, v - 3, 28, 6, 3);
        }
        if (v < y) {
          for (let i = 0; i < 3; i++) ground.fillRoundedRect(u - 3, v + 82 + i * 48, 6, 28, 3);
        }
        if ((u / w + v / h) % 2 === 0 && u < x) {
          for (let i = -2; i <= 2; i++) ground.fillRoundedRect(u + 48, v + i * 16 - 5, 23, 10, 3);
        }
      }
    }
    for (let i = 0; i < 48; i++) {
      const horizontal = i < 28;
      const along = horizontal ? (i % 14) * 194 - 120 : (i % 10) * 180 - 90;
      const across = i < 14 || (i >= 28 && i < 38) ? -155 : (horizontal ? y : x) + 155;
      this.town.add(this.add.image(horizontal ? along : across, horizontal ? across : along, 'bg-tree')
        .setDisplaySize(152, 163));
    }
  }

  private startSearch() {
    const { wave, thieves } = this.chase;
    const fresh = thieves.length === wave;
    this.stage.setText(wave + ' / 3');
    this.idle = 0;
    this.hint.setText('도둑을 톡 눌러 봐!');
    this.views.forEach(({ badge, collected }, id) => {
      const free = thieves.some(thief => thief.id === id);
      badge.setVisible(free);
      collected.setVisible(id < wave && !free);
      if (free) this.tweens.add({ targets: badge, scale: { from: .35, to: 1 },
        ease: 'Back.out', duration: 410, delay: id * 90 });
    });
    const prompt = fresh ? ['start-police', 'police-pair', 'police-trio'][wave - 1]
      : thieves.length === 1 ? 'police-last' : 'police-more';
    if (!this.scene.isPaused()) Voice.speakId(prompt);
  }

  private steer(p: Point) {
    let best = 1;
    let chosen: Runner | undefined;
    for (const thief of this.chase.thieves) {
      const v = this.views[thief.id];
      const d = Math.min(distance(p, v.badge) / 48,
        v.marker.visible ? distance(p, v.marker) / 88 : Infinity,
        this.world && !v.marker.visible ? distance(p, this.world.project(thief, 40)) / 90 :
          v.body.visible ? distance(p, { x: v.body.x, y: v.body.y - 66 }) / 104 : Infinity,
        v.star.visible ? distance(p, v.star) / 64 : Infinity);
      if (d < best) { best = d; chosen = thief; }
    }
    const previous = this.chase.following;
    this.chase.steer(this.world?.ground(p) ?? { x: (p.x - this.town.x) / this.zoom, y: (p.y - this.town.y) / this.zoom }, chosen);
    if (previous !== this.chase.following) {
      this.hint.setText(this.chase.following ? '잘하고 있어!' : '도둑을 톡 눌러 봐!');
      if (this.chase.following) AudioManager.sfx('siren');
    }
    this.idle = 0;
  }

  update(_time: number, delta: number) {
    const c = this.chase;
    if (this.loading || c.phase === 'complete') return;
    const dt = Math.min(delta, 80) / 1000;
    this.elapsed += dt;
    this.idle += dt;
    const before = c.phase, x = c.officer.x;
    c.step(dt);
    if (before !== c.phase) this.transition();
    if (c.phase === 'cuff' && c.age >= .38 && c.age - dt < .38) AudioManager.sfx('snap');
    this.world?.update(delta);
    this.paint(c.officer.x - x);
  }

  private transition() {
    const c = this.chase;
    this.seats.setVisible(c.passengers.length > 0);
    this.seatPanel.clear().fillStyle(0xfffdf1, .96)
      .fillRoundedRect(0, -36, 81 + 65 * c.passengers.length, 72, 36);
    this.seatFaces.forEach((face, i) => {
      const passenger = c.passengers[i];
      face.setVisible(!!passenger);
      if (passenger) face.setTexture('march-' + CAPS[passenger.id], 0);
    });
    switch (c.phase) {
      case 'chase':
        this.startSearch();
        break;
      case 'exit':
        this.gesture.cancel();
        this.hint.setText('경찰차에서 내릴게!');
        // Keep the first sticker even if Home interrupts the automatic escort.
        if (c.wave === 1) this.reward = completeGame('police');
        AudioManager.sfx('latch');
        break;
      case 'cuff': {
        const v = this.views[c.captive!.id];
        this.hint.setText('수갑을 찰칵!');
        Voice.speakId('success-police');
        AudioManager.sfx('pop');
        const at = this.world?.project({ x: c.officer.x + 64, y: c.officer.y + 41 }, 32);
        this.burst(at?.x ?? v.body.x, at?.y ?? v.body.y - 56);
        if (at) v.star.setPosition(at.x, at.y);
        this.tweens.add({ targets: v.star, x: v.badge.x, y: v.badge.y, angle: 360,
          duration: 820, ease: 'Sine.inOut' });
        break;
      }
      case 'board':
        this.hint.setText('경찰차에 타자!');
        AudioManager.sfx('latch');
        break;
      case 'escort':
        AudioManager.sfx('motor');
        this.hint.setText('경찰서로 가는 중이야!');
        Voice.speakId('police-escort');
        break;
      case 'arrival':
        this.hint.setText('경찰서에 도착했어!');
        AudioManager.sfx('radio');
        break;
      case 'unload':
        this.hint.setText('한 명씩 내려요!');
        AudioManager.sfx('click');
        break;
      case 'handoff':
        this.hint.setText('경찰관에게 인계해요!');
        AudioManager.sfx('happy');
        this.burst(782, 197, 'heart');
        break;
      case 'depart':
        this.hint.setText('모두 경찰서에 도착했어!');
        break;
      case 'celebrate': {
        AudioManager.sfx('success');
        if (c.wave === 1 && this.reward?.isNew && this.reward.sticker) {
          const card = createStickerCard(this, this.reward.sticker, true, { x: 640, y: 535, depth: 80 });
          this.time.delayedCall(1380, () => card.destroy());
        }
        if (c.wave === CAPS.length) {
          this.hint.setText('마을의 별을 모두 되찾았어!');
          Voice.speakId('police-done');
        }
        this.confetti();
        break;
      }
      case 'complete':
        this.hint.setY(512);
        new Button(this, 486, 624, UI.actionWidth, UI.actionHeight, '지도', () => this.goHome(),
          { icon: 'home', fill: 0xfff4cd }).setDepth(90);
        new Button(this, 794, 624, UI.actionWidth, UI.actionHeight, '다시 하기', () => this.scene.restart(),
          { icon: 'replay', fill: 0x99f5ce }).setDepth(90);
    }
  }

  private confetti() {
    for (let i = 0; i < 24; i++) {
      const piece = this.add.rectangle(640 + Math.sin(i * 5) * 532, 76, 13, 23,
        [...colors, 0xffdc44][i % 4]).setDepth(11);
      this.tweens.add({ targets: piece, x: piece.x + 80 * Math.cos(i), y: 660, angle: 450,
        alpha: 0, delay: i * 16, duration: 900 + (i % 3) * 150, onComplete: () => piece.destroy() });
    }
  }


  private paint(dx: number) {
    const c = this.chase, t = this.elapsed;
    const { officer, age, phase } = c;
    const dock = stationPose(c);
    const cuff = phase === 'cuff';
    const exit = phase === 'exit', board = phase === 'board';
    if (this.world) {
      this.hand.setVisible(false);
      const markers: Point[] = [];
      for (const [id, v] of this.views.entries()) {
        v.body.setVisible(false);
        v.marker.setVisible(false);
        v.arrow.setVisible(false);
        v.surprise.setVisible(false);
        v.star.setVisible(false);
        const free = phase === 'chase' && c.thieves.find(r => r.id === id);
        if (free) this.drawRunner(free, 0, markers);
        if (c.captive?.id === id && cuff) {
          v.star.setVisible(age < .82);
          if (age >= .82) {
            v.badge.setVisible(false);
            v.collected.setVisible(true);
          }
        }
      }
      const at = this.world.project({ x: c.station.x, y: c.station.y - 92 }, 91);
      this.stationName.setVisible(!!dock || phase === 'celebrate')
        .setPosition(at.x, clamp(at.y, 146, 300));
      return;
    }
    const celebrating = phase === 'celebrate' || phase === 'complete';
    const close = exit ? progress(age / .5) : cuff ? 1 : board ? 1 - progress(age / 1.6) : 0;
    const home = phase === 'escort' ? progress(age / .38) * progress(1 - distance(officer, c.station) / 260)
      : dock || celebrating ? 1 : phase === 'chase' && !c.passengers.length ? 1 - progress(age / .48) : 0;
    const focus = Math.max(close, home);
    const z = this.zoom = 1 + .52 * close + .28 * home;
    const cx = clamp(officer.x, 437, TOWN.x - 437);
    const cy = clamp(officer.y, 140, TOWN.y - 200);
    this.town.setScale(z).setPosition(640 - (cx + (officer.x - cx) * focus) * z,
      405 + home * 48 - (cy + (officer.y - cy) * focus) * z);
    const x = this.town.x + officer.x * z, y = this.town.y + officer.y * z;
    this.effects.clear();
    this.flashes.clear();
    this.hand.setVisible(false);
    this.stationName.setVisible(home > 0);
    if (home) this.drawStation(home, dock?.door ?? 0);

    this.receiver.setVisible(!!dock);
    if (dock) {
      this.drawHandoff(dock, x, y);
      return;
    }
    const apart = exit ? progress(age / .7) : cuff ? 1 : board ? 1 - progress(age / 1.45) : 0;
    this.patrol.setVisible(true).setPosition(x, y - 54 * z * apart).setDisplaySize(154 * z, 154 * z);
    if (dx) this.patrol.setFlipX(dx < 0);
    this.officer.setVisible(apart > .04);
    const ox = x - 55 * z * apart;
    const moving = !!c.target || phase === 'escort';
    const stride = Math.floor(t * (phase === 'escort' ? 10 : 14)) % 8;
    this.shadow(x, y - 54 * z * apart, z, moving);
    if (apart > .04) {
      this.shadow(ox, y, z, exit || board);
      this.officer.setPosition(ox, y).setFrame(cuff ? 8 : stride).setScale(z).setFlipX(false);
    }

    const markers: Point[] = [];
    for (const [id, view] of this.views.entries()) {
      const free = phase === 'chase' && c.thieves.find(r => r.id === id);
      const held = c.captive?.id === id;
      view.body.setVisible(held && (exit || apart > .04));
      view.marker.setVisible(false);
      view.arrow.setVisible(false);
      view.surprise.setVisible(false);
      view.star.setVisible(held && cuff && age < .82);
      if (free) this.drawRunner(free, stride, markers);
      if (held && c.captive) this.drawBoarding(c.captive, x, y, stride, apart);
    }
  }

  private drawRunner(free: Runner, stride: number, markers: Point[]) {
    const { id } = free;
    const { body, marker, arrow, star, surprise } = this.views[id];
    const c = this.chase, t = this.elapsed, z = this.zoom;
    const feet = this.world?.project(free);
    const tx = feet?.x ?? this.town.x + free.x * z, ty = feet?.y ?? this.town.y + free.y * z;
    const selected = c.following === free;
    const bounce = Math.sin(t * 6 + id * 2);
    const top = this.world?.project(free, 120);
    const onScreen = tx >= 62 && tx <= 1218 && ty >= 247 && ty <= 630 && (!top || top.y > 145);
    if (onScreen && !this.world) {
      this.shadow(tx, ty, z, true);
      this.effects.lineStyle(selected ? 7 : 4, colors[id], .92)
        .strokeEllipse(tx, ty, 110 + bounce * 8, 33);
    }
    body.setVisible(onScreen && !this.world).setPosition(tx, ty).setScale(.75 * z).setAlpha(1).setFlipX(free.left)
      .setFrame((stride + id * 3) % 8);
    star.setVisible(onScreen).setPosition(top?.x ?? tx, (top?.y ?? ty - 150 * z) + 8 * bounce).setAngle(12 * bounce);
    surprise.setVisible(onScreen && selected).setPosition(tx + (free.left ? 55 : -55), ty - 124 + 9 * bounce);
    if (!onScreen) {
      const mx = clamp(tx, 94, 1186);
      const desired = clamp(ty - 65, 195, 555);
      const my = [desired, 195, 315, 435, 555].sort((a, b) => Math.abs(a - desired) - Math.abs(b - desired))
        .find(y => markers.every(p => distance(p, { x: mx, y }) >= 96)) ?? desired;
      markers.push({ x: mx, y: my });
      marker.setVisible(true).setPosition(mx, my);
      const angle = Math.atan2(ty - 65 - my, tx - mx);
      arrow.setVisible(true).setPosition(mx + 64 * Math.cos(angle), my + 64 * Math.sin(angle))
        .setRotation(angle);
    }
    if (!c.target && this.idle > 3 && c.thieves[0] === free) {
      this.hand.setVisible(true).setPosition((marker.visible ? marker.x : tx) + 35,
        (marker.visible ? marker.y + 45 : ty - 20) + 12 * bounce);
    }
  }

  private drawHandoff(dock: NonNullable<ReturnType<typeof stationPose>>, x: number, y: number) {
    const { passengers } = this.chase;
    const z = this.zoom;
    const stride = Math.floor(this.elapsed * 11) % 8;
    const carX = x + dock.car * 2.25 * z;
    this.patrol.setPosition(carX, y).setFlipX(false).setDisplaySize(154 * z, 154 * z);
    this.receiver.setPosition(x + 93 * z, y - 66 * z).setScale(.68 * z * dock.dock)
      .setFrame(dock.inside ? 8 : 0);
    const ox = x + dock.driverX * 2.75 * z, oy = y + dock.driverZ * 1.16 * z;
    this.officer.setVisible(dock.exit > 0).setPosition(ox, oy).setScale(.76 * z * dock.exit)
      .setFrame(dock.walking ? stride : 0).setFlipX(dock.driverYaw < -1 && dock.driverZ > 0);
    const next = passengers[passengers.length - 1];
    for (const [id, v] of this.views.entries()) {
      const visible = next?.id === id && dock.stepOut > 0 && dock.inside < 1;
      v.body.setVisible(visible);
      if (!visible) continue;
      const tx = x + dock.passengerX * 2.25 * z;
      const ty = y + (dock.passengerZ * 1.24 * dock.stepOut) * z;
      v.body.setPosition(tx, ty).setScale(.68 * z * dock.stepOut * (1 - dock.inside * .65))
        .setAlpha(1 - dock.inside).setFrame(8 + stride).setFlipX(dock.passengerZ > 0);
    }
  }

  private drawBoarding(start: Runner, x: number, y: number, stride: number, apart: number) {
    const { body, surprise, badge, collected } = this.views[start.id];
    const { officer, phase, age } = this.chase;
    const cuff = phase === 'cuff', z = this.zoom;
    const tx = x + (start.x - officer.x) * z * (phase === 'exit' ? 1 - apart : 0) + 55 * z * apart;
    const ty = y + (start.y - officer.y) * z * (phase === 'exit' ? 1 - apart : 0);
    const walking = phase === 'board' || phase === 'exit';
    this.shadow(tx, ty, z, walking);
    body.setPosition(tx, ty).setScale(.75 * z).setAlpha(1)
      .setFlipX(false)
      .setFrame(cuff && age < .34 ? 0 : walking ? 8 + (stride + 4) % 8 : 8);
    if (phase === 'board' || (cuff && age > .38)) {
      this.flashes.lineStyle(5, 0x466585);
      for (const s of [-1, 1]) this.flashes.strokeCircle(tx + 13 * s * z, ty - 44 * z, 12 * z);
    }
    if (cuff) {
      surprise.setVisible(true).setPosition(tx, ty - (140 + 10 * Math.sin(age * 10)) * z);
      if (age >= .82) {
        badge.setVisible(false);
        collected.setVisible(true);
      }
      if (age > .34 && age < .94) {
        const r = 22 * Math.sin(progress((age - .34) / .6) * Math.PI);
        this.flashes.lineStyle(5, 0xfff782);
        for (let i = 0; i < 8; i++) {
          const ux = Math.cos(i * Math.PI / 4), uy = Math.sin(i * Math.PI / 4);
          this.flashes.lineBetween(tx + 30 * ux, ty - 37 * z + 30 * uy,
            tx + (30 + r) * ux, ty - 37 * z + (30 + r) * uy);
        }
      }
    }
  }

  private shadow(x: number, y: number, scale: number, moving: boolean) {
    this.effects.fillStyle(0x265175, .3).fillEllipse(x, y, 86 * scale, 24 * scale);
    if (!moving) return;
    for (let i = 0; i < 2; i++) {
      const f = (this.elapsed * 3 + i * .5) % 1;
      this.effects.fillStyle(0xfff6d7, .8 * (1 - f))
        .fillCircle(x + (i ? 1 : -1) * (22 + 32 * f) * scale, y - 15 * f, 12 * scale * f);
    }
  }

  private drawStation(alpha: number, open: number) {
    const z = this.zoom;
    const x = this.town.x + this.chase.station.x * z;
    const y = this.town.y + this.chase.station.y * z;
    this.stationName.setAlpha(alpha).setPosition(x, y - 265 * z);
    for (const side of [-1, 1]) {
      const light = (1 + side * Math.sin(this.elapsed * 9)) / 2;
      this.flashes.fillStyle(side < 0 ? 0xff4955 : 0x47caff, light * .46 * alpha)
        .fillCircle(x + side * 45 * z, y - 230 * z, (22 + light * 10) * z);
    }
    if (open) {
      this.effects.fillStyle(0xfff6b0, .92).fillRoundedRect(x - 33 * z * open,
        y - 176 * z, 66 * z * open, 62 * z, 6 * open);
    }
  }
}
