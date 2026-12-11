import Phaser from 'phaser';
import { BaseGameScene } from '../BaseGameScene';
import { SCENE_KEYS } from '../../game/events';
import { applyViewportCamera, VIEW } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { AudioManager } from '../../systems/AudioManager';
import { PASTEL, drawSoftShadow } from '../../ui/isometric';
import { drawToyPanel } from '../../ui/toyPanel';
import { Button } from '../../ui/Button';
import { ChefKid } from './entities/ChefKid';

interface Recipe {
  id: string;
  label: string;
  ingredients: string[];
  emoji: string;
  accent: number;
}

interface TrayItem {
  key: string;
  container: Phaser.GameObjects.Container;
  homeX: number;
  homeY: number;
  used: boolean;
}

const RECIPES: Recipe[] = [
  {
    id: 'soup',
    label: '토마토 수프',
    ingredients: ['food-tomato', 'food-corn', 'food-carrot'],
    emoji: '🍲',
    accent: 0xfb923c,
  },
  {
    id: 'salad',
    label: '과일 샐러드',
    ingredients: ['food-apple', 'food-banana', 'food-strawberry'],
    emoji: '🥗',
    accent: 0xf472b6,
  },
  {
    id: 'sandwich',
    label: '생선 샌드위치',
    ingredients: ['food-fish', 'food-lemon', 'food-bread'],
    emoji: '🥪',
    accent: 0x60a5fa,
  },
];

const FOOD_LABELS: Record<string, string> = {
  'food-grass': '풀',
  'food-carrot': '당근',
  'food-apple': '사과',
  'food-corn': '옥수수',
  'food-fish': '생선',
  'food-hay': '건초',
  'food-banana': '바나나',
  'food-bread': '빵',
  'food-grapes': '포도',
  'food-orange': '오렌지',
  'food-watermelon': '수박',
  'food-tomato': '토마토',
  'food-strawberry': '딸기',
  'food-pineapple': '파인애플',
  'food-peach': '복숭아',
  'food-lemon': '레몬',
  'food-shrimp': '새우',
};

const FOOD_POOL = Object.keys(FOOD_LABELS);
const TRAY_SLOTS = [-420, -252, -84, 84, 252, 420];
const POT_DROP = new Phaser.Geom.Rectangle(548, 292, 304, 260);

export class CookingScene extends BaseGameScene {
  private recipeIndex = 0;
  private pot: string[] = [];
  private trayItems: TrayItem[] = [];
  private potIcons: Phaser.GameObjects.Image[] = [];
  private recipeLayer: Phaser.GameObjects.Container | null = null;
  private recipeChecks: Phaser.GameObjects.Graphics[] = [];
  private potContents!: Phaser.GameObjects.Container;
  private chef!: ChefKid;
  private stoveButton!: Button;
  private fire!: Phaser.GameObjects.Graphics;
  private steam!: Phaser.GameObjects.Container;
  private resultLayer: Phaser.GameObjects.Container | null = null;
  private cooking = false;
  private completed = false;
  private resultOpen = false;

  constructor() {
    super('CookingScene');
  }

  create(): void {
    AudioManager.playMusic('farm');
    applyViewportCamera(this);
    setBackdrop(this, 0xffe9d8, 0xfff8ee);

    this.pot = [];
    this.trayItems = [];
    this.potIcons = [];
    this.recipeChecks = [];
    this.cooking = false;
    this.completed = false;
    this.resultOpen = false;

    this.drawKitchen();
    this.setupCommonUi('요리 놀이');

    this.add
      .text(640, 112, '레시피를 보고 재료를 냄비에 넣어요', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#7c2d12',
        stroke: '#ffffff',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(1000);

    this.createPot();
    this.chef = new ChefKid(this, 1090, 392).setDepth(80);
    this.stoveButton = new Button(this, 930, 496, 216, 64, '🔥 불 켜기', () => {
      this.cook();
    }, {
      fill: 0xffb36b,
      hoverFill: 0xffd0a0,
      textColor: '#7c2d12',
      fontSize: 24,
      strokeColor: 0xf59e0b,
      strokeWidth: 3,
      radius: 22,
    }).setDepth(120);

    this.input.on('dragstart', this.handleDragStart, this);
    this.input.on('drag', this.handleDrag, this);
    this.input.on('dragend', this.handleDragEnd, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('dragstart', this.handleDragStart, this);
      this.input.off('drag', this.handleDrag, this);
      this.input.off('dragend', this.handleDragEnd, this);
    });

    this.startRecipe(0);
  }

  private drawKitchen(): void {
    const g = this.add.graphics().setDepth(0);
    g.fillGradientStyle(0xffe9d8, 0xffe9d8, 0xfff8ee, 0xfff8ee, 1);
    g.fillRect(VIEW.left, 0, VIEW.width, 720);

    // Soft wall tiles.
    g.lineStyle(2, 0xffffff, 0.28);
    for (let x = 60; x < 1240; x += 118) {
      g.lineBetween(x, 132, x, 462);
    }
    for (let y = 160; y < 462; y += 66) {
      g.lineBetween(60, y, 1220, y);
    }

    // Window.
    g.fillStyle(0xbfe9ff, 1);
    g.fillRoundedRect(108, 154, 248, 166, 24);
    g.fillStyle(0x8fd8f7, 0.55);
    g.fillRoundedRect(120, 166, 224, 142, 18);
    g.fillStyle(0xfff3cf, 0.9);
    g.fillCircle(306, 202, 30);
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(178, 216, 34);
    g.fillCircle(214, 208, 42);
    g.fillCircle(252, 218, 30);
    g.lineStyle(10, 0xffffff, 1);
    g.strokeRoundedRect(108, 154, 248, 166, 24);
    g.lineStyle(5, 0xe2c9a8, 0.8);
    g.lineBetween(232, 154, 232, 320);
    g.lineBetween(108, 238, 356, 238);

    // Shelf with jars.
    g.fillStyle(0xe2c9a8, 1);
    g.fillRoundedRect(928, 314, 272, 18, 9);
    const jars = [
      [958, 276, 42, 38, 0xfca5a5],
      [1022, 266, 48, 48, 0xfde68a],
      [1092, 280, 40, 34, 0x93c5fd],
      [1148, 270, 42, 44, 0x86efac],
    ] as const;
    jars.forEach(([x, y, w, h, color]) => {
      g.fillStyle(color as number, 1);
      g.fillRoundedRect(x, y, w, h, 10);
      g.fillStyle(0xffffff, 0.55);
      g.fillRoundedRect(x + 6, y + 6, w - 12, 8, 4);
    });

    // Counter.
    drawSoftShadow(g, 640, 650, 1180, 46, 0.14);
    g.fillStyle(PASTEL.creamDeep, 1);
    g.fillRoundedRect(66, 474, 1148, 196, 26);
    g.fillStyle(PASTEL.cream, 1);
    g.fillRoundedRect(58, 466, 1164, 184, 26);
    g.fillStyle(0xffffff, 0.35);
    g.fillRoundedRect(82, 478, 1116, 28, 14);
    g.fillStyle(0xe2c9a8, 0.35);
    g.fillRoundedRect(92, 560, 1096, 4, 2);

    // Cabinet seams.
    g.lineStyle(3, 0xe2c9a8, 0.25);
    [310, 560, 810, 1060].forEach((x) => {
      g.lineBetween(x, 584, x, 632);
    });

    // Sink.
    g.fillStyle(0xdbeafe, 0.85);
    g.fillRoundedRect(156, 500, 220, 68, 26);
    g.fillStyle(0x93c5fd, 0.45);
    g.fillRoundedRect(172, 510, 188, 46, 20);
    g.lineStyle(8, 0xcbd5e1, 1);
    g.beginPath();
    g.arc(266, 494, 28, Math.PI, 0, false);
    g.strokePath();
    g.lineStyle(8, 0xcbd5e1, 1);
    g.lineBetween(294, 494, 294, 466);
    g.fillStyle(0xffffff, 0.7);
    g.fillCircle(210, 536, 8);
    g.fillCircle(238, 546, 5);

    // Stove and burners.
    g.fillStyle(0x475569, 1);
    g.fillRoundedRect(548, 458, 304, 82, 22);
    g.fillStyle(0x334155, 1);
    g.fillRoundedRect(562, 470, 276, 58, 16);
    g.fillStyle(0x1f2937, 1);
    g.fillCircle(636, 498, 28);
    g.fillCircle(764, 498, 28);
    g.lineStyle(5, 0x94a3b8, 0.65);
    g.strokeCircle(636, 498, 20);
    g.strokeCircle(764, 498, 20);
    g.lineStyle(4, 0x64748b, 0.7);
    g.lineBetween(636, 490, 636, 506);
    g.lineBetween(764, 490, 764, 506);

    // Floor.
    g.fillStyle(0xf1dcc0, 1);
    g.fillRect(VIEW.left, 656, VIEW.width, 64);
    g.fillStyle(0xffffff, 0.18);
    for (let x = 40; x < 1280; x += 160) {
      g.fillRoundedRect(x, 670, 92, 8, 4);
    }
  }

  private createPot(): void {
    const pot = this.add.container(700, 420).setDepth(90);
    const g = this.add.graphics();
    drawSoftShadow(g, 0, 110, 244, 26, 0.16);

    // Burner glow.
    this.fire = this.add.graphics();
    this.fire.fillStyle(0xfbbf24, 0.35);
    this.fire.fillEllipse(0, 92, 196, 42);
    this.fire.fillStyle(0xf97316, 0.45);
    this.fire.fillEllipse(0, 92, 150, 28);
    this.fire.setAlpha(0.25);

    // Handles.
    g.fillStyle(0xb93a1f, 1);
    g.fillRoundedRect(-142, -14, 40, 26, 12);
    g.fillRoundedRect(102, -14, 40, 26, 12);

    // Pot body.
    g.fillStyle(0xd9552c, 1);
    g.fillRoundedRect(-112, -42, 224, 144, 34);
    g.fillStyle(0xf26b38, 1);
    g.fillRoundedRect(-112, -42, 224, 124, 34);
    g.fillStyle(0xff9a6a, 0.9);
    g.fillRoundedRect(-100, -30, 200, 42, 22);
    g.fillStyle(0xffffff, 0.18);
    g.fillRoundedRect(-92, -24, 184, 14, 7);

    // Rim and soup.
    g.fillStyle(0xb93a1f, 1);
    g.fillEllipse(0, -44, 226, 44);
    g.fillStyle(0xfff1d6, 1);
    g.fillEllipse(0, -46, 210, 36);
    g.fillStyle(0xfbbf24, 1);
    g.fillEllipse(0, -46, 188, 28);
    g.fillStyle(0xf97316, 0.65);
    g.fillEllipse(0, -44, 150, 18);

    this.potContents = this.add.container(0, 0);
    this.steam = this.add.container(0, -76);
    for (let index = 0; index < 4; index += 1) {
      const puff = this.add
        .ellipse(-54 + index * 36, 0, 22, 16, 0xffffff, 0.5)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.steam.add(puff);
    }
    this.steam.setAlpha(0);

    pot.add([g, this.fire, this.potContents, this.steam]);
  }

  private startRecipe(index: number): void {
    this.recipeIndex = index;
    this.pot = [];
    this.potIcons.forEach((icon) => icon.destroy());
    this.potIcons = [];
    this.potContents.removeAll(true);
    this.resultLayer?.destroy(true);
    this.resultLayer = null;
    this.resultOpen = false;
    this.cooking = false;
    this.chef.setMood('idle');
    this.chef.setDepth(80);
    this.chef.resetPose();
    this.stoveButton.setEnabled(true);
    this.stoveButton.setLabel('🔥 불 켜기');
    this.fire.setAlpha(0.25);
    this.steam.setAlpha(0);

    this.buildRecipeCard();
    this.buildTray();
    this.updateRecipeChecks();
  }

  private buildRecipeCard(): void {
    this.recipeLayer?.destroy(true);
    this.recipeChecks = [];
    const recipe = RECIPES[this.recipeIndex];
    const card = this.add.container(640, 186).setDepth(60);
    const g = this.add.graphics();
    drawToyPanel(g, -320, -50, 640, 100, 24, PASTEL.cream);
    g.lineStyle(4, recipe.accent, 0.5);
    g.strokeRoundedRect(-310, -40, 620, 80, 18);

    const label = this.add
      .text(-286, -24, '레시피', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0, 0.5);

    card.add([g, label]);

    recipe.ingredients.forEach((key, index) => {
      const x = -128 + index * 102;
      const halo = this.add.graphics();
      halo.fillStyle(0xffffff, 0.9);
      halo.fillCircle(x, 0, 28);
      const icon = this.add.image(x, -2, key).setDisplaySize(50, 50);
      const check = this.add.graphics();
      card.add([halo, icon, check]);
      this.recipeChecks.push(check);

      if (index < recipe.ingredients.length - 1) {
        const plus = this.add
          .text(x + 50, -2, '+', {
            fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#94a3b8',
          })
          .setOrigin(0.5);
        card.add(plus);
      }
    });

    const arrow = this.add
      .text(214, -2, '→', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#94a3b8',
      })
      .setOrigin(0.5);
    const dish = this.add.text(270, -4, recipe.emoji, { fontSize: '42px' }).setOrigin(0.5);
    card.add([arrow, dish]);
    this.recipeLayer = card;
  }

  private buildTray(): void {
    this.trayItems.forEach((item) => item.container.destroy());
    this.trayItems = [];

    const recipe = RECIPES[this.recipeIndex];
    const distractors = Phaser.Utils.Array.Shuffle(
      FOOD_POOL.filter((key) => !recipe.ingredients.includes(key)),
    ).slice(0, 3);
    const keys = Phaser.Utils.Array.Shuffle([...recipe.ingredients, ...distractors]);

    const tray = this.add.container(640, 612).setDepth(55);
    const g = this.add.graphics();
    drawToyPanel(g, -524, -64, 1048, 128, 28, PASTEL.cream);
    tray.add(g);

    keys.forEach((key, index) => {
      const item = this.add.container(640 + TRAY_SLOTS[index], 612).setDepth(70);
      const halo = this.add.graphics();
      halo.fillStyle(0xffffff, 0.9);
      halo.fillCircle(0, -14, 38);
      halo.lineStyle(3, RECIPES[this.recipeIndex].accent, 0.35);
      halo.strokeCircle(0, -14, 38);
      const image = this.add.image(0, -18, key).setDisplaySize(56, 56);
      const label = this.add
        .text(0, 34, FOOD_LABELS[key] ?? '', {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#475569',
        })
        .setOrigin(0.5);
      item.add([halo, image, label]);
      item.setSize(100, 110);
      item.setInteractive(
        new Phaser.Geom.Rectangle(-60, -65, 120, 130),
        Phaser.Geom.Rectangle.Contains,
      );
      this.input.setDraggable(item);
      this.trayItems.push({
        key,
        container: item,
        homeX: item.x,
        homeY: item.y,
        used: false,
      });
    });
  }

  private handleDragStart(
    _pointer: Phaser.Input.Pointer,
    gameObject: Phaser.GameObjects.GameObject,
  ): void {
    const item = this.trayItems.find((entry) => entry.container === gameObject);
    if (!item || item.used || this.cooking || this.resultOpen) {
      return;
    }
    AudioManager.sfx('pop');
    item.container.setDepth(200);
    item.container.setScale(1.08);
  }

  private handleDrag(
    _pointer: Phaser.Input.Pointer,
    gameObject: Phaser.GameObjects.GameObject,
    dragX: number,
    dragY: number,
  ): void {
    const item = this.trayItems.find((entry) => entry.container === gameObject);
    if (!item || item.used || this.cooking || this.resultOpen) {
      return;
    }
    item.container.setPosition(dragX, dragY);
  }

  private handleDragEnd(
    _pointer: Phaser.Input.Pointer,
    gameObject: Phaser.GameObjects.GameObject,
  ): void {
    const item = this.trayItems.find((entry) => entry.container === gameObject);
    if (!item || item.used || this.cooking || this.resultOpen) {
      return;
    }

    if (POT_DROP.contains(item.container.x, item.container.y) && this.pot.length < 6) {
      this.addToPot(item);
      return;
    }

    this.tweens.add({
      targets: item.container,
      x: item.homeX,
      y: item.homeY,
      scaleX: 1,
      scaleY: 1,
      duration: 220,
      ease: 'Back.easeOut',
      onComplete: () => item.container.setDepth(70),
    });
  }

  private addToPot(item: TrayItem): void {
    item.used = true;
    this.pot.push(item.key);
    AudioManager.sfx('pop');
    this.tweens.add({
      targets: item.container,
      x: 700,
      y: 420,
      scaleX: 0.4,
      scaleY: 0.4,
      alpha: 0.35,
      duration: 180,
      ease: 'Quad.easeIn',
      onComplete: () => item.container.setVisible(false),
    });

    const positions = [
      [-62, -66],
      [0, -66],
      [62, -66],
      [-32, -28],
      [32, -28],
      [0, 8],
    ];
    const [x, y] = positions[this.pot.length - 1];
    const icon = this.add.image(x, y, item.key).setDisplaySize(40, 40);
    this.potContents.add(icon);
    this.potIcons.push(icon);
    this.updateRecipeChecks();
    this.showSplash(700 + x, 420 + y);
  }

  private updateRecipeChecks(): void {
    const recipe = RECIPES[this.recipeIndex];
    this.recipeChecks.forEach((check, index) => {
      check.clear();
      if (!this.pot.includes(recipe.ingredients[index])) {
        return;
      }
      check.fillStyle(0x22c55e, 1);
      check.fillCircle(-128 + index * 102 + 18, 18, 9);
      check.lineStyle(3, 0xffffff, 1);
      check.lineBetween(-133 + index * 102 + 18, 18, -130 + index * 102 + 18, 21);
      check.lineBetween(-130 + index * 102 + 18, 21, -124 + index * 102 + 18, 14);
    });
  }

  private cook(): void {
    if (this.cooking || this.resultOpen || this.completed) {
      return;
    }
    if (this.pot.length === 0) {
      this.showHint('재료를 먼저 넣어요');
      AudioManager.sfx('reject');
      return;
    }

    this.cooking = true;
    this.stoveButton.setEnabled(false);
    this.stoveButton.setLabel('요리 중...');
    this.trayItems.forEach((item) => {
      if (!item.used) {
        item.container.disableInteractive();
      }
    });
    AudioManager.sfx('whoosh');
    this.fire.setAlpha(1);
    this.steam.setAlpha(0.9);
    this.tweens.add({
      targets: this.steam,
      y: -118,
      duration: 700,
      yoyo: true,
      repeat: 1,
      ease: 'Sine.easeOut',
    });
    this.tweens.add({
      targets: this.fire,
      alpha: 0.4,
      duration: 180,
      yoyo: true,
      repeat: 3,
    });
    this.tweens.add({
      targets: this.potContents,
      angle: 3,
      duration: 120,
      yoyo: true,
      repeat: 5,
      ease: 'Sine.easeInOut',
    });

    this.time.delayedCall(900, () => {
      const recipe = RECIPES[this.recipeIndex];
      const wanted = [...recipe.ingredients].sort().join('|');
      const actual = [...this.pot].sort().join('|');
      this.showResult(wanted === actual);
    });
  }

  private showResult(success: boolean): void {
    this.cooking = false;
    this.resultOpen = true;
    this.fire.setAlpha(0.25);
    this.steam.setAlpha(0);
    this.chef.setDepth(3100);
    this.chef.setMood(success ? 'happy' : 'sad');

    if (success) {
      AudioManager.sfx('happy');
      this.chef.cheer();
    } else {
      AudioManager.sfx('reject');
      this.chef.slump();
    }

    const layer = this.add.container(0, 0).setDepth(3000);
    const overlay = this.add
      .rectangle(640, 360, VIEW.width, VIEW.height, 0x3f4c63, 0.2)
      .setInteractive();
    layer.add(overlay);

    const panel = this.add.container(640, 340);
    const g = this.add.graphics();
    drawToyPanel(g, -300, -190, 600, 380, 34, PASTEL.cream);
    g.lineStyle(5, success ? 0x86efac : 0xfdba74, 0.55);
    g.strokeRoundedRect(-288, -178, 576, 356, 28);
    panel.add(g);

    const title = this.add
      .text(0, -140, success ? '맛있겠다!' : '이상한 맛이야...', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '34px',
        fontStyle: 'bold',
        color: success ? '#14532d' : '#9a3412',
      })
      .setOrigin(0.5);
    panel.add(title);

    if (success) {
      const recipe = RECIPES[this.recipeIndex];
      const dish = this.add.container(0, 8);
      this.drawDish(dish, recipe.id);
      panel.add(dish);
      const name = this.add
        .text(0, 112, recipe.label, {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
          color: '#7c2d12',
        })
        .setOrigin(0.5);
      panel.add(name);
      for (let index = 0; index < 3; index += 1) {
        const puff = this.add
          .ellipse(-50 + index * 50, -58, 26, 16, 0xffffff, 0.6)
          .setBlendMode(Phaser.BlendModes.ADD);
        panel.add(puff);
        this.tweens.add({
          targets: puff,
          y: -88,
          alpha: 0,
          duration: 900,
          delay: index * 140,
          repeat: -1,
          ease: 'Sine.easeOut',
        });
      }
      this.spawnStars(640, 350, 10);
    } else {
      const plate = this.add.graphics();
      plate.fillStyle(0xffffff, 1);
      plate.fillEllipse(0, 26, 300, 104);
      plate.fillStyle(0xe2edf7, 1);
      plate.fillEllipse(0, 20, 260, 76);
      panel.add(plate);
      const blob = this.add.graphics();
      blob.fillStyle(0xa855f7, 1);
      blob.fillCircle(0, 0, 68);
      blob.fillCircle(-52, 18, 34);
      blob.fillCircle(52, 14, 38);
      blob.fillStyle(0xffffff, 1);
      blob.fillCircle(-22, -10, 14);
      blob.fillCircle(22, -10, 14);
      blob.fillStyle(0x3b0764, 1);
      blob.fillCircle(-20, -8, 6);
      blob.fillCircle(24, -8, 6);
      blob.lineStyle(5, 0x3b0764, 1);
      blob.beginPath();
      blob.arc(0, 24, 24, Math.PI + 0.3, -0.3, false);
      blob.strokePath();
      blob.fillStyle(0x22c55e, 0.8);
      blob.fillCircle(-42, -34, 12);
      blob.fillCircle(38, 34, 10);
      panel.add(blob);
      const wobble = this.add
        .text(0, 96, '우웩~', {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '22px',
          fontStyle: 'bold',
          color: '#9a3412',
        })
        .setOrigin(0.5);
      panel.add(wobble);
    }

    const button = new Button(this, 640, 500, 220, 62, success ? '다음' : '다시 해볼까?', () => {
      if (success) {
        this.nextRecipe();
      } else {
        this.restartRecipe();
      }
    }, {
      fill: success ? 0xa9e3bd : 0xffd6a5,
      hoverFill: success ? 0xcdf2d8 : 0xffe8c7,
      textColor: success ? '#14532d' : '#7c2d12',
      fontSize: 24,
      strokeColor: success ? 0x6fae86 : 0xd9a15e,
      strokeWidth: 3,
      radius: 22,
    });
    layer.add(panel);
    layer.add(button);
    this.resultLayer = layer;
  }

  private nextRecipe(): void {
    const next = this.recipeIndex + 1;
    if (next >= RECIPES.length) {
      this.completed = true;
      this.scene.start(SCENE_KEYS.RESULT, {
        gameId: 'cooking',
        title: '요리 놀이',
        message: '세 가지 요리를 모두 만들었어요!',
        emoji: '🍳',
        accent: 0xf97316,
      });
      return;
    }
    this.startRecipe(next);
  }

  private restartRecipe(): void {
    this.resultLayer?.destroy(true);
    this.resultLayer = null;
    this.resultOpen = false;
    this.startRecipe(this.recipeIndex);
  }

  private showHint(text: string): void {
    const bubble = this.add.container(700, 286).setDepth(3200);
    const label = this.add
      .text(0, 0, text, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#7c2d12',
      })
      .setOrigin(0.5);
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.96);
    g.fillRoundedRect(-label.width / 2 - 18, -24, label.width + 36, 48, 18);
    g.lineStyle(3, 0xfb923c, 0.8);
    g.strokeRoundedRect(-label.width / 2 - 18, -24, label.width + 36, 48, 18);
    bubble.add([g, label]);
    bubble.setAlpha(0).setScale(0.85);
    this.tweens.add({
      targets: bubble,
      alpha: 1,
      scaleX: 1,
      scaleY: 1,
      duration: 160,
      ease: 'Back.easeOut',
    });
    this.tweens.add({
      targets: bubble,
      alpha: 0,
      y: 266,
      delay: 900,
      duration: 300,
      onComplete: () => bubble.destroy(),
    });
  }

  private showSplash(x: number, y: number): void {
    for (let index = 0; index < 5; index += 1) {
      const drop = this.add
        .circle(x, y, Phaser.Math.Between(3, 7), 0xfbbf24, 0.8)
        .setDepth(220);
      this.tweens.add({
        targets: drop,
        x: x + Phaser.Math.Between(-36, 36),
        y: y - Phaser.Math.Between(18, 48),
        alpha: 0,
        duration: Phaser.Math.Between(260, 480),
        onComplete: () => drop.destroy(),
      });
    }
  }

  private drawDish(container: Phaser.GameObjects.Container, id: string): void {
    const g = this.add.graphics();

    // Plate.
    g.fillStyle(0xffffff, 1);
    g.fillEllipse(0, 46, 326, 112);
    g.fillStyle(0xe2edf7, 1);
    g.fillEllipse(0, 42, 286, 88);
    g.fillStyle(0xffffff, 0.55);
    g.fillEllipse(0, 36, 250, 64);

    if (id === 'soup') {
      g.fillStyle(0xdbeafe, 1);
      g.fillEllipse(0, 14, 238, 106);
      g.fillStyle(0xffffff, 1);
      g.fillEllipse(0, 8, 246, 96);
      g.fillStyle(0xef4444, 1);
      g.fillEllipse(0, 8, 214, 72);
      g.fillStyle(0xf97316, 1);
      g.fillEllipse(0, 4, 192, 54);
      g.lineStyle(5, 0xfff1d6, 0.9);
      g.beginPath();
      g.arc(0, 4, 64, Math.PI + 0.4, 2 * Math.PI - 0.5);
      g.strokePath();
      g.fillStyle(0x22c55e, 1);
      g.fillEllipse(-54, -18, 30, 16);
      g.fillEllipse(42, 18, 26, 14);
      g.fillStyle(0xffd166, 1);
      g.fillRoundedRect(-16, 22, 16, 16, 4);
      g.fillRoundedRect(24, 26, 14, 14, 4);
      g.fillStyle(0xffffff, 0.75);
      g.fillEllipse(-66, -4, 40, 12);
      // Spoon.
      g.lineStyle(9, 0xcbd5e1, 1);
      g.lineBetween(128, -14, 104, 78);
      g.fillStyle(0xcbd5e1, 1);
      g.fillEllipse(132, -22, 34, 24);
    } else if (id === 'salad') {
      g.fillStyle(0xffffff, 1);
      g.fillEllipse(0, 16, 242, 108);
      g.fillStyle(0x6fcf8b, 1);
      g.fillEllipse(0, 2, 210, 70);
      g.fillStyle(0x4ade80, 1);
      for (let index = 0; index < 7; index += 1) {
        const x = -78 + index * 26;
        g.fillEllipse(x, -18 + (index % 2) * 12, 32, 20);
      }
      const fruit: Array<[number, number, number]> = [
        [-56, -6, 0xef4444],
        [-18, -24, 0xfacc15],
        [22, -8, 0xa855f7],
        [58, -18, 0xfb923c],
        [-6, 16, 0xef4444],
        [48, 22, 0xf472b6],
      ];
      fruit.forEach(([x, y, color]) => {
        g.fillStyle(color, 1);
        g.fillCircle(x, y, 15);
        g.fillStyle(0xffffff, 0.35);
        g.fillCircle(x - 4, y - 5, 5);
      });
      // Fork.
      g.lineStyle(8, 0x94a3b8, 1);
      g.lineBetween(-132, -44, -132, 84);
      g.lineBetween(-142, -58, -142, -20);
      g.lineBetween(-132, -58, -132, -20);
      g.lineBetween(-122, -58, -122, -20);
    } else {
      // Fish sandwich: bread, lettuce, tomato and fish layers.
      g.fillStyle(0xe0a52e, 1);
      g.fillRoundedRect(-112, 12, 224, 34, 14);
      g.fillStyle(0xf5c242, 1);
      g.fillRoundedRect(-118, -26, 236, 38, 16);
      g.fillStyle(0x6fcf8b, 1);
      g.fillRoundedRect(-104, 4, 208, 14, 7);
      g.fillStyle(0xef4444, 1);
      g.fillCircle(-58, 14, 16);
      g.fillCircle(0, 10, 16);
      g.fillCircle(58, 14, 16);
      g.fillStyle(0xffd166, 1);
      g.fillRoundedRect(-92, 18, 184, 12, 6);
      g.fillStyle(0x8fb8d8, 1);
      g.fillRoundedRect(-82, -4, 164, 18, 9);
      g.fillStyle(0xffffff, 0.45);
      g.fillRoundedRect(-100, -20, 196, 8, 4);
      g.lineStyle(5, 0x7c3f2c, 1);
      g.lineBetween(0, -26, 0, -76);
      g.fillStyle(0xef6a5b, 1);
      g.fillTriangle(0, -76, 38, -64, 0, -52);
    }

    // Herbs and sparkle.
    g.fillStyle(0x22c55e, 0.9);
    g.fillEllipse(78, -34, 22, 10);
    g.fillEllipse(-86, -34, 18, 9);
    container.add(g);
  }

  private spawnStars(x: number, y: number, count: number): void {
    const colors = [0xfacc15, 0xfb7185, 0x38bdf8, 0x86efac, 0xa855f7];
    for (let index = 0; index < count; index += 1) {
      const star = this.add
        .image(x, y, 'star')
        .setTint(colors[index % colors.length])
        .setDepth(3200)
        .setScale(Phaser.Math.FloatBetween(0.5, 1.1));
      this.tweens.add({
        targets: star,
        x: x + Phaser.Math.Between(-220, 220),
        y: y + Phaser.Math.Between(-160, 120),
        angle: Phaser.Math.Between(-180, 180),
        alpha: 0,
        duration: Phaser.Math.Between(500, 900),
        ease: 'Quad.easeOut',
        onComplete: () => star.destroy(),
      });
    }
  }
}
