import { gameText } from '../ui/gameText';
import { showSet } from '../game/toySets';
import { Capacitor } from '@capacitor/core';
import Phaser from 'phaser';
import { MINI_GAMES, type MiniGameDefinition } from '../game/GameRegistry';
import { SCENE_KEYS } from '../game/events';
import { applyViewportCamera, VIEW } from '../game/viewport';
import { setBackdrop } from '../game/backdrop';
import { canNavigate, lockNavigation } from '../systems/NavigationGuard';
import { AudioManager } from '../systems/AudioManager';
import { FullscreenManager } from '../systems/FullscreenManager';
import { STICKERS, getEarnedStickers } from '../systems/RewardManager';
import { ScenePointerGesture } from '../systems/ScenePointerGesture';
import { Button } from '../ui/Button';
import { drawToyPanel } from '../ui/toyPanel';
import { arrow, attraction, parkLogo } from '../ui/parkArt';
import { CREAM, FONT, INK, TEAL } from '../ui/theme';

const PAGE_SIZE = 6;
const ALBUM_SIZE = 10;

export class ParkScene extends Phaser.Scene {
  private page = 0;
  private readonly pages = Math.ceil(MINI_GAMES.length / PAGE_SIZE);
  private cards!: Phaser.GameObjects.Container;
  private gesture!: ScenePointerGesture;
  private album?: Phaser.GameObjects.Container;

  constructor() {
    super(SCENE_KEYS.PARK);
  }

  create(data: { intro?: boolean }): void {
    AudioManager.playMusic('park');
    applyViewportCamera(this);
    setBackdrop(this, 0x73d2ff, 0x68d0a2);
    showSet(this, 'scene-park');
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointerdown', this.beginGesture, this);
      this.album = undefined;
    });
    this.gesture = new ScenePointerGesture(this);
    this.input.on('pointerdown', this.beginGesture, this);
    parkLogo(this);
    this.drawControls();
    this.cards = this.add.container();
    this.renderPage();
    if (data?.intro) {
      const flash = this.add.rectangle(640, 360, VIEW.width, VIEW.height, 0xffffff);
      this.tweens.add({ targets: flash, alpha: 0, duration: 480, onComplete: () => flash.destroy() });
    }
  }

  private drawControls(): void {
    const options = { fill: CREAM, radius: 37, fontSize: 32 };
    const badge = new Button(this, 90, 62, 134, 76, '     ' + getEarnedStickers().length,
      () => this.openAlbum(), options);
    badge.add(this.add.image(-26, 0, 'star').setDisplaySize(50, 50));
    if (!Capacitor.isNativePlatform() && FullscreenManager.isSupported()) {
      const full = new Button(this, 1092, 62, 80, 76, '', () => {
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
    const settings = new Button(this, 1200, 62, 90, 76, '', () => {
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
    if (this.pages > 1) {
      for (const dir of [-1, 1]) arrow(this, 640 + 562 * dir, 406, dir, () => this.turn(dir));
    }
  }

  private turn(dir: number): void {
    if (this.album || this.pages < 2) return;
    this.gesture.cancel();
    AudioManager.sfx('click');
    this.page = Phaser.Math.Wrap(this.page + dir, 0, this.pages);
    this.renderPage();
  }

  // Move one card forward when a new page would otherwise have only one game.
  private pageStart(index: number): number {
    const start = index * PAGE_SIZE;
    return index > 0 && MINI_GAMES.length - start === 1 ? start - 1 : start;
  }

  private renderPage(): void {
    this.cards.removeAll(true);
    const games = MINI_GAMES.slice(this.pageStart(this.page), this.pageStart(this.page + 1));
    const earned = new Set(getEarnedStickers().map(s => s.gameId));
    const top = games.length === 4 ? 2 : Math.min(3, games.length);
    games.forEach((game, i) => {
      const first = i < top;
      const count = first ? top : games.length - top;
      const index = first ? i : i - top;
      const x = 640 + (index - (count - 1) / 2) * 303;
      const y = games.length <= 3 ? 375 : first ? 254 : 496;
      this.cards.add(attraction(this, game, x, y, earned.has(game.id)));
    });
    if (this.pages > 1) {
      const indicator = this.add.graphics();
      drawToyPanel(indicator, 565, 640, 150, 49, 24, CREAM);
      this.cards.add(indicator);
      if (this.pages <= 5) {
        for (let i = 0; i < this.pages; i++) {
          const x = 640 + (i - (this.pages - 1) / 2) * 27;
          indicator.fillStyle(i === this.page ? TEAL : 0xb8d1da).fillCircle(x, 665, i === this.page ? 10 : 7);
        }
      } else {
        this.cards.add(gameText(this, 640, 665, `${this.page + 1} / ${this.pages}`,
          { fontFamily: FONT, fontSize: '26px', color: INK }).setOrigin(0.5));
      }
    }
    this.tweens.killTweensOf(this.cards);
    this.tweens.add({ targets: this.cards.setAlpha(0).setY(10), alpha: 1, y: 0, duration: 175 });
  }

  private beginGesture(pointer: Phaser.Input.Pointer, hits: Phaser.GameObjects.GameObject[]): void {
    const card = hits[0] as Phaser.GameObjects.Container | undefined;
    const game = card?.getData('game') as MiniGameDefinition | undefined;
    if (this.album || (card && !game) || this.gesture.active) return;
    const { worldX: x, worldY: y } = pointer;
    const restore = () => card?.setScale(1);
    card?.setScale(0.95);
    this.gesture.begin(pointer, {
      move: p => { if (Math.hypot(p.x - x, p.y - y) > 36) restore(); },
      cancel: restore,
      release: p => {
        restore();
        const dx = p.x - x;
        const dy = p.y - y;
        if (Math.abs(dx) > 88 && Math.abs(dx) > Math.abs(dy)) {
          this.turn(dx < 0 ? 1 : -1);
        } else if (game && Math.hypot(dx, dy) <= 36 && canNavigate() && !this.album) {
          lockNavigation();
          AudioManager.sfx('click');
          this.scene.start(game.sceneKey);
        }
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
    drawToyPanel(bg, -470, -268, 940, 536, 45, CREAM);
    const slots = this.add.container();
    const title = gameText(this, 0, -207, '', { fontFamily: FONT, fontSize: '38px', color: INK }).setOrigin(0.5);
    album.add([overlay, bg, this.add.rectangle(0, 0, 940, 536, 0, 0).setInteractive(), title, slots]);
    const owned = new Set(getEarnedStickers().map(s => s.id));
    const pages = Math.ceil(STICKERS.length / ALBUM_SIZE);
    let page = Math.floor(this.pageStart(this.page) / ALBUM_SIZE);
    const render = () => {
      slots.removeAll(true);
      title.setText('내 스티커' + (pages > 1 ? `   ${page + 1} / ${pages}` : ''));
      const start = page * ALBUM_SIZE;
      STICKERS.slice(start, start + ALBUM_SIZE).forEach((s, i) => {
        const x = (i % 5 - 2) * 172;
        const y = Math.floor(i / 5) * 155 - 86;
        const got = owned.has(s.id);
        const frame = this.add.graphics();
        frame.fillStyle(s.color, got ? 0.21 : 0.07).fillRoundedRect(x - 76, y - 72, 152, 142, 30);
        slots.add([frame, this.add.image(x, y - 16, s.texture).setDisplaySize(94, 94).setAlpha(got ? 1 : 0.2),
          gameText(this, x, y + 44, s.label, { fontFamily: FONT, fontSize: '22px', color: INK }).setOrigin(0.5).fitTo(144)]);
      });
    };
    render();
    album.add(new Button(this, 0, 204, 210, 74, '닫기', close, { fill: 0xa4ead7 }));
    if (pages > 1) {
      for (const dir of [-1, 1]) {
        album.add(arrow(this, 340 * dir, 202, dir, () => {
          page = Phaser.Math.Wrap(page + dir, 0, pages);
          render();
        }));
      }
    }
  }
}
