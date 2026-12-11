import Phaser from 'phaser';
import { BaseGameScene } from '../BaseGameScene';
import { SCENE_KEYS } from '../../game/events';
import { applyViewportCamera, VIEW } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { AudioManager } from '../../systems/AudioManager';
import { PASTEL } from '../../ui/isometric';
import { drawToyPanel } from '../../ui/toyPanel';
import { Button } from '../../ui/Button';

const DRAW_X = 120;
const DRAW_Y = 140;
const DRAW_W = 1040;
const DRAW_H = 430;
const TOOLBAR_ROW1 = 622;
const TOOLBAR_ROW2 = 676;

const COLORS = [
  0xef4444, 0xfb923c, 0xfacc15, 0x4ade80,
  0x38bdf8, 0xa78bfa, 0xf472b6, 0x7c3f2c,
];

const BRUSHES = [8, 14, 22];

type Tool = 'draw' | 'erase' | 'stamp';

export class DrawingScene extends BaseGameScene {
  private texture!: Phaser.Textures.CanvasTexture;
  private ctx!: CanvasRenderingContext2D;
  private tool: Tool = 'draw';
  private color = COLORS[0];
  private brush = BRUSHES[1];
  private stampKey = 'star';
  private drawing = false;
  private lastX = 0;
  private lastY = 0;
  private undoStack: ImageData[] = [];
  private colorRings: Phaser.GameObjects.Graphics[] = [];
  private brushRings: Phaser.GameObjects.Graphics[] = [];
  private stampButtons: Button[] = [];
  private eraserButton!: Button;
  private confirmLayer: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('DrawingScene');
  }

  create(): void {
    AudioManager.playMusic('park');
    applyViewportCamera(this);
    setBackdrop(this, 0xffe4f0, 0xfff8ee);

    this.undoStack = [];
    this.tool = 'draw';
    this.color = COLORS[0];
    this.brush = BRUSHES[1];
    this.stampKey = 'star';
    this.drawing = false;
    this.colorRings = [];
    this.brushRings = [];
    this.stampButtons = [];
    this.confirmLayer = null;

    this.setupCommonUi('그림 놀이');
    this.add
      .text(640, 112, '크레용으로 재미있게 그려 보아요!', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#9d174d',
        stroke: '#ffffff',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(1000);

    this.createCanvas();
    this.createToolbar();

    this.input.on('pointerdown', this.handlePointerDown, this);
    this.input.on('pointermove', this.handlePointerMove, this);
    this.input.on('pointerup', this.handlePointerUp, this);
    this.input.on('pointerupoutside', this.handlePointerUp, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointerdown', this.handlePointerDown, this);
      this.input.off('pointermove', this.handlePointerMove, this);
      this.input.off('pointerup', this.handlePointerUp, this);
      this.input.off('pointerupoutside', this.handlePointerUp, this);
    });
  }

  private createCanvas(): void {
    if (this.textures.exists('drawing-canvas')) {
      this.texture = this.textures.get('drawing-canvas') as Phaser.Textures.CanvasTexture;
    } else {
      this.texture = this.textures.createCanvas('drawing-canvas', DRAW_W, DRAW_H)!;
    }
    this.ctx = this.texture.getContext();
    this.ctx.clearRect(0, 0, DRAW_W, DRAW_H);
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.texture.refresh();

    const paper = this.add.graphics().setDepth(4);
    drawToyPanel(paper, DRAW_X, DRAW_Y, DRAW_W, DRAW_H, 24, 0xfffdf7);

    this.add
      .image(DRAW_X, DRAW_Y, 'drawing-canvas')
      .setOrigin(0)
      .setDisplaySize(DRAW_W, DRAW_H)
      .setDepth(10);

    const frame = this.add.graphics().setDepth(12);
    frame.lineStyle(6, 0xffffff, 0.85);
    frame.strokeRoundedRect(DRAW_X, DRAW_Y, DRAW_W, DRAW_H, 24);
    frame.lineStyle(3, 0xf472b6, 0.35);
    frame.strokeRoundedRect(DRAW_X + 8, DRAW_Y + 8, DRAW_W - 16, DRAW_H - 16, 18);

    this.add
      .text(DRAW_X + 18, DRAW_Y + 12, '내 그림', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#9d174d',
      })
      .setAlpha(0.65)
      .setDepth(13);
  }

  private createToolbar(): void {
    const panel = this.add.graphics().setDepth(50);
    drawToyPanel(panel, 60, 590, 1160, 118, 30, PASTEL.cream);

    this.add
      .text(92, TOOLBAR_ROW1, '색', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#94a3b8',
      })
      .setOrigin(0.5)
      .setDepth(52);
    this.add
      .text(92, TOOLBAR_ROW2, '도구', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#94a3b8',
      })
      .setOrigin(0.5)
      .setDepth(52);

    COLORS.forEach((color, index) => {
      const x = 130 + index * 64;
      const ring = this.add.graphics().setDepth(54);
      ring.lineStyle(5, 0xffffff, 0.95);
      ring.strokeCircle(x, TOOLBAR_ROW1, 29);
      ring.setVisible(index === 0);
      this.colorRings.push(ring);

      this.add
        .circle(x, TOOLBAR_ROW1, 22, color, 1)
        .setDepth(55)
        .setStrokeStyle(3, 0xffffff, 0.75);
      const hit = this.add
        .rectangle(x, TOOLBAR_ROW1, 56, 56, 0xffffff, 0)
        .setDepth(56)
        .setInteractive();
      hit.on('pointerdown', () => {
        this.color = color;
        this.tool = 'draw';
        this.updateSelection();
        AudioManager.sfx('click');
      });
    });

    BRUSHES.forEach((size, index) => {
      const x = 140 + index * 50;
      const ring = this.add.graphics().setDepth(54);
      ring.lineStyle(5, 0xffffff, 0.95);
      ring.strokeCircle(x, TOOLBAR_ROW2, 27);
      ring.setVisible(index === 1);
      this.brushRings.push(ring);

      this.add
        .circle(x, TOOLBAR_ROW2, 5 + size * 0.46, 0x64748b, 1)
        .setDepth(55);
      const hit = this.add
        .rectangle(x, TOOLBAR_ROW2, 50, 50, 0xffffff, 0)
        .setDepth(56)
        .setInteractive();
      hit.on('pointerdown', () => {
        this.brush = size;
        this.tool = 'draw';
        this.updateSelection();
        AudioManager.sfx('click');
      });
    });

    this.eraserButton = new Button(this, 310, TOOLBAR_ROW2, 60, 60, '⌫', () => {
      this.tool = 'erase';
      this.updateSelection();
      AudioManager.sfx('click');
    }, {
      fill: 0xffffff,
      hoverFill: 0xe0f2fe,
      fontSize: 26,
      strokeColor: 0xbfe3f7,
      strokeWidth: 3,
      radius: 20,
    }).setDepth(60);

    const stamps: Array<{ key: string; label: string }> = [
      { key: 'star', label: '⭐' },
      { key: 'heart', label: '❤️' },
      { key: 'fish-tropical', label: '🐠' },
    ];
    stamps.forEach((stamp, index) => {
      const button = new Button(
        this,
        380 + index * 60,
        TOOLBAR_ROW2,
        60,
        60,
        stamp.label,
        () => {
          this.tool = 'stamp';
          this.stampKey = stamp.key;
          this.updateSelection();
          AudioManager.sfx('click');
        },
        {
          fill: 0xffffff,
          hoverFill: 0xfff2ce,
          fontSize: 26,
          strokeColor: 0xbfe3f7,
          strokeWidth: 3,
          radius: 20,
        },
      ).setDepth(60);
      this.stampButtons.push(button);
    });

    new Button(this, 580, TOOLBAR_ROW2, 60, 60, '↩', () => {
      this.undo();
    }, {
      fill: 0xdbeafe,
      hoverFill: 0xeaf4ff,
      textColor: '#1e3a8a',
      fontSize: 26,
      strokeColor: 0x93c5fd,
      strokeWidth: 3,
      radius: 20,
    }).setDepth(60);

    new Button(this, 660, TOOLBAR_ROW2, 80, 60, '지우기', () => {
      this.askClear();
    }, {
      fill: 0xffe4e6,
      hoverFill: 0xfff0f1,
      textColor: '#9f1239',
      fontSize: 19,
      strokeColor: 0xfda4af,
      strokeWidth: 3,
      radius: 20,
    }).setDepth(60);

    new Button(this, 1080, TOOLBAR_ROW1, 190, 62, '완성!', () => {
      this.finish();
    }, {
      fill: 0xa9e3bd,
      hoverFill: 0xcdf2d8,
      textColor: '#14532d',
      fontSize: 27,
      strokeColor: 0x6fae86,
      strokeWidth: 4,
      radius: 24,
    }).setDepth(60);

    this.add
      .image(1070, TOOLBAR_ROW2, 'icon-drawing')
      .setDisplaySize(66, 66)
      .setAlpha(0.95)
      .setDepth(52);
  }

  private updateSelection(): void {
    this.colorRings.forEach((ring, index) => {
      ring.setVisible(this.tool === 'draw' && this.color === COLORS[index]);
    });
    this.brushRings.forEach((ring, index) => {
      ring.setVisible(this.tool === 'draw' && this.brush === BRUSHES[index]);
    });
    this.eraserButton.setFill(this.tool === 'erase' ? 0xffe5a6 : 0xffffff);
    this.stampButtons.forEach((button, index) => {
      const active = this.tool === 'stamp' && this.stampKey === ['star', 'heart', 'fish-tropical'][index];
      button.setFill(active ? 0xffe5a6 : 0xffffff);
    });
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    const x = pointer.worldX;
    const y = pointer.worldY;
    if (x < DRAW_X || x > DRAW_X + DRAW_W || y < DRAW_Y || y > DRAW_Y + DRAW_H) {
      return;
    }
    AudioManager.sfx('pop');
    this.pushUndo();

    if (this.tool === 'stamp') {
      this.drawStamp(x - DRAW_X, y - DRAW_Y);
      return;
    }

    this.drawing = true;
    this.lastX = x - DRAW_X;
    this.lastY = y - DRAW_Y;
    if (this.tool === 'erase') {
      this.ctx.globalCompositeOperation = 'destination-out';
    } else {
      this.ctx.globalCompositeOperation = 'source-over';
      this.ctx.fillStyle = this.hex(this.color);
    }
    const radius = this.tool === 'erase' ? this.brush * 1.6 : this.brush / 2;
    this.ctx.beginPath();
    this.ctx.arc(this.lastX, this.lastY, radius, 0, Math.PI * 2);
    this.ctx.fill();
    this.texture.refresh();
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.drawing || !pointer.isDown) {
      return;
    }
    const x = pointer.worldX - DRAW_X;
    const y = pointer.worldY - DRAW_Y;
    if (x < 0 || x > DRAW_W || y < 0 || y > DRAW_H) {
      return;
    }

    this.ctx.globalCompositeOperation =
      this.tool === 'erase' ? 'destination-out' : 'source-over';
    this.ctx.strokeStyle = this.tool === 'erase' ? '#000000' : this.hex(this.color);
    this.ctx.lineWidth = this.tool === 'erase' ? this.brush * 3.2 : this.brush;
    this.ctx.beginPath();
    this.ctx.moveTo(this.lastX, this.lastY);
    this.ctx.lineTo(x, y);
    this.ctx.stroke();
    this.lastX = x;
    this.lastY = y;
    this.texture.refresh();
  }

  private handlePointerUp(): void {
    this.drawing = false;
    this.ctx.globalCompositeOperation = 'source-over';
  }

  private drawStamp(x: number, y: number): void {
    const source = this.textures.get(this.stampKey).getSourceImage();
    const size = this.stampKey === 'fish-tropical' ? 120 : 90;
    this.ctx.globalCompositeOperation = 'source-over';
    this.ctx.drawImage(
      source as CanvasImageSource,
      x - size / 2,
      y - size / 2,
      size,
      size,
    );
    this.texture.refresh();
    AudioManager.sfx('happy');
  }

  private pushUndo(): void {
    try {
      this.undoStack.push(this.ctx.getImageData(0, 0, DRAW_W, DRAW_H));
      if (this.undoStack.length > 6) {
        this.undoStack.shift();
      }
    } catch {
      // getImageData can fail on tainted canvases; local stamps are safe.
    }
  }

  private undo(): void {
    const snapshot = this.undoStack.pop();
    if (!snapshot) {
      AudioManager.sfx('neutral');
      return;
    }
    this.ctx.putImageData(snapshot, 0, 0);
    this.texture.refresh();
    AudioManager.sfx('click');
  }

  private askClear(): void {
    if (this.confirmLayer) {
      return;
    }
    AudioManager.sfx('click');
    const layer = this.add.container(0, 0).setDepth(3000);
    const overlay = this.add
      .rectangle(640, 360, VIEW.width, VIEW.height, 0x3f4c63, 0.28)
      .setInteractive();
    overlay.on('pointerdown', () => this.closeConfirm());
    const panel = this.add.container(640, 360);
    const g = this.add.graphics();
    drawToyPanel(g, -260, -130, 520, 260, 30, PASTEL.cream);
    const title = this.add
      .text(0, -60, '그림을 지울까요?', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0.5);
    const cancel = new Button(this, 640 - 100, 470, 160, 58, '취소', () => {
      this.closeConfirm();
    }, {
      fill: 0xffffff,
      hoverFill: 0xf1f5f9,
      fontSize: 22,
      strokeColor: 0xbfe3f7,
      strokeWidth: 3,
      radius: 20,
    }).setDepth(3010);
    const clear = new Button(this, 640 + 100, 470, 160, 58, '지우기', () => {
      this.clearCanvas();
      this.closeConfirm();
    }, {
      fill: 0xffe4e6,
      hoverFill: 0xfff0f1,
      textColor: '#9f1239',
      fontSize: 22,
      strokeColor: 0xfda4af,
      strokeWidth: 3,
      radius: 20,
    }).setDepth(3010);
    panel.add([g, title]);
    layer.add([overlay, panel, cancel, clear]);
    this.confirmLayer = layer;
  }

  private closeConfirm(): void {
    this.confirmLayer?.destroy(true);
    this.confirmLayer = null;
  }

  private clearCanvas(): void {
    this.pushUndo();
    this.ctx.globalCompositeOperation = 'source-over';
    this.ctx.clearRect(0, 0, DRAW_W, DRAW_H);
    this.texture.refresh();
    AudioManager.sfx('whoosh');
  }

  private finish(): void {
    AudioManager.sfx('happy');
    this.scene.start(SCENE_KEYS.RESULT, {
      gameId: 'drawing',
      title: '그림 놀이',
      message: '멋진 그림을 그렸어요!',
      emoji: '🎨',
      accent: 0xec4899,
    });
  }

  private hex(color: number): string {
    return `#${color.toString(16).padStart(6, '0')}`;
  }
}
