import Phaser from 'phaser';
import { BaseGameScene } from '../BaseGameScene';
import { SCENE_KEYS } from '../../game/events';
import { applyViewportCamera, VIEW } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { AudioManager } from '../../systems/AudioManager';
import { ScenePointerGesture } from '../../systems/ScenePointerGesture';
import { PASTEL, drawSoftShadow } from '../../ui/isometric';
import { drawToyPanel } from '../../ui/toyPanel';
import { Button } from '../../ui/Button';
import { drawDish } from './dishArt';
import { MomChef } from './entities/MomChef';
import { FOOD_LABELS, RECIPES, type Ingredient } from './recipes';

const FOOD_POOL = Object.keys(FOOD_LABELS) as Ingredient[];
const FIRST_INGREDIENT_X = -110;
const INGREDIENT_SPACING = 120;
const TRAY_Y = 604;
const POT_X = 700;
const POT_Y = 420;
const POT_DROP = new Phaser.Geom.Rectangle(548, 300, 304, 234);
const TAP_SLOP = 48;
const POT_SLOTS = [[-62, -66], [0, -66], [62, -66], [-32, -28], [32, -28], [0, 8]];

export class CookingScene extends BaseGameScene {
  private recipeIndex = 0;
  private pot: Ingredient[] = [];
  private gesture!: ScenePointerGesture;
  private trayLayer: Phaser.GameObjects.Container | null = null;
  private potHighlight!: Phaser.GameObjects.Ellipse;
  private recipeLayer: Phaser.GameObjects.Container | null = null;
  private recipeChecks: Phaser.GameObjects.Graphics[] = [];
  private potContents!: Phaser.GameObjects.Container;
  private chef!: MomChef;
  private stoveButton!: Button;
  private fire!: Phaser.GameObjects.Graphics;
  private steam!: Phaser.GameObjects.Container;
  private resultLayer: Phaser.GameObjects.Container | null = null;
  private phase: 'ingredients' | 'cooking' | 'result' | 'complete' = 'ingredients';

  constructor() {
    super('CookingScene');
  }

  create(): void {
    AudioManager.playMusic('farm');
    applyViewportCamera(this);
    setBackdrop(this, 0xffe9d8, 0xfff8ee);

    this.trayLayer = null;
    this.recipeLayer = null;
    this.resultLayer = null;
    this.gesture = new ScenePointerGesture(this);

    this.drawKitchen();
    this.setupCommonUi('요리 놀이');

    this.add
      .text(640, 112, '재료를 톡 누르거나 냄비로 끌어다 놓아요', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#7c2d12',
        stroke: '#ffffff',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(150);

    this.createPot();
    this.chef = new MomChef(this, 1090, 392).setDepth(80);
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
    const pot = this.add.container(POT_X, POT_Y).setDepth(90);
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

    this.potHighlight = this.add.ellipse(0, -45, 231, 47)
      .setStrokeStyle(5, 0xffde83)
      .setVisible(false);
    pot.add([g, this.fire, this.potContents, this.potHighlight, this.steam]);
  }

  private startRecipe(index: number): void {
    this.recipeIndex = index;
    this.pot = [];
    this.potContents.removeAll(true);
    this.resultLayer?.destroy(true);
    this.resultLayer = null;
    this.phase = 'ingredients';
    this.chef.setMood('idle');
    this.chef.setDepth(80);
    this.chef.resetPose();
    this.stoveButton.setEnabled(true);
    this.stoveButton.setLabel('🔥 불 켜기');
    this.fire.setAlpha(0.25);
    this.steam.setAlpha(0);

    this.buildRecipeCard();
    this.buildTray();
  }

  private buildRecipeCard(): void {
    this.recipeLayer?.destroy(true);
    this.recipeChecks = [];
    const recipe = RECIPES[this.recipeIndex];
    const card = this.add.container(640, 202).setDepth(60);
    const g = this.add.graphics();
    drawToyPanel(g, -380, -66, 760, 132, 26, PASTEL.cream);
    g.lineStyle(4, recipe.accent, 0.5);
    g.strokeRoundedRect(-370, -56, 740, 112, 20);

    const progress = this.add
      .text(-346, -42, `레시피 ${this.recipeIndex + 1}/${RECIPES.length}`, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#14507a',
      })
      .setOrigin(0, 0.5);
    const name = this.add
      .text(-346, 8, recipe.label, {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#7c2d12',
        wordWrap: { width: 170 },
      })
      .setOrigin(0, 0.5);

    card.add([g, progress, name]);

    recipe.ingredients.forEach((key, index) => {
      const x = FIRST_INGREDIENT_X + index * INGREDIENT_SPACING;
      const halo = this.add.graphics();
      halo.fillStyle(0xffffff, 0.9);
      halo.fillCircle(x, 0, 36);
      const icon = this.add.image(x, -2, key).setDisplaySize(66, 66);
      const check = this.add.graphics();
      card.add([halo, icon, check]);
      this.recipeChecks.push(check);

      if (index < recipe.ingredients.length - 1) {
        const plus = this.add
          .text(x + 60, -2, '+', {
            fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
            fontSize: '26px',
            fontStyle: 'bold',
            color: '#94a3b8',
          })
          .setOrigin(0.5);
        card.add(plus);
      }
    });

    const arrow = this.add
      .text(228, -2, '→', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#94a3b8',
      })
      .setOrigin(0.5);
    const dish = this.add.graphics().setPosition(310, -2).setScale(0.36);
    drawDish(dish, recipe.id);
    card.add([arrow, dish]);
    this.recipeLayer = card;
  }

  private buildTray(): void {
    this.trayLayer?.destroy(true);

    const recipe = RECIPES[this.recipeIndex];
    const distractors = Phaser.Utils.Array.Shuffle(
      FOOD_POOL.filter((key) => !recipe.ingredients.includes(key)),
    ).slice(0, 3);
    const keys = Phaser.Utils.Array.Shuffle([...recipe.ingredients, ...distractors]);

    const tray = this.add.container(640, TRAY_Y).setDepth(55);
    const g = this.add.graphics();
    drawToyPanel(g, -524, -64, 1048, 128, 28, PASTEL.cream);
    tray.add(g);

    keys.forEach((key, index) => {
      const x = (index - (keys.length - 1) / 2) * 168;
      const card = this.add.graphics();
      card.fillStyle(0xffffff, 0.9);
      card.fillRoundedRect(x - 72, -54, 144, 108, 22);
      card.lineStyle(2, recipe.accent, 0.24);
      card.strokeRoundedRect(x - 72, -54, 144, 108, 22);
      const tile = this.add.rectangle(x, 0, 144, 108, 0xffffff, 0).setInteractive();
      const image = this.add.image(x, -10, key).setDisplaySize(72, 72);
      const label = this.add
        .text(x, 36, FOOD_LABELS[key], {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#475569',
        })
        .setOrigin(0.5);
      tray.add([card, tile, image, label]);
      tile.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        this.pickIngredient(pointer, key, tile, image, label);
      });
    });
    this.trayLayer = tray;
  }

  private pickIngredient(
    pointer: Phaser.Input.Pointer,
    key: Ingredient,
    tile: Phaser.GameObjects.Rectangle,
    image: Phaser.GameObjects.Image,
    label: Phaser.GameObjects.Text,
  ): void {
    if (this.phase !== 'ingredients' || this.gesture.active) {
      return;
    }

    const start = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const preview = this.add.image(640 + image.x, TRAY_Y + image.y, key)
      .setDisplaySize(76, 76)
      .setDepth(200);
    let dragged = false;
    const cancel = (): void => {
      preview.destroy();
      image.setVisible(true);
      this.potHighlight.setVisible(false);
    };
    const began = this.gesture.begin(pointer, {
      move: (point) => {
        if (!dragged && Phaser.Math.Distance.BetweenPoints(start, point) <= TAP_SLOP) {
          return;
        }
        dragged = true;
        preview.setPosition(point.x, point.y);
        this.potHighlight.setVisible(POT_DROP.contains(point.x, point.y));
      },
      release: (point) => {
        this.potHighlight.setVisible(false);
        const tapped = !dragged && Phaser.Math.Distance.BetweenPoints(start, point) <= TAP_SLOP;
        if (!tapped && !POT_DROP.contains(point.x, point.y)) {
          cancel();
          return;
        }
        tile.disableInteractive();
        label.setAlpha(0.42);
        this.addToPot(key, preview);
      },
      cancel,
    });
    if (began) {
      image.setVisible(false);
      AudioManager.sfx('pop');
    } else {
      preview.destroy();
    }
  }

  private addToPot(key: Ingredient, preview: Phaser.GameObjects.Image): void {
    this.pot.push(key);
    const [x, y] = POT_SLOTS[this.pot.length - 1];
    const icon = this.add.image(x, y, key).setDisplaySize(40, 40).setAlpha(0);
    this.potContents.add(icon);
    this.updateRecipeChecks();
    this.tweens.add({
      targets: preview,
      x: POT_X + x,
      y: POT_Y + y,
      scale: preview.scale * 0.55,
      duration: 180,
      ease: 'Quad.easeIn',
      onComplete: () => {
        preview.destroy();
        icon.setAlpha(1);
        this.showSplash(POT_X + x, POT_Y + y);
      },
    });
  }

  private updateRecipeChecks(): void {
    const recipe = RECIPES[this.recipeIndex];
    this.recipeChecks.forEach((check, index) => {
      check.clear();
      if (!this.pot.includes(recipe.ingredients[index])) {
        return;
      }
      const x = FIRST_INGREDIENT_X + index * INGREDIENT_SPACING + 24;
      check.fillStyle(0x22c55e, 1);
      check.fillCircle(x, 24, 10);
      check.lineStyle(3, 0xffffff, 1);
      check.lineBetween(x - 6, 24, x - 2, 28);
      check.lineBetween(x - 2, 28, x + 5, 20);
    });
  }

  private cook(): void {
    if (this.phase !== 'ingredients' || this.gesture.active) {
      return;
    }
    if (this.pot.length === 0) {
      this.showHint('재료를 먼저 넣어요');
      AudioManager.sfx('reject');
      return;
    }

    this.phase = 'cooking';
    this.stoveButton.setEnabled(false);
    this.stoveButton.setLabel('요리 중...');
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
      const { ingredients } = RECIPES[this.recipeIndex];
      const matchesRecipe = this.pot.length === ingredients.length &&
        ingredients.every((key) => this.pot.includes(key));
      this.showResult(matchesRecipe);
    });
  }

  private showResult(success: boolean): void {
    this.phase = 'result';
    this.tweens.killTweensOf([this.fire, this.steam, this.potContents]);
    this.fire.setAlpha(0.25);
    this.steam.setAlpha(0).setY(-76);
    this.potContents.setAngle(0);
    this.chef.setDepth(950);
    this.chef.setMood(success ? 'happy' : 'sad');

    if (success) {
      AudioManager.sfx('happy');
      this.chef.cheer();
    } else {
      AudioManager.sfx('reject');
      this.chef.slump();
    }

    const layer = this.add.container(0, 0).setDepth(900);
    const overlay = this.add
      .rectangle(640, 360, VIEW.width, VIEW.height, 0x3f4c63, 0.2)
      .setInteractive();
    layer.add(overlay);

    const panel = this.add.container(640, 330);
    const g = this.add.graphics();
    drawToyPanel(g, -300, -200, 600, 400, 34, PASTEL.cream);
    g.lineStyle(5, success ? 0x86efac : 0xfdba74, 0.55);
    g.strokeRoundedRect(-288, -188, 576, 376, 28);
    panel.add(g);

    const title = this.add
      .text(0, -150, success ? '맛있겠다!' : '이상한 맛이야...', {
        fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
        fontSize: '34px',
        fontStyle: 'bold',
        color: success ? '#14532d' : '#9a3412',
      })
      .setOrigin(0.5);
    panel.add(title);

    if (success) {
      const recipe = RECIPES[this.recipeIndex];
      const dish = this.add.graphics().setY(-20);
      drawDish(dish, recipe.id);
      panel.add(dish);
      const name = this.add
        .text(0, 100, recipe.label, {
          fontFamily: 'system-ui, -apple-system, "Noto Sans KR", sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
          color: '#7c2d12',
        })
        .setOrigin(0.5);
      panel.add(name);
      if (!recipe.cold) {
        this.addDishSteam(panel);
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

    const successLabel = this.recipeIndex === RECIPES.length - 1 ? '완성!' : '다음 요리';
    const button = new Button(this, 640, 482, 220, 62, success ? successLabel : '다시 해볼까?', () => {
      if (success) {
        this.nextRecipe();
      } else {
        this.startRecipe(this.recipeIndex);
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
      this.phase = 'complete';
      this.scene.start(SCENE_KEYS.RESULT, {
        gameId: 'cooking',
        title: '요리 놀이',
        message: `${RECIPES.length}가지 요리를 모두 만들었어요!`,
        emoji: '🍳',
        accent: 0xf97316,
      });
      return;
    }
    this.startRecipe(next);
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

  private addDishSteam(panel: Phaser.GameObjects.Container): void {
    for (let index = 0; index < 3; index += 1) {
      const puff = this.add.ellipse(-50 + index * 50, -52, 26, 16, 0xffffff).setAlpha(0);
      panel.add(puff);
      const tween = this.tweens.add({
        targets: puff,
        y: { from: -52, to: -94 },
        alpha: { from: 0.75, to: 0 },
        duration: 1000,
        delay: index * 140,
        repeat: 1,
        ease: 'Sine.easeOut',
      });
      puff.once(Phaser.GameObjects.Events.DESTROY, () => tween.stop());
    }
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
