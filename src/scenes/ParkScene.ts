import { gameText } from '../ui/gameText';
import { loadSet, showSet } from '../game/toySets';
import { Capacitor } from '@capacitor/core';
import Phaser from 'phaser';
import { findGameById, type MiniGameDefinition } from '../game/GameRegistry';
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
import { drawPaths, landmark, parade } from '../ui/parkMap';
import { LAP, PLACES } from '../data/parkMap';
import { CREAM, FONT, INK, TEAL } from '../ui/theme';

export class ParkScene extends Phaser.Scene {
  private distance = 585;
  private moveParade?: (distance: number) => void;
  private previous?: Set<string>;
  private gesture!: ScenePointerGesture;
  private album?: Phaser.GameObjects.Container;

  constructor() {
    super(SCENE_KEYS.PARK);
  }

  preload(): void {
    loadSet(this, 'scene-map');
    for (const place of PLACES) loadSet(this, 'scene-place-' + place.id);
  }

  create(data: { intro?: boolean }): void {
    AudioManager.playMusic('park');
    applyViewportCamera(this);
    setBackdrop(this, 0x73d2ff, 0x68d0a2);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointerdown', this.beginGesture, this);
      this.album = undefined;
      this.moveParade = undefined;
    });
    this.gesture = new ScenePointerGesture(this);
    this.input.on('pointerdown', this.beginGesture, this);
    showSet(this, 'scene-map');
    drawPaths(this);
    const earned = getEarnedStickers();
    const owned = new Set(earned.map(s => s.gameId));
    for (const place of PLACES) {
      const game = findGameById(place.id)!;
      landmark(this, game, place, owned.has(place.id));
    }

    const ids = new Set(earned.map(s => s.id));
    const newcomers = new Set([...ids].filter(id => this.previous && !this.previous.has(id)));
    this.previous = ids;
    this.moveParade = parade(this, earned, newcomers);
    this.moveParade(this.distance);
    parkLogo(this).setY(31).setScale(.55);
    this.drawControls(earned.length);
    if (data?.intro) {
      const flash = this.add.rectangle(640, 360, VIEW.width, VIEW.height, 0xffffff);
      this.tweens.add({ targets: flash, alpha: 0, duration: 480, onComplete: () => flash.destroy() });
    }
  }

  update(_time: number, delta: number): void {
    this.distance = (this.distance + Math.min(delta, 100) * .092) % LAP;
    this.moveParade?.(this.distance);
  }

  private drawControls(count: number): void {
    const options = { fill: CREAM, radius: 37, fontSize: 32 };
    const badge = new Button(this, 84, 41, 128, 64, '     ' + count,
      () => this.openAlbum(), options);
    badge.add(this.add.image(-26, 0, 'star').setDisplaySize(50, 50));
    if (!Capacitor.isNativePlatform() && FullscreenManager.isSupported()) {
      const full = new Button(this, 1103, 36, 76, 60, '', () => {
        AudioManager.sfx('click');
        void FullscreenManager.toggle();
      }, options);
      const corners = this.add.graphics().lineStyle(5, TEAL);
      for (const x of [-18, 18]) {
        for (const y of [-18, 18]) {
          corners.beginPath().moveTo(x, y / 3).lineTo(x, y).lineTo(x / 3, y).strokePath();
        }
      }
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
    settings.add(sliders);
  }

  private beginGesture(pointer: Phaser.Input.Pointer, hits: Phaser.GameObjects.GameObject[]): void {
    const place = hits[0] as Phaser.GameObjects.Container | undefined;
    const game = place?.getData('game') as MiniGameDefinition | undefined;
    if (!place || !game || this.album || this.gesture.active) return;
    const { worldX: x, worldY: y } = pointer;
    const restore = () => place.setScale(1);
    place.setScale(.94);
    this.gesture.begin(pointer, {
      move: p => { if (Math.hypot(p.x - x, p.y - y) > 45) restore(); },
      cancel: restore,
      release: p => {
        restore();
        if (Math.hypot(p.x - x, p.y - y) > 45 || !canNavigate() || this.album) return;
        lockNavigation();
        AudioManager.sfx('click');
        this.scene.start(game.sceneKey);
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
      gameText(this, 0, -267, '스티커 퍼레이드', { fontSize: '38px', color: INK }).setOrigin(.5)]);
    const owned = new Set(getEarnedStickers().map(s => s.id));
    for (const place of PLACES) {
      const s = getStickerForGame(place.id)!;
      const got = owned.has(s.id);
      const x = (place.x - 640) * .75;
      const y = (place.row - 1) * 145 - 22;
      const frame = this.add.graphics();
      frame.fillStyle(s.color, got ? .21 : .07).fillRoundedRect(x - 64, y - 66, 128, 132, 30);
      album.add([frame, this.add.image(x, y - 14, s.texture).setDisplaySize(94, 94).setAlpha(got ? 1 : .2),
        gameText(this, x, y + 43, s.label, { fontFamily: FONT, fontSize: '22px', color: INK }).setOrigin(.5).fitTo(122)]);
    }
    album.add(new Button(this, 0, 248, 210, 74, '닫기', close, { fill: 0xa4ead7 }));
  }
}
