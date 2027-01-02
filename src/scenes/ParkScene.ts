import { ParkClock } from '../systems/ParkClock';
import { flatNight, timeButton } from '../ui/parkNight';
import { FlatFireworks } from '../games/attractions/FlatFireworks';
import { coachNames } from '../data/rides';
import { gameText } from '../ui/gameText';
import { loadSet, showSet } from '../game/toySets';
import { Capacitor } from '@capacitor/core';
import Phaser from 'phaser';
import { MINI_GAMES, findGameById } from '../game/GameRegistry';
import { isThreeEnabled } from '../three/config';
import { getPerformanceProfile } from '../systems/PerformanceProfile';
import type { ParkWorld } from '../three/play/ParkWorld';
import { SCENE_KEYS } from '../game/events';
import { applyViewportCamera, VIEW } from '../game/viewport';
import { setBackdrop } from '../game/backdrop';
import { canNavigate, lockNavigation } from '../systems/NavigationGuard';
import { AudioManager } from '../systems/AudioManager';
import { FullscreenManager } from '../systems/FullscreenManager';
import { getEarnedStickers, getStickerForGame } from '../systems/RewardManager';
import { ScenePointerGesture } from '../systems/ScenePointerGesture';
import { Button } from '../ui/Button';
import { drawToyPanel } from '../ui/toyPanel';
import { parkLogo } from '../ui/parkArt';
import { landmark, loadMarchers, parade, parkLife } from '../ui/parkMap';
import { band, MARCH_SPEED, ROUTES, PLACES, MARCH_SPACING, type District, type Place } from '../data/parkMap';
import { UI, CREAM, FONT, INK, TEAL } from '../ui/theme';
import { withinTouchSlop } from '../systems/touch';
import type { StickerDefinition } from '../types';
import { loadToyImages } from '../game/assets';

export class ParkScene extends Phaser.Scene {
  private district: District = 'park';
  private distance = 120;
  private world?: ParkWorld;
  private readonly clock = new ParkClock();
  private lighting?: (alpha: number) => void;
  private fireworks?: FlatFireworks;
  private celebrating = false;
  private moveTrain?: (dt: number) => void;
  private visit = 0;
  private moveParade?: (distance: number, dt: number) => void;
  private moveLife?: (dt: number) => void;
  private previous?: Set<string>;
  private gesture!: ScenePointerGesture;
  private album?: Phaser.GameObjects.Container;

  constructor() {
    super(SCENE_KEYS.PARK);
  }

  preload(): void {
    loadSet(this, 'scene-district-' + this.district);
    if (this.district === 'park') loadToyImages(this, coachNames);
    for (const p of PLACES) if (p.zone === this.district) loadSet(this, 'scene-place-' + p.id);
    loadToyImages(this, MINI_GAMES.map((game) => game.iconTexture));
    loadMarchers(this, getEarnedStickers());
  }

  create(data: { intro?: boolean }): void {
    AudioManager.playMusic('park');
    applyViewportCamera(this);
    setBackdrop(this, 0x73d2ff, 0x68d0a2);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointerdown', this.beginGesture, this);
      AudioManager.leaveScene();
      this.visit++;
      this.world?.dispose();
      this.world = undefined;
      this.lighting = undefined;
      this.fireworks = undefined;
      this.celebrating = false;
      this.scene.setVisible(true, 'BackdropScene');
      this.album = undefined;
      this.moveParade = undefined;
      this.moveLife = undefined;
      this.moveTrain = undefined;
    });
    this.gesture = new ScenePointerGesture(this);
    this.input.on('pointerdown', this.beginGesture, this);
    const key = 'scene-district-' + this.district;
    const terrain = showSet(this, key);
    const earned = getEarnedStickers();
    const owned = new Set(earned.map(s => s.gameId));
    const places = PLACES.filter(p => p.zone === this.district);
    const models = places.map(p => landmark(this, p, owned.has(p.id)));
    const icon = timeButton(this, this.clock);
    icon(this.clock.light);
    this.fireworks = new FlatFireworks(this, this.district);
    const visit = ++this.visit;
    const track = this.district === 'park'
      ? import('../ui/mapTrain').then(({ mapTrain }) => {
          if (visit !== this.visit) return;
          const train = mapTrain(this, models);
          this.moveTrain = train.update;
          return train;
        }).catch(error => { console.warn('Could not load map train', error); })
      : undefined;
    const renderer = isThreeEnabled('hub') && getPerformanceProfile().webgl
      ? import('../three/play/ParkWorld').catch(error => { console.warn('Using pre-rendered park', error); })
      : undefined;
    void Promise.all([renderer, track]).then(([module, train]) => {
      if (visit !== this.visit) return;
      try {
        if (!module) return;
        const world = this.world = new module.ParkWorld(this);
        world.build(places, key, train?.canvas);
        if (!world.start()) {
          world.dispose();
          this.world = undefined;
          return;
        }
        this.scene.setVisible(false, 'BackdropScene');
        terrain(false);
        models.forEach(model => model.setVisible(false));
      } catch (error) {
        this.world?.dispose();
        this.world = undefined;
        console.warn('Using pre-rendered park', error);
      } finally {
        train?.showTrack(!!this.world);
        let flat: ReturnType<typeof flatNight> | undefined;
        let previous = -1;
        this.lighting = alpha => {
          if (alpha === previous) return;
          previous = alpha;
          icon(alpha);
          if (this.world) this.world.setNight(alpha, this.district);
          else {
            if (alpha > 0) flat ??= flatNight(this, key, this.district);
            flat?.(alpha);
          }
          train?.lightTrack(alpha);
        };
        this.lighting(this.clock.light);
      }
    });
    const ids = new Set(earned.map(s => s.id));
    const newcomers = new Set([...ids].filter(id => this.previous && !this.previous.has(id)));
    this.previous = ids;
    this.moveParade = parade(this, this.district, earned, newcomers);
    this.moveLife = parkLife(this, this.district);
    if (newcomers.size) this.distance = (earned.length + band.length - 1) * MARCH_SPACING;
    this.moveParade(this.distance, 0);
    const fresh = earned.find((sticker) => newcomers.has(sticker.id));
    if (fresh) this.showParadeWelcome(fresh);
    if (this.district === 'park') parkLogo(this).setY(32).setScale(.59).setDepth(60);
    else gameText(this, 640, 34, '태리자니아', {
      fontSize: '48px', color: '#de4b73', stroke: '#fff9e3', strokeThickness: 10,
    }).setOrigin(.5).setDepth(60);
    this.drawControls(earned.length);
    if (data?.intro) {
      delete data.intro;
      const flash = this.add.rectangle(640, 360, VIEW.width, VIEW.height, 0xffffff).setDepth(90);
      this.tweens.add({ targets: flash, alpha: 0, duration: 480, onComplete: () => flash.destroy() });
    }
  }

  update(_time: number, delta: number): void {
    this.world?.update(delta);
    const dt = Math.min(delta, 80) / 1000;
    if (!this.album) this.clock.step(dt);
    const night = this.clock.light;
    AudioManager.layer(this.district === 'park' ? 'parkday' : 'town', .23 * (1 - night));
    AudioManager.layer('night', .19 * night);
    this.lighting?.(this.clock.light);
    const celebrate = !!this.lighting && !this.album && this.clock.light >= .95;
    if (celebrate) this.fireworks?.update(dt);
    else if (this.celebrating) this.fireworks?.reset();
    this.celebrating = celebrate;
    this.moveTrain?.(dt);
    this.distance = (this.distance + dt * MARCH_SPEED) % ROUTES[this.district].length;
    this.moveParade?.(this.distance, dt);
    this.moveLife?.(dt);
  }

  private showParadeWelcome(sticker: StickerDefinition): void {
    const banner = this.add.container(640, 12).setDepth(80);
    const panel = this.add.graphics();
    drawToyPanel(panel, -300, -38, 600, 76, 28, 0xfffaf0);
    panel.lineStyle(4, sticker.color, 0.55);
    panel.strokeRoundedRect(-291, -29, 582, 58, 22);
    const icon = this.add.image(-248, 0, sticker.texture).setDisplaySize(56, 56);
    const text = gameText(this, 22, 0, '새 친구가 퍼레이드에 합류했어요!', {
      fontSize: '24px', color: INK,
    }).setOrigin(0.5).fitTo(455);
    banner.add([panel, icon, text]);
    banner.setAlpha(0);
    this.tweens.add({
      targets: banner,
      y: 88,
      alpha: 1,
      duration: 320,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: banner,
          y: 66,
          alpha: 0,
          delay: 2500,
          duration: 380,
          onComplete: () => banner.destroy(),
        });
      },
    });
  }

  private drawControls(count: number): void {
    const options = { fill: CREAM, radius: 37, fontSize: 32 };
    const badge = new Button(this, 84, 41, 128, 64, '     ' + count,
      () => this.openAlbum(), options);
    badge.setDepth(70);
    badge.add(this.add.image(-26, 0, 'star').setDisplaySize(50, 50));
    if (!Capacitor.isNativePlatform() && FullscreenManager.isSupported()) {
      const full = new Button(this, 1103, 41, 84, 64, '', () => {
        AudioManager.sfx('click');
        void FullscreenManager.toggle();
      }, options);
      const corners = this.add.graphics().lineStyle(5, TEAL);
      for (const x of [-18, 18]) {
        for (const y of [-18, 18]) {
          corners.beginPath().moveTo(x, y / 3).lineTo(x, y).lineTo(x / 3, y).strokePath();
        }
      }
      full.setDepth(70);
      full.add(corners);
    }
    const settings = new Button(this, 1204, 41, 84, 64, '', () => {
      if (!canNavigate()) return;
      this.gesture.cancel();
      lockNavigation(350);
      AudioManager.sfx('click');
      this.scene.launch(SCENE_KEYS.SETTINGS, { returnScene: this.scene.key });
      this.scene.bringToTop(SCENE_KEYS.SETTINGS);
      this.scene.pause();
    }, options);
    const sliders = this.add.graphics();
    [-13, 0, 13].forEach((y) => {
      sliders.fillStyle(TEAL).fillRoundedRect(-21, y - 2, 42, 5, 2);
      sliders.fillCircle(y ? -8 : 9, y, 6);
    });
    settings.setDepth(70);
    settings.add(sliders);
  }

  private beginGesture(pointer: Phaser.Input.Pointer, hits: Phaser.GameObjects.GameObject[]): void {
    const site = hits[0]?.getData('place') as Place | undefined;
    if (!site || this.album || this.gesture.active) return;
    const place = hits[0].getData('label') as Phaser.GameObjects.Container;
    const { worldX: x, worldY: y } = pointer;
    const restore = () => place.setScale(1);
    place.setScale(.94);
    this.gesture.begin(pointer, {
      move: p => { if (!withinTouchSlop(x, y, p.x, p.y)) restore(); },
      cancel: restore,
      release: p => {
        restore();
        if (!withinTouchSlop(x, y, p.x, p.y) || !canNavigate() || this.album) return;
        lockNavigation();
        AudioManager.sfx('click');
        if (site.id === 'gate') {
          this.district = this.district === 'park' ? 'town' : 'park';
          this.scene.restart({ intro: true });
        } else this.scene.start(findGameById(site.id)!.sceneKey);
      },
    });
  }

  private openAlbum(): void {
    if (this.album) return;
    this.gesture.cancel();
    AudioManager.sfx('click');
    const album = this.add.container(640, 360).setDepth(2000);
    this.album = album;
    const close = () => {
      album.destroy();
      this.album = undefined;
    };
    const overlay = this.add.rectangle(0, 0, 4096, 4096, 0x17334d, 0.52).setInteractive();
    overlay.on('pointerdown', close);
    const bg = this.add.graphics();
    drawToyPanel(bg, -470, -320, 940, 640, 45, CREAM);
    album.add([overlay, bg, this.add.rectangle(0, 0, 940, 640, 0, 0).setInteractive(),
      gameText(this, 0, -267, '스티커 퍼레이드', { fontSize: UI.title, color: INK }).setOrigin(.5)]);
    const owned = new Set(getEarnedStickers().map(s => s.id));
    const games = PLACES.filter(p => p.id !== 'gate');
    games.forEach((place, i) => {
      const s = getStickerForGame(place.id)!;
      const got = owned.has(s.id);
      const perRow = Math.ceil(games.length / 3);
      const row = Math.floor(i / perRow);
      const columns = Math.min(perRow, games.length - row * perRow);
      const x = (i % perRow - (columns - 1) / 2) * 130;
      const y = (row - 1) * 145 - 22;
      const frame = this.add.graphics();
      frame.fillStyle(s.color, got ? .21 : .07).fillRoundedRect(x - 64, y - 66, 128, 132, 30);
      album.add([frame, this.add.image(x, y - 14, s.texture).setDisplaySize(94, 94).setAlpha(got ? 1 : .2),
        gameText(this, x, y + 43, s.label, { fontFamily: FONT, fontSize: '22px', color: INK }).setOrigin(.5).fitTo(122)]);
    });
    album.add(new Button(this, 0, 249, UI.actionWidth, UI.actionHeight, '닫기', close, { fill: 0xa4ead7 }));
  }
}
