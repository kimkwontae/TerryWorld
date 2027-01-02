import { Voice } from '../../systems/Voice';
import { stageGameReward } from '../../systems/RewardManager';
import { gameText } from '../../ui/gameText';
import { UI, FONT } from '../../ui/theme';
import Phaser from 'phaser';
import { BaseGameScene } from '../BaseGameScene';
import { GAME_EVENTS, SCENE_KEYS } from '../../game/events';
import { applyViewportCamera, VIEW } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { AudioManager } from '../../systems/AudioManager';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { isLowPerformance } from '../../systems/PerformanceProfile';
import { PASTEL } from '../../ui/isometric';
import { drawToyPanel } from '../../ui/toyPanel';
import { Button } from '../../ui/Button';
import { loadDrawings, storeDrawing, MAX_DRAWINGS } from '../../systems/DrawingStore';

const PAPER = new Phaser.Geom.Rectangle(120, 138, 1040, 426);
const TOOLBAR_Y = 633;
const FIRST_COLOR_X = 118;
const COLOR_SPACING = 62;
const FIRST_STAMP_X = 628;
const STAMP_SPACING = 64;
const TEXTURE_KEY = 'drawing-canvas';
const COLORS = [
  0xef4444, 0xfb923c, 0xfacc15, 0x4ade80,
  0x38bdf8, 0xa78bfa, 0xf472b6, 0x7c3f2c,
];
const STAMPS = [
  { key: 'star', size: 90 },
  { key: 'heart', size: 90 },
  { key: 'fish-tropical', size: 120 },
];

export class DrawingScene extends BaseGameScene {
  protected readonly toySet = 'scene-drawing';

  private texture!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private gesture!: ScenePointerGesture;
  private tool: 'draw' | 'erase' | 'stamp' = 'draw';
  private color = COLORS[0];
  private stamp = STAMPS[0];
  private undoStack: ImageData[] = [];
  private selection!: Phaser.GameObjects.Graphics;
  private eraserButton!: Button;
  private modal: Phaser.GameObjects.Container | null = null;
  private gallery: Phaser.GameObjects.Container | null = null;
  private galleryTextures: string[] = [];
  private galleryToken = 0;
  private needsRefresh = false;
  private finished = false;

  constructor() {
    super('DrawingScene');
  }

  create(): void {
    AudioManager.playMusic('park');
    applyViewportCamera(this);
    setBackdrop(this, 0xffe4f0, 0xfff8ee);

    this.tool = 'draw';
    this.color = COLORS[0];
    this.stamp = STAMPS[0];
    this.modal = null;
    this.gallery = null;
    this.galleryTextures = [];
    this.needsRefresh = false;
    this.finished = false;
    this.gesture = new ScenePointerGesture(this);

    this.setupCommonUi('그림 그리기');
    Voice.speakId('start-drawing');
    gameText(this, 640, 114, '좋아하는 색으로 그려요!', {
      fontFamily: FONT,
      fontSize: UI.note,
      color: '#9d174d', stroke: '#ffffff', strokeThickness: 5,
    }).setOrigin(0.5);

    this.createPaper();
    this.createToolbar();
    new Button(this, 278, 57, 206, UI.toolHeight, '내 그림', () => this.openGallery(), {
      fill: 0xfff6f8, hoverFill: 0xffffff, textColor: '#8b2457', fontSize: UI.tool,
    }).setDepth(30);
    new Button(this, 908, 57, 206, UI.toolHeight, '모두 지우기', () => this.askClear(), {
      fill: 0xfff6f8, hoverFill: 0xffffff, textColor: '#8b2457', fontSize: UI.tool,
    }).setDepth(30);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupGallery();
      this.textures.remove(TEXTURE_KEY);
      this.undoStack = [];
    });
  }

  update(): void {
    if (this.needsRefresh) {
      this.texture.refresh();
      this.needsRefresh = false;
    }
  }

  private createPaper(): void {
    const { x, y, width, height } = PAPER;
    this.texture = this.textures.createCanvas(TEXTURE_KEY, width, height)!;
    this.ctx = this.texture.getContext();
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';

    const frame = this.add.graphics();
    drawToyPanel(frame, x - 8, y - 8, width + 16, height + 16, 26, 0xffffff);
    frame.fillStyle(0xfffdf7, 1);
    frame.fillRect(x, y, width, height);

    const canvas = this.add.image(x, y, TEXTURE_KEY).setOrigin(0).setInteractive();
    canvas.on('pointerdown', (pointer: Phaser.Input.Pointer, localX: number, localY: number) => {
      this.startMark(pointer, localX, localY);
    });
  }

  private createToolbar(): void {
    const palette = this.add.graphics();
    drawToyPanel(palette, 72, 589, 1136, 88, 36, PASTEL.cream);
    palette.lineStyle(2, 0xe4ccb4, 0.6);
    palette.lineBetween(586, 607, 586, 659);
    palette.lineBetween(794, 607, 794, 659);

    this.selection = this.add.graphics().setDepth(1);
    COLORS.forEach((color, index) => {
      const x = FIRST_COLOR_X + index * COLOR_SPACING;
      this.add.circle(x, TOOLBAR_Y + 3, 24, 0xcb9a89, 0.2);
      this.add.circle(x, TOOLBAR_Y, 24, color).setStrokeStyle(2, 0xffffff, 0.85);
      this.add.ellipse(x - 6, TOOLBAR_Y - 9, 17, 8, 0xffffff, 0.4);
      this.add.rectangle(x, TOOLBAR_Y, 58, 66, 0xffffff, 0)
        .setInteractive()
        .on('pointerdown', () => {
          this.color = color;
          this.selectTool('draw');
        });
    });

    STAMPS.forEach((stamp, index) => {
      const x = FIRST_STAMP_X + index * STAMP_SPACING;
      const button = new Button(this, x, TOOLBAR_Y, 56, 58, '', () => {
        this.stamp = stamp;
        this.selectTool('stamp');
      }, { hoverFill: 0xfff0f6, radius: 18 });
      button.add(this.add.image(0, 0, stamp.key).setDisplaySize(42, 42));
    });

    this.eraserButton = new Button(this, 850, TOOLBAR_Y, 92, UI.toolHeight, '지우개', () => this.selectTool('erase'), {
      hoverFill: 0xfff0f6, textColor: '#8b2457', fontSize: UI.note,
    });
    new Button(this, 949, TOOLBAR_Y, 88, UI.toolHeight, '↶', () => this.undo(), {
      fill: 0xe4effb, hoverFill: 0xf0f7ff, textColor: '#24496d', fontSize: 30,
    });
    new Button(this, 1091, TOOLBAR_Y, 162, UI.toolHeight, '완성!', () => this.finish(), {
      fill: 0xb9e8c9, hoverFill: 0xd0f2da, textColor: '#14532d', fontSize: 26,
    });
    this.updateSelection();
  }

  private updateSelection(): void {
    this.selection.clear();
    this.selection.lineStyle(3, 0x694052, 0.9);
    this.eraserButton.setFill(this.tool === 'erase' ? 0xffdbea : 0xffffff);
    if (this.tool === 'draw') {
      const x = FIRST_COLOR_X + COLORS.indexOf(this.color) * COLOR_SPACING;
      this.selection.strokeCircle(x, TOOLBAR_Y, 29);
    } else if (this.tool === 'stamp') {
      const x = FIRST_STAMP_X + STAMPS.indexOf(this.stamp) * STAMP_SPACING;
      this.selection.strokeRoundedRect(x - 28, TOOLBAR_Y - 29, 56, 58, 18);
    }
  }

  private selectTool(tool: DrawingScene['tool']): void {
    this.gesture.cancel();
    this.tool = tool;
    this.updateSelection();
    AudioManager.sfx('click');
  }

  private askClear(): void {
    if (this.modal || this.finished) {
      return;
    }
    this.gesture.cancel();
    AudioManager.sfx('click');
    Voice.feedback('그림을 다 지울까?');
    const layer = this.add.container(0, 0).setDepth(3000);
    const overlay = this.add.rectangle(640, 360, VIEW.width, VIEW.height, 0x3f4c63, 0.28)
      .setInteractive();
    const resize = (): void => { overlay.setSize(VIEW.width, VIEW.height); };
    this.events.on(GAME_EVENTS.VIEWPORT_RESIZED, resize);
    layer.once(Phaser.GameObjects.Events.DESTROY, () => {
      this.events.off(GAME_EVENTS.VIEWPORT_RESIZED, resize);
    });
    const card = this.add.container(640, 360);
    const frame = this.add.graphics();
    drawToyPanel(frame, -340, -142, 680, 284, 36, PASTEL.cream);
    const heading = gameText(this, 0, -65, '그림을 모두 지울까요?', {
      fontFamily: FONT, fontSize: UI.title, color: '#14507a',
    }).setOrigin(0.5);
    heading.fitTo(604);
    card.add([frame, heading]);
    layer.add([overlay, card]);
    this.modal = layer;
    const keep = new Button(this, -154, 43, UI.actionWidth, UI.actionHeight, '계속 그리기', () => this.closeModal(), {
      fill: 0xdbeafe, fontSize: UI.action,
    });
    const clear = new Button(this, 154, 43, UI.actionWidth, UI.actionHeight, '지우기', () => {
      this.pushUndo();
      this.ctx.clearRect(0, 0, PAPER.width, PAPER.height);
      this.needsRefresh = true;
      this.closeModal();
      AudioManager.sfx('brush');
    }, { fill: 0xffe4e6, textColor: '#9f1239', fontSize: UI.action });
    card.add([keep, clear]);
  }

  private closeModal(): void {
    this.modal?.destroy(true);
    this.modal = null;
  }

  private startMark(pointer: Phaser.Input.Pointer, x: number, y: number): void {
    if (this.modal || this.finished || this.gesture.active || !pointer.primaryDown) {
      return;
    }
    if (this.tool === 'stamp') {
      this.pushUndo();
      const { key, size } = this.stamp;
      const source = this.textures.get(key).getSourceImage() as CanvasImageSource;
      this.ctx.drawImage(source, x - size / 2, y - size / 2, size, size);
      this.needsRefresh = true;
      AudioManager.sfx('wood');
      return;
    }

    const erase = this.tool === 'erase';
    AudioManager.sfx(erase ? 'rub' : 'scribble');
    const width = erase ? 36 : 14;
    const color = `#${this.color.toString(16).padStart(6, '0')}`;
    const start = new Phaser.Math.Vector2(x, y);
    let last: Phaser.Math.Vector2 | null = start;
    const mark = (point: Phaser.Math.Vector2): void => {
      if (!PAPER.contains(point.x, point.y)) {
        // Re-entering the paper starts a new segment instead of drawing a chord.
        last = null;
        return;
      }
      const next = new Phaser.Math.Vector2(point.x - PAPER.x, point.y - PAPER.y);
      this.paint(next, last, width, color, erase);
      last = next;
    };
    if (this.gesture.begin(pointer, { move: mark, release: mark, cancel: () => { last = null; } })) {
      this.pushUndo();
      this.paint(start, null, width, color, erase);
    }
  }

  private paint(
    point: Phaser.Math.Vector2,
    from: Phaser.Math.Vector2 | null,
    width: number,
    color: string,
    erase: boolean,
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
    ctx.beginPath();
    if (from && !from.equals(point)) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.arc(point.x, point.y, width / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    this.needsRefresh = true;
  }

  private pushUndo(): void {
    this.undoStack.push(this.ctx.getImageData(0, 0, PAPER.width, PAPER.height));
    if (this.undoStack.length > (isLowPerformance() ? 3 : 6)) {
      this.undoStack.shift();
    }
  }

  private undo(): void {
    this.gesture.cancel();
    const snapshot = this.undoStack.pop();
    if (snapshot) {
      this.ctx.putImageData(snapshot, 0, 0);
      this.needsRefresh = true;
      AudioManager.sfx('click');
    }
  }

  private openGallery(): void {
    if (this.gallery || this.modal || this.finished) return;
    this.gesture.cancel();
    AudioManager.sfx('click');
    const layer = this.add.container(0, 0).setDepth(3000);
    this.gallery = layer;
    const token = ++this.galleryToken;
    const overlay = this.add
      .rectangle(640, 360, VIEW.width, VIEW.height, 0x3f4c63, 0.32)
      .setInteractive();
    overlay.on('pointerdown', () => this.closeGallery());
    const frame = this.add.graphics();
    drawToyPanel(frame, 80, 54, 1120, 612, 38, PASTEL.cream);
    const title = gameText(this, 640, 106, '내 그림', {
      fontFamily: FONT,
      fontSize: UI.title,
      color: '#14507a',
    }).setOrigin(0.5);
    const close = new Button(this, 640, 590, UI.actionWidth, UI.actionHeight, '닫기', () => this.closeGallery(), {
      fill: 0x96c6f2,
      hoverFill: 0xbcdcf8,
      textColor: '#1e3a8a',
      fontSize: UI.action,
    });
    layer.add([overlay, frame, title, close]);

    const drawings = loadDrawings();
    if (!drawings.length) {
      layer.add(
        gameText(this, 640, 348, '아직 보관한 그림이 없어요', {
          fontFamily: FONT,
          fontSize: '27px',
          color: '#475569',
        }).setOrigin(0.5),
      );
      return;
    }

    drawings.slice(0, MAX_DRAWINGS).forEach((drawing, index) => {
      const col = index % 4;
      const row = Math.floor(index / 4);
      const x = 640 + (col - 1.5) * 258;
      const y = 234 + row * 174;
      const key = `drawing-thumb-${token}-${index}`;
      const thumbFrame = this.add.graphics();
      thumbFrame
        .fillStyle(0xffffff, 0.85)
        .fillRoundedRect(x - 118, y - 54, 236, 108, 18);
      thumbFrame.lineStyle(3, 0xd9c7b4, 0.8).strokeRoundedRect(x - 118, y - 54, 236, 108, 18);
      const placeholder = this.add
        .rectangle(x, y, 224, 92, 0xfffdf7)
        .setStrokeStyle(2, 0xe4ccb4, 0.6)
        .setInteractive();
      thumbFrame.setInteractive(
        new Phaser.Geom.Rectangle(x - 118, y - 54, 236, 108),
        Phaser.Geom.Rectangle.Contains,
      );
      const open = () => {
        if (this.textures.exists(key)) this.showDrawingPreview(key);
      };
      thumbFrame.on('pointerdown', open);
      placeholder.on('pointerdown', open);
      layer.add([thumbFrame, placeholder]);
      void this.addImageTexture(key, drawing.dataUrl, token).then((loaded) => {
        if (!loaded || token !== this.galleryToken || !this.gallery) return;
        this.galleryTextures.push(key);
        const image = this.add.image(x, y, key);
        const scale = Math.min(224 / image.width, 92 / image.height);
        image.setDisplaySize(image.width * scale, image.height * scale);
        image.setInteractive();
        image.on('pointerdown', open);
        this.gallery.add(image);
        placeholder.destroy();
      });
    });
  }

  private showDrawingPreview(key: string): void {
    if (!this.gallery) return;
    const preview = this.add.container(0, 0);
    const dim = this.add
      .rectangle(640, 360, 4096, 4096, 0x17334d, 0.3)
      .setInteractive();
    dim.on('pointerdown', () => preview.destroy(true));
    const background = this.add.graphics();
    drawToyPanel(background, 220, 172, 840, 396, 32, 0xffffff);
    const image = this.add.image(640, 362, key);
    const scale = Math.min(780 / image.width, 320 / image.height);
    image.setDisplaySize(image.width * scale, image.height * scale);
    preview.add([dim, background, image]);
    this.gallery.add(preview);
    AudioManager.sfx('pop');
  }

  private closeGallery(): void {
    this.galleryToken += 1;
    this.gallery?.destroy(true);
    this.gallery = null;
    this.galleryTextures.forEach((key) => {
      if (this.textures.exists(key)) this.textures.remove(key);
    });
    this.galleryTextures = [];
  }

  private cleanupGallery(): void {
    this.galleryToken += 1;
    this.gallery = null;
    this.galleryTextures.forEach((key) => {
      if (this.textures.exists(key)) this.textures.remove(key);
    });
    this.galleryTextures = [];
  }

  private addImageTexture(key: string, dataUrl: string, token: number): Promise<boolean> {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => {
        if (token !== this.galleryToken || !this.gallery) {
          resolve(false);
          return;
        }
        try {
          if (this.textures.exists(key)) this.textures.remove(key);
          this.textures.addImage(key, image);
          resolve(true);
        } catch {
          resolve(false);
        }
      };
      image.onerror = () => resolve(false);
      image.src = dataUrl;
    });
  }

  private captureDrawing(): string | undefined {
    const data = this.ctx.getImageData(0, 0, PAPER.width, PAPER.height).data;
    let painted = false;
    for (let index = 3; index < data.length; index += 4) {
      if (data[index] > 8) {
        painted = true;
        break;
      }
    }
    if (!painted) return undefined;
    const output = document.createElement('canvas');
    output.width = 640;
    output.height = Math.round((640 * PAPER.height) / PAPER.width);
    const context = output.getContext('2d');
    if (!context) return undefined;
    context.fillStyle = '#fffdf7';
    context.fillRect(0, 0, output.width, output.height);
    context.drawImage(this.texture.getSourceImage() as CanvasImageSource, 0, 0, output.width, output.height);
    try {
      return output.toDataURL('image/jpeg', 0.82);
    } catch {
      return undefined;
    }
  }

  private finish(): void {
    if (this.finished) {
      return;
    }
    this.gesture.cancel();
    const snapshot = this.captureDrawing();
    if (!snapshot) {
      Voice.speakId('start-drawing');
      return;
    }
    this.finished = true;
    const saved = storeDrawing(snapshot);
    stageGameReward('drawing');
    Voice.keepForSceneChange();
    AudioManager.sfx('happy');
    this.scene.start(SCENE_KEYS.RESULT, {
      gameId: 'drawing',
      title: '그림 그리기',
      message: saved ? '그림을 보관했어요!' : '그림을 저장할 수 없어요',
      emoji: '🎨',
      accent: 0xec4899,
    });
  }
}
