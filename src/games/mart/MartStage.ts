import Phaser from 'phaser';
import { BaseGameScene } from '../BaseGameScene';
import { loadSet, showSet } from '../../game/toySets';
import { applyViewportCamera } from '../../game/viewport';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { AudioManager } from '../../systems/AudioManager';
import { WebAudioBus } from '../../systems/WebAudioBus';
import { Voice } from '../../systems/Voice';
import { Button } from '../../ui/Button';
import { drawToyPanel } from '../../ui/toyPanel';
import { gameText } from '../../ui/gameText';
import { UI, CREAM, INK, TEAL } from '../../ui/theme';
import { won } from './shopping';
import { TOUCH_SLOP } from '../../systems/touch';
import { IdleAssistant, playFingerDemo } from '../../systems/IdleAssistant';

export const mint = 0x96f0cf;
export const gold = 0xffd965;
type Point = Phaser.Math.Vector2;
type Piece = Phaser.GameObjects.Container | Phaser.GameObjects.Image;

export abstract class MartStage extends BaseGameScene {
  protected page!: Phaser.GameObjects.Container;
  protected gesture!: ScenePointerGesture;
  private homeArt!: ReturnType<typeof showSet>;
  private storeArt!: ReturnType<typeof showSet>;
  private hintTimer?: Phaser.Time.TimerEvent;
  protected assistant?: IdleAssistant;

  preload(): void {
    super.preload();
    loadSet(this, 'scene-opening');
    loadSet(this, 'scene-mart');
  }

  protected setupMart(): void {
    AudioManager.playMusic('farm');
    applyViewportCamera(this);
    this.setupCommonUi('태리마트');
    this.homeArt = showSet(this, 'scene-opening');
    this.storeArt = showSet(this, 'scene-mart');
    this.gesture = new ScenePointerGesture(this);
    this.page = this.add.container();
  }

  protected clearPage(home = false): void {
    this.assistant?.destroy();
    this.assistant = undefined;
    this.gesture.cancel();
    this.time.removeAllEvents();
    this.tweens.killAll();
    this.page.removeAll(true);
    this.homeArt(home);
    this.storeArt(!home);
  }

  protected later(ms: number, fn: () => void): void {
    this.time.delayedCall(ms, fn);
  }

  protected hint(fn: () => void, delay = 4500): void {
    this.hintTimer?.remove();
    this.hintTimer = this.time.addEvent({ delay, loop: true, callback: fn });
  }

  protected idleHelp(nudge: () => void, demo: () => void): void {
    this.assistant?.destroy();
    this.assistant = new IdleAssistant(this, { nudge, demo });
  }

  protected demoFinger(from: { x: number; y: number }, to: { x: number; y: number }): void {
    this.put(playFingerDemo(this, from, to));
  }

  protected put<T extends Phaser.GameObjects.GameObject>(obj: T): T {
    this.page.add(obj);
    return obj;
  }

  protected picture(x: number, y: number, key: string, w: number, h = w) {
    return this.put(this.add.image(x, y, key).setDisplaySize(w, h));
  }

  protected label(x: number, y: number, value: string, size: number, width: number, color = INK) {
    return this.put(gameText(this, x, y, value, {
      fontSize: size + 'px', color, align: 'center',
    }).setOrigin(0.5).fitTo(width));
  }

  protected panel(x: number, y: number, w: number, h: number, fill = CREAM, radius = 30) {
    const g = this.put(this.add.graphics());
    drawToyPanel(g, x - w / 2, y - h / 2, w, h, radius, fill);
    return g;
  }

  protected button(x: number, y: number, w: number, text: string, fn: () => void, fill = mint) {
    return this.put(new Button(this, x, y, w, UI.actionHeight, text, () => {
      if (this.gesture.active) return;
      AudioManager.sfx('click');
      fn();
    }, { fill, hoverFill: 0xffe99b, radius: UI.radius, fontSize: UI.action }));
  }

  protected heading(text: string, y = 139, w = 720) {
    this.panel(640, y, w, 62, CREAM, 29);
    return this.label(640, y, text, 29, w - 40);
  }

  protected zone(x: number, y: number, w: number, h: number) {
    return this.put(this.add.zone(x, y, w, h).setInteractive());
  }

  // Support either a short tap or a drag with one finger. The original
  // position is restored on pause, focus loss, or an invalid drop.
  protected drag(piece: Piece, accept: (p: Point) => boolean, done: () => void,
    move?: (p: Point) => void, miss?: (dx: number, dy: number) => void): void {
    const { x, y } = piece;
    const reset = () => piece.setPosition(x, y);
    piece.setInteractive().on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const { worldX: startX, worldY: startY } = pointer;
      let moved = false;
      this.gesture.begin(pointer, {
        move: p => {
          if (Math.hypot(p.x - startX, p.y - startY) >= TOUCH_SLOP) moved = true;
          this.page.bringToTop(piece);
          piece.setPosition(p.x + x - startX, p.y + y - startY);
          move?.(p);
        },
        release: p => {
          const dx = p.x - startX;
          const dy = p.y - startY;
          const hit = (!moved && Math.hypot(dx, dy) < TOUCH_SLOP) || accept(p);
          reset();
          if (hit) done();
          else miss?.(dx, dy);
        },
        cancel: reset,
      });
    });
  }

  protected pulse(target: Piece): void {
    if (!target.active || this.gesture.active || this.tweens.isTweening(target)) return;
    this.tweens.add({ targets: target, scaleX: target.scaleX * 1.12, scaleY: target.scaleY * 1.12,
      duration: 280, ease: 'Sine.inOut', yoyo: true, repeat: 1 });
  }

  protected fly(key: string, x: number, y: number, toX: number, toY: number, size = 99): void {
    const image = this.picture(x, y, key, size);
    this.tweens.add({ targets: image, x: toX, y: toY, angle: 20, scale: size * .54 / image.width,
      duration: 370, ease: 'Back.in', onComplete: () => image.destroy() });
  }

  protected stars(x: number, y: number): void {
    for (let i = 0; i < 7; i++) {
      const star = this.picture(x, y, 'star', 46);
      this.tweens.add({ targets: star, x: x + (i - 3) * 42, y: y - 55 - (i % 3) * 35,
        angle: 110, alpha: 0, duration: 700, ease: 'Sine.out', onComplete: () => star.destroy() });
    }
  }

  protected family(): void {
    for (const [x, key, size] of [[194, 'character-mom', 345], [1086, 'character-terri', 282]] as const) {
      this.put(this.add.ellipse(x, 550, 180, 33, 0x573229, .14));
      const person = this.picture(x, 553 - size * .45, key, size);
      this.tweens.add({ targets: person, y: person.y - 8, duration: 850, yoyo: true, repeat: -1 });
    }
  }

  protected money(x: number, y: number, value: number, scale = 1) {
    const coin = value < 1000;
    const w = coin ? value === 100 ? 102 : 126 : 206;
    const h = coin ? w : 108;
    const group = this.put(this.add.container(x, y).setSize(w, h).setScale(scale));
    const g = this.add.graphics();
    group.add(g);
    if (coin) {
      const r = w / 2;
      g.fillStyle(0x8397ae).fillCircle(0, 6, r);
      g.fillStyle(0xecf3fc).fillCircle(0, 0, r);
      g.lineStyle(4, 0xa4b6ca).strokeCircle(0, 0, r - 8);
      g.lineStyle(3, 0xffffff).strokeCircle(0, 2, r - 12);
      for (let i = 0; i < 12; i++) {
        const t = i * Math.PI / 6;
        g.fillStyle(0x91a5ba).fillCircle(Math.sin(t) * (r - 16), Math.cos(t) * (r - 16), 2);
      }
    } else {
      const red = value === 5000;
      const edge = red ? 0xc7594f : 0x3f82c5;
      g.fillStyle(edge).fillRoundedRect(-103, -48, 206, 108, 15);
      g.fillStyle(red ? 0xffaf86 : 0x92d6ff).fillRoundedRect(-103, -54, 206, 108, 15);
      g.lineStyle(3, edge).strokeRoundedRect(-94, -45, 188, 90, 10);
      g.fillStyle(0xffffff, .64).fillEllipse(19, 0, 122, 72);
      group.add(this.add.image(-64, 0, 'star').setDisplaySize(51, 51));
    }
    group.add(gameText(this, coin ? 0 : 19, 0, value.toLocaleString('en-US'),
      { fontSize: coin ? '31px' : '35px', color: INK }).setOrigin(.5));
    return group;
  }

  protected register(x: number, y: number, caption: string, amount: number, w = 370) {
    this.panel(x, y, w, 128, 0x214763);
    this.label(x, y - 31, caption, 24, w - 15, '#e0faff');
    const text = this.label(x, y + 20, won(amount), 42, w - 17, '#ffea84');
    this.zone(x, y, w, 128).on('pointerdown', () => Voice.feedback(text.text));
    return text;
  }

  protected coinSound(): void {
    WebAudioBus.note(5, .65);
    this.later(70, () => WebAudioBus.note(7, .75));
  }

  protected check(x: number, y: number): void {
    const g = this.put(this.add.graphics());
    g.fillStyle(TEAL).fillCircle(x, y, 20);
    g.lineStyle(5, 0xffffff).beginPath().moveTo(x - 10, y).lineTo(x - 3, y + 8)
      .lineTo(x + 10, y - 8).strokePath();
  }
}
