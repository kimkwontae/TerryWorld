import Phaser from 'phaser';
import { PlayScene } from '../PlayScene';
import { AudioManager } from '../../systems/AudioManager';
import { SaveManager } from '../../systems/SaveManager';
import { Voice } from '../../systems/Voice';
import { WebAudioBus } from '../../systems/WebAudioBus';
import { Button } from '../../ui/Button';
import { arrow } from '../../ui/parkArt';
import { drawToyPanel } from '../../ui/toyPanel';
import { gameText } from '../../ui/gameText';
import { UI, INK } from '../../ui/theme';
import { THREE_PERFORMANCE } from '../../three/config';
import { FlatGarden, type GardenView } from './FlatGarden';
import { grow, growthWords, harvest, plant, plants, restoreGarden, ripe, stage, starter, starterLine,
  type GardenSave, type Species } from './plants';

const plantHint = '우리 뭐 심어 볼까? 씨앗을 골라 봐.';
const waterHint = '오른쪽 아래 분무기로 물을 줘 볼까?';
const nozzle = { x: 1107, y: 532 };
const friends = ['나비', '꿀벌', '개구리', '달팽이', '무당벌레', '바람개비'];

export class GardenScene extends PlayScene<GardenView> {
  private garden!: GardenSave;
  private tray!: Phaser.GameObjects.Container;
  private selection!: Phaser.GameObjects.Graphics;
  private bars!: Phaser.GameObjects.Graphics;
  private sprayer!: Phaser.GameObjects.Image;
  private bottleIcon!: Phaser.GameObjects.Image;
  private mist!: Phaser.GameObjects.Graphics;
  private book?: Phaser.GameObjects.Container;
  private page = 0;
  private selected?: Species;
  private wateringTime = 0;
  private dirty = false;
  private saveIn = 0;
  private labels: Phaser.GameObjects.Text[] = [];

  constructor() { super('GardenScene'); }

  create(): void {
    this.garden = restoreGarden(SaveManager.get().garden);
    this.page = 0;
    this.book = undefined;
    this.selected = undefined;
    this.labels = [];
    this.wateringTime = 0;
    void this.enter('garden', '식물원 가꾸기', async () => {
      const { GardenWorld } = await import('../../three/play/GardenWorld');
      return () => new GardenWorld(this, this.garden);
    }, () => new FlatGarden(this, this.garden));
  }

  protected ready(world: GardenView): void {
    AudioManager.playMusic('farm');
    AudioManager.layer('parkday', .2);
    const field = this.add.zone(640, 336, 1280, 480).setInteractive();
    field.on('pointerdown', (p: Phaser.Input.Pointer) => this.touch(p, world));
    this.events.once('shutdown', () => this.save());
    this.bars = this.add.graphics();
    this.labels = this.garden.plots.map((plot, i) => {
      const { x, y } = world.bed(i);
      return gameText(this, x, y + 58, plot ? plant(plot.id)[1] : '', {
        fontSize: '19px', color: INK, stroke: '#fff7d5', strokeThickness: 5,
      }).setOrigin(.5).fitTo(165);
    });
    new Button(this, 279, 57, 212, UI.toolHeight, '식물 도감', () => this.album(), { fill: 0xffe68f, fontSize: UI.tool });
    const cloud = this.add.image(962, 61, 'garden-rain').setDisplaySize(129, 119).setInteractive();
    cloud.on('pointerdown', () => {
      if (this.book) return;
      world.rain = 4;
      this.say('어? 비가 오네!');
      AudioManager.sfx('mist');
      this.tweens.add({ targets: cloud, angle: 12, duration: 180, yoyo: true, repeat: 2 });
    });
    this.tray = this.add.container();
    this.seedTray();
    this.createSprayer(world);
    this.hint();
  }

  private createSprayer(world: GardenView) {
    const panel = this.add.graphics();
    drawToyPanel(panel, 1069, 502, 193, 200, 42, 0xffe472);
    panel.fillStyle(0xfff9dd).fillRoundedRect(1077, 510, 177, 149, 34);
    gameText(this, 1165, 680, '분무기', { fontSize: '28px', color: INK }).setOrigin(.5).fitTo(164);
    this.mist = this.add.graphics();
    // Keep the pivot at the nozzle so the water starts there at every angle.
    this.bottleIcon = this.add.image(nozzle.x, nozzle.y, 'garden-spray').setOrigin(.09, .19).setDisplaySize(174, 174);
    this.sprayer = this.add.image(0, 0, 'garden-spray').setOrigin(.09, .19)
      .setDisplaySize(134, 134).setAngle(-24).setDepth(800).setVisible(false);
    const hit = this.add.zone(1165, 602, 193, 200).setInteractive();
    hit.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.gesture.active || this.book) return;
      this.selected = undefined;
      this.selection.clear();
      this.gesture.begin(p, {
        move: pos => this.spray(pos.x, pos.y),
        release: pos => {
          this.stopWater();
          const index = pos.y > 565 || hit.getBounds().contains(pos.x, pos.y)
            ? this.garden.plots.findIndex(plot => plot && plot.water < ripe)
            : world.find(pos.x, pos.y);
          const plot = this.garden.plots[index];
          if (plot && plot.water < ripe) this.waterBed(index);
          else this.hint();
        },
        cancel: () => this.stopWater(),
      });
    });
  }

  private showWaterHint(time: number) {
    const needsWater = this.world!.rain <= 0 && this.garden.plots.some(p => p && p.water < ripe);
    const t = needsWater ? (time % 1400) / 1400 : 0;
    this.bottleIcon.y = nozzle.y - 9 * Math.sin(t * Math.PI) ** 2;
    this.mist.clear();
    for (let i = -1; i <= 1; i++) {
      const d = needsWater ? (t * 2 + (i + 1) / 3) % 1 : .6;
      const x = nozzle.x - 10 - 24 * d;
      const y = this.bottleIcon.y + i * (7 + 13 * d) + 10 * d * d;
      this.mist.fillStyle(0xffffff).fillCircle(x, y, 6).fillStyle(0x16aeef).fillCircle(x, y, 4.5);
    }
  }

  private hint() {
    this.say(this.garden.plots.some(p => p?.water === ripe) ? '반짝이는 식물을 톡 눌러 봐.' :
      this.garden.plots.some(Boolean) ? waterHint : plantHint);
  }

  private seedTray(): void {
    this.tray.removeAll(true);
    this.selected = undefined;
    const g = this.add.graphics();
    drawToyPanel(g, 40, 573, 1014, 129, 44, 0xffefa8);
    this.selection = this.add.graphics();
    this.tray.add([g, this.selection]);
    for (const dir of [-1, 1]) {
      this.tray.add(arrow(this, 95 + (dir + 1) * 452, 636, dir, () => {
        if (this.gesture.active) return;
        this.page = 1 - this.page;
        this.seedTray();
        AudioManager.sfx('click');
      }).setScale(.82));
    }
    plants.slice(this.page * 7, this.page * 7 + 7).forEach(([id, name, icon], i) => {
      const x = 199 + i * 116;
      g.fillStyle(0xd79956).fillRoundedRect(x - 51, 588, 102, 107, 20);
      g.fillStyle(0xfffdf5).fillRoundedRect(x - 51, 583, 102, 107, 20);
      g.fillStyle(0xbdeab5).fillRoundedRect(x - 47, 657, 94, 30, 14);
      const label = gameText(this, x, 671, name, { fontSize: '19px', color: INK }).setOrigin(.5).fitTo(92);
      const hit = this.add.zone(x, 638, 113, 122).setInteractive();
      this.tray.add([this.add.image(x, 619, icon).setDisplaySize(81, 81), label, hit]);
      hit.on('pointerdown', (p: Phaser.Input.Pointer) => {
        if (this.gesture.active || !this.world) return;
        this.stopWater();
        if (this.garden.plots.every(Boolean)) { this.hint(); return; }
        this.selected = id;
        this.selection.clear().lineStyle(6, 0x12aa88).strokeRoundedRect(x - 53, 581, 106, 112, 20);
        Voice.speak(name + '\n' + starterLine(id));
        this.say('빈 화분에 심어 보자.', false);
        Voice.follow('빈 화분에 심어 보자.');
        const ghost = this.add.image(x, 619, icon).setDisplaySize(92, 92).setVisible(false).setDepth(810);
        const reset = () => { ghost.destroy(); if (this.world) this.world.highlight = -1; };
        this.gesture.begin(p, {
          move: pos => {
            ghost.setVisible(true).setPosition(pos.x, pos.y - 54);
            this.world!.highlight = this.world!.find(pos.x, pos.y);
          },
          release: pos => {
            reset();
            const index = this.world!.find(pos.x, pos.y);
            if (index !== -1) this.sow(index, id);
          },
          cancel: reset,
        });
      });
    });
  }

  private sow(i: number, id: Species) {
    if (this.garden.plots[i]) { this.say('빈 화분에 심어 보자.'); return; }
    this.garden.plots[i] = { id, water: 0 };
    this.selected = undefined;
    this.selection.clear();
    this.labels[i].setText(plant(id)[1]);
    this.dirty = true;
    this.save();
    AudioManager.sfx('soil');
    this.time.delayedCall(200, () => AudioManager.sfx('seed'));
    this.say(waterHint);
  }

  private touch(p: Phaser.Input.Pointer, world: GardenView) {
    if (this.book || this.gesture.active) return;
    const { worldX: x, worldY: y } = p;
    const i = world.find(x, y);
    if (i < 0) {
      const friend = world.play(x, y);
      if (friend >= 0) {
        Voice.speak(friends[friend]);
        WebAudioBus.note(friend + 1);
      }
      return;
    }
    const plot = this.garden.plots[i];
    if (!plot) {
      if (this.selected) this.sow(i, this.selected);
      else this.say(plantHint);
      return;
    }
    if (plot.water >= ripe) {
      const collect = () => {
        const id = harvest(this.garden, i);
        if (!id) return;
        world.pick(i, plot);
        AudioManager.sfx('pick');
        this.stopWater();
        this.labels[i].setText('');
        this.dirty = true;
        this.save();
        const pos = world.bed(i);
        this.reward('garden', pos.x, pos.y - 60);
        const n = plants.findIndex(a => a[0] === id);
        if (Math.floor(n / 7) !== this.page) { this.page = Math.floor(n / 7); this.seedTray(); }
        const icon = this.add.image(pos.x, pos.y - 63, plant(id)[2]).setDisplaySize(103, 103).setDepth(803);
        this.tweens.add({ targets: icon, y: pos.y - 102, alpha: 0,
          delay: 240, duration: 540, onComplete: () => icon.destroy() });
        const seed = this.starterArt(id).setPosition(pos.x, pos.y - 65).setDepth(804);
        this.tweens.add({ targets: seed, x: 199 + n % 7 * 116, y: 624, angle: 360, scale: .64,
          delay: 450, duration: 720, ease: 'Sine.inOut', onComplete: () => seed.destroy() });
        this.say('또 심어 볼까?', false);
        Voice.speak(plant(id)[1] + '\n' + '또 심어 볼까?');
      };
      if (plant(plot.id)[3] === 'root') {
        this.gesture.begin(p, { move: point => { if (point.y < y - 50) collect(); }, release: collect, cancel: () => {} });
      } else collect();
      return;
    }
    this.waterBed(i);
    this.gesture.begin(p, {
      move: pos => this.spray(pos.x, pos.y),
      release: () => { this.wateringTime = 3; },
      cancel: () => this.stopWater(),
    });
    this.wateringTime = Infinity;
  }

  private waterBed(index: number) {
    const { x, y } = this.world!.bed(index);
    this.spray(x, y);
    this.wateringTime = 3;
    AudioManager.sfx('water');
  }

  private spray(x: number, y: number) {
    const world = this.world!;
    const i = world.find(x, y);
    this.mist.clear();
    this.bottleIcon.setAlpha(.4);
    this.sprayer.setVisible(true).setPosition(Phaser.Math.Clamp(x + 50, 0, 1120), Math.max(197, y - 90));
    world.spray = { x, y, nozzleX: this.sprayer.x, nozzleY: this.sprayer.y };
    world.watering = this.garden.plots[i] ? i : -1;
    this.wateringTime = Infinity;
  }

  private stopWater() {
    this.wateringTime = 0;
    if (this.world) {
      this.world.watering = -1;
      this.world.spray = undefined;
    }
    this.sprayer?.setVisible(false);
    this.bottleIcon?.setAlpha(1);
  }

  protected resetInput() { this.stopWater(); this.save(); }

  private save() {
    if (!this.dirty) return;
    SaveManager.saveGarden(this.garden);
    this.dirty = false;
    this.saveIn = 1;
  }

  update(time: number, delta: number) {
    const world = this.world;
    if (!world || !this.bars || world.reading) return;
    const dt = Math.min(delta, THREE_PERFORMANCE.maxDeltaMs) / 1000;
    this.bars.clear();
    let transition = false;
    this.garden.plots.forEach((plot, i) => {
      if (!plot) return;
      if ((world.watering === i || world.rain > 0) && plot.water < ripe) {
        this.dirty = true;
        if (grow(plot, dt)) {
          const n = stage(plot.water);
          if (!transition) {
            const line = growthWords(plot.id)[n];
            this.say(line, false);
            Voice.follow(line);
            WebAudioBus.note(n);
          }
          transition = true;
        }
      }
      const { x, y } = world.bed(i);
      this.bars.fillStyle(0x633a24).fillRoundedRect(x - 66, y + 72, 132, 8, 4);
      this.bars.fillStyle(plot.water === ripe ? 0xffde36 : 0x54e0fa).fillRoundedRect(x - 66, y + 72, 132 * plot.water / ripe, 8, 4);
    });
    if (this.wateringTime > 0 && (this.wateringTime -= dt) <= 0) this.stopWater();
    if (!world.spray) this.showWaterHint(time);
    this.saveIn -= dt;
    if (transition || this.saveIn <= 0) this.save();
    world.update(delta);
  }

  private starterArt(id: Species) {
    const g = this.add.graphics();
    if (id === 'tulip') {
      g.fillStyle(0xad6534).fillTriangle(-19, 4, 19, 4, 0, -26).fillEllipse(0, 6, 40, 34);
      g.fillStyle(0xffdd94).fillEllipse(-5, 6, 11, 24);
    } else if (id === 'sweet') {
      g.fillStyle(0x328949).fillRoundedRect(-4, -12, 8, 39, 4);
      g.fillStyle(0x86cc43).fillEllipse(-12, -13, 29, 20).fillEllipse(12, -5, 27, 19);
    } else if (id === 'potato') {
      g.fillStyle(0xeeb361).fillEllipse(0, 4, 52, 40);
      g.fillStyle(0xa46a36).fillCircle(-12, 8, 3).fillCircle(8, 1, 3);
      g.fillStyle(0x76b543).fillEllipse(-8, -17, 11, 14);
    } else {
      for (const [x, y] of [[-17, 7], [0, -8], [17, 9]]) {
        g.fillStyle(0x94552b).fillEllipse(x, y, 20, 28);
        g.fillStyle(0xffcf72).fillEllipse(x, y - 2, 16, 22);
        g.fillStyle(0xfff3bc).fillEllipse(x - 2, y - 5, 6, 11);
      }
    }
    return g;
  }

  private album(): void {
    if (this.book || !this.world) return;
    this.gesture.cancel();
    this.stopWater();
    this.world.reading = true;
    const book = this.book = this.add.container().setDepth(980);
    const panel = this.add.graphics();
    panel.fillStyle(0x193549, .55).fillRect(-2000, -2000, 5000, 5000);
    drawToyPanel(panel, 112, 106, 1056, 552, 41);
    book.add([panel, this.add.zone(640, 360, 4000, 4000).setInteractive()]);
    const heading = gameText(this, 640, 156, '식물 도감', { fontSize: UI.title, color: INK }).setOrigin(.5);
    const detail = this.add.container(0, 563);
    detail.add(gameText(this, 444, 0, '그림을 눌러 이름을 들어요', {
      fontSize: '24px', color: INK,
    }).setOrigin(.5).fitTo(490));
    book.add([heading, detail]);
    plants.forEach(([id, name, icon], i) => {
      const x = 214 + (i % 7) * 142, y = 254 + Math.floor(i / 7) * 156;
      const owned = this.garden.book.includes(id);
      const item = this.add.image(x, y, icon).setDisplaySize(112, 112).setAlpha(owned ? 1 : .23).setInteractive();
      book.add([item, gameText(this, x, y + 64, name, { fontSize: '21px', color: INK }).setOrigin(.5).fitTo(134)]);
      item.on('pointerdown', () => {
        Voice.speak(name);
        heading.setText(name);
        detail.removeAll(true);
        const root = plant(id)[3] === 'root';
        const third = root ? '잎' : '꽃';
        [starter(id), '새싹', third, name].forEach((label, j) => {
          const x = 219 + 146 * j;
          detail.add(gameText(this, x, 36, label, { fontSize: '20px', color: INK }).setOrigin(.5).fitTo(128));
          if (j < 3) detail.add(this.add.graphics().fillStyle(0x68b499).fillTriangle(x + 63, -18, x + 82, -4, x + 63, 10));
          if (j === 0) detail.add(this.starterArt(id).setPosition(x, -6));
          else if (j === 3) detail.add(this.add.image(x, -8, icon).setDisplaySize(78, 78));
          else {
            const g = this.add.graphics().setPosition(x, -4);
            g.fillStyle(0x298e52).fillRoundedRect(-4, -9, 8, 29, 4);
            g.fillStyle(0x7bc146).fillEllipse(-13, -8, 30, 19).fillEllipse(13, -16, 31, 20);
            if (j === 2 && root) g.fillStyle(0x44a558).fillEllipse(0, -21, 20, 31);
            if (j === 2 && !root) {
              g.fillStyle(0xff9095);
              for (let k = 0; k < 6; k++) g.fillCircle(15 * Math.sin(k * Math.PI / 3), -14 + 15 * Math.cos(k * Math.PI / 3), 10);
              g.fillStyle(0xffdb55).fillCircle(0, -14, 12);
            }
            detail.add(g);
          }
        });
      });
    });
    book.add(new Button(this, 962, 564, UI.actionWidth, UI.actionHeight, '닫기', () => {
      book.destroy();
      this.book = undefined;
      this.world!.reading = false;
    }, { fill: 0x96ead6 }));
  }
}
