import { Voice } from '../../systems/Voice';
import { stageGameReward } from '../../systems/RewardManager';
import { gameText } from '../../ui/gameText';
import { UI, FONT } from '../../ui/theme';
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
import { TOUCH_SLOP } from '../../systems/touch';
import { SaveManager } from '../../systems/SaveManager';
import { firstStickerCount } from '../../game/firstSticker';
import { IdleAssistant, playFingerDemo } from '../../systems/IdleAssistant';
import { MomChef } from './entities/MomChef';
import { FOOD_LABELS, RECIPES, type Ingredient } from './recipes';

const FOOD_POOL = Object.keys(FOOD_LABELS) as Ingredient[];
const FIRST_INGREDIENT_X = -110;
const INGREDIENT_SPACING = 120;
const TRAY_Y = 604;
const POT_X = 700;
const POT_Y = 420;
const POT_DROP = new Phaser.Geom.Rectangle(548, 300, 304, 234);
const POT_SLOTS = [[-62, -66], [0, -66], [62, -66], [-32, -28], [32, -28], [0, 8]];

export class CookingScene extends BaseGameScene {
  protected readonly toySet = 'scene-cooking';

  private recipeIndex = 0;
  private recipeOrder = RECIPES;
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
  private goalCount = RECIPES.length;
  private trayTiles = new Map<
    Ingredient,
    {
      tile: Phaser.GameObjects.Rectangle;
      image: Phaser.GameObjects.Image;
      label: Phaser.GameObjects.Text;
    }
  >();
  private assistant?: IdleAssistant;

  constructor() {
    super('CookingScene');
  }

  create(data: { shoppingRecipe?: number }): void {
    AudioManager.playMusic('farm');
    applyViewportCamera(this);
    setBackdrop(this, 0xffe9d8, 0xfff8ee);

    this.trayLayer = null;
    this.recipeLayer = null;
    this.resultLayer = null;
    this.trayTiles.clear();
    this.goalCount = firstStickerCount(
      'cooking',
      RECIPES.length,
      SaveManager.hasSticker('sticker-cooking'),
    );
    this.gesture = new ScenePointerGesture(this);

    this.setupCommonUi('요리교실');
    Voice.speakId('start-cooking');

    gameText(this, 640, 134, '재료를 톡 누르거나 냄비로 끌어다 놓아요\n냄비 속 재료를 톡 누르면 뺄 수 있어요', {
        fontFamily: FONT,
        fontSize: UI.note,
        color: '#7c2d12',
        stroke: '#ffffff',
        strokeThickness: 6,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(150);

    this.createPot();
    this.chef = new MomChef(this, 1090, 392).setDepth(80);
    this.stoveButton = new Button(this, 930, 496, 216, 64, '불 켜기', () => {
      this.cook();
    }, {
      icon: 'flame',
      fill: 0xffb36b,
      hoverFill: 0xffd0a0,
      textColor: '#7c2d12',
      fontSize: UI.tool,
      strokeColor: 0xf59e0b,
      strokeWidth: 3,
      radius: 22,
    }).setDepth(120);

    // A shopping trip starts with its matching dish, then continues through
    // the rest in order. Consume the handoff so a normal visit starts fresh.
    const first = data?.shoppingRecipe ?? 0;
    if (data) delete data.shoppingRecipe;
    this.recipeOrder = [...RECIPES.slice(first), ...RECIPES.slice(0, first)];
    this.startRecipe(0);
    this.assistant = new IdleAssistant(this, {
      nudge: () => this.gentleNudge(),
      demo: () => this.fingerDemo(),
    });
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

    const body = this.add.image(0, 8, 'pot').setDisplaySize(300, 206);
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
    pot.add([g, this.fire, body, this.potContents, this.potHighlight, this.steam]);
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
    this.stoveButton.setLabel('불 켜기');
    this.fire.setAlpha(0.25);
    this.steam.setAlpha(0);

    this.buildRecipeCard();
    this.buildTray();
    this.assistant?.reset();
  }

  private buildRecipeCard(): void {
    this.recipeLayer?.destroy(true);
    this.recipeChecks = [];
    const recipe = this.recipeOrder[this.recipeIndex];
    const card = this.add.container(640, 236).setDepth(60);
    const g = this.add.graphics();
    drawToyPanel(g, -380, -66, 760, 132, 26, PASTEL.cream);
    g.lineStyle(4, recipe.accent, 0.5);
    g.strokeRoundedRect(-370, -56, 740, 112, 20);

    const progress = gameText(this, -346, -42, `레시피 ${this.recipeIndex + 1}/${this.goalCount}`, {
        fontFamily: FONT,
        fontSize: UI.note,
        color: '#14507a',
      })
      .setOrigin(0, 0.5);
    const name = gameText(this, -346, 8, recipe.label, {
        fontFamily: FONT,
        fontSize: UI.note,
        color: '#7c2d12',
        wordWrap: { width: 170 },
      })
      .setOrigin(0, 0.5);

    name.fitTo(180, 60);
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
        const plus = gameText(this, x + 60, -2, '+', {
            fontFamily: FONT,
            fontSize: '26px',
            color: '#94a3b8',
          })
          .setOrigin(0.5);
        card.add(plus);
      }
    });

    const arrow = gameText(this, 228, -2, '→', {
        fontFamily: FONT,
        fontSize: '28px',
        color: '#94a3b8',
      })
      .setOrigin(0.5);
    const dish = this.add.image(310, -2, `dish-${recipe.id}`).setDisplaySize(96, 96);
    card.add([arrow, dish]);
    this.recipeLayer = card;
  }

  private buildTray(): void {
    this.trayLayer?.destroy(true);
    this.trayTiles.clear();

    const recipe = this.recipeOrder[this.recipeIndex];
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
      const label = gameText(this, x, 36, FOOD_LABELS[key], {
          fontFamily: FONT,
          fontSize: UI.note,
          color: '#475569',
        })
        .setOrigin(0.5).fitTo(134, 28);
      tray.add([card, tile, image, label]);
      this.trayTiles.set(key, { tile, image, label });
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
        if (!dragged && Phaser.Math.Distance.BetweenPoints(start, point) <= TOUCH_SLOP) {
          return;
        }
        dragged = true;
        preview.setPosition(point.x, point.y);
        this.potHighlight.setVisible(POT_DROP.contains(point.x, point.y));
      },
      release: (point) => {
        this.potHighlight.setVisible(false);
        const tapped = !dragged && Phaser.Math.Distance.BetweenPoints(start, point) <= TOUCH_SLOP;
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
    AudioManager.sfx('pot');
    this.pot.push(key);
    const [x, y] = POT_SLOTS[this.pot.length - 1];
    const icon = this.add.image(x, y, key).setDisplaySize(40, 40).setAlpha(0);
    this.potContents.add(icon);
    this.updateRecipeChecks();
    if (this.matchesRecipe()) Voice.speak('이제 불 켜기 버튼을 눌러 봐.');
    this.tweens.add({
      targets: preview,
      x: POT_X + x,
      y: POT_Y + y,
      scale: preview.scale * 0.55,
      duration: 180,
      ease: 'Quad.easeIn',
      onComplete: () => {
        preview.destroy();
        icon.setAlpha(1).setInteractive({ useHandCursor: true });
        icon.on('pointerdown', () => this.removeFromPot(key, icon));
        this.showSplash(POT_X + x, POT_Y + y);
      },
    });
  }

  private removeFromPot(key: Ingredient, icon: Phaser.GameObjects.Image): void {
    if (this.phase !== 'ingredients' || this.gesture.active) {
      return;
    }
    const index = this.pot.indexOf(key);
    if (index < 0) {
      return;
    }
    this.pot.splice(index, 1);
    icon.destroy();
    this.potContents.list.forEach((child, i) => {
      const [x, y] = POT_SLOTS[i];
      (child as Phaser.GameObjects.Image).setPosition(x, y);
    });
    const tile = this.trayTiles.get(key);
    if (tile) {
      tile.tile.setInteractive();
      tile.image.setVisible(true);
      tile.label.setAlpha(1);
    }
    this.updateRecipeChecks();
    AudioManager.sfx('dish');
    Voice.feedback(FOOD_LABELS[key]);
    if (this.matchesRecipe()) Voice.follow('이제 불 켜기 버튼을 눌러 봐.');
    else Voice.followId('start-cooking');
  }

  private nextNeededIngredient(): Ingredient | undefined {
    const recipe = this.recipeOrder[this.recipeIndex];
    return recipe.ingredients.find((key) => !this.pot.includes(key));
  }

  private gentleNudge(): void {
    if (this.phase !== 'ingredients' || this.gesture.active) return;
    const key = this.nextNeededIngredient();
    const tile = key ? this.trayTiles.get(key) : undefined;
    if (tile) {
      this.tweens.killTweensOf(tile.image);
      this.tweens.add({
        targets: tile.image,
        scaleX: tile.image.scaleX * 1.14,
        scaleY: tile.image.scaleY * 1.14,
        duration: 240,
        yoyo: true,
        repeat: 2,
        ease: 'Sine.inOut',
      });
    }
  }

  private fingerDemo(): void {
    if (this.phase !== 'ingredients' || this.gesture.active) return;
    const key = this.nextNeededIngredient();
    const tile = key ? this.trayTiles.get(key) : undefined;
    if (!tile) return;
    playFingerDemo(
      this,
      { x: 640 + tile.image.x, y: TRAY_Y + tile.image.y },
      { x: POT_X, y: POT_Y - 24 },
    );
  }

  private updateRecipeChecks(): void {
    const recipe = this.recipeOrder[this.recipeIndex];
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

  private matchesRecipe(): boolean {
    const { ingredients } = this.recipeOrder[this.recipeIndex];
    return this.pot.length === ingredients.length && ingredients.every(key => this.pot.includes(key));
  }

  private cook(): void {
    if (this.phase !== 'ingredients' || this.gesture.active) {
      return;
    }
    if (this.pot.length === 0) {
      this.showHint('재료를 먼저 넣어요');
      Voice.speakId('start-cooking');
      AudioManager.sfx('reject');
      return;
    }

    this.phase = 'cooking';
    Voice.stop();
    this.stoveButton.setEnabled(false);
    this.stoveButton.setLabel('요리 중…');
    AudioManager.sfx('sizzle');
    this.fire.setAlpha(1);
    this.time.delayedCall(550, () => AudioManager.sfx('boil'));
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
      this.showResult(this.matchesRecipe());
    });
  }

  private showResult(success: boolean): void {
    if (success && this.recipeIndex + 1 === this.goalCount) stageGameReward('cooking');
    this.phase = 'result';
    if (!success) Voice.speak('어떤 재료가 필요한지 다시 볼까?');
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

    const layer = this.add.container(0, 0).setDepth(1500);
    const overlay = this.add
      .rectangle(640, 360, VIEW.width, VIEW.height, 0x3f4c63, 0.2)
      .setInteractive();
    layer.add(overlay);

    const panel = this.add.container(640, 348);
    const g = this.add.graphics();
    drawToyPanel(g, -340, -248, 680, 496, 36, PASTEL.cream);
    g.lineStyle(5, success ? 0x86efac : 0xfdba74, 0.55);
    g.strokeRoundedRect(-328, -236, 656, 472, 28);
    panel.add(g);

    const title = gameText(this, 0, -188, success ? '맛있겠다!' : '맛이 조금 이상해요.', {
        fontFamily: FONT,
        fontSize: UI.title,
        color: success ? '#14532d' : '#9a3412',
      })
      .setOrigin(0.5);
    title.fitTo(600);
    panel.add(title);

    if (success) {
      const recipe = this.recipeOrder[this.recipeIndex];
      const dish = this.add.image(0, -36, `dish-${recipe.id}`).setDisplaySize(224, 224);
      panel.add(dish);
      const name = gameText(this, 0, 91, recipe.label, {
          fontFamily: FONT,
          fontSize: UI.body,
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
      const wobble = gameText(this, 0, 96, '다시 해 봐요!', {
          fontFamily: FONT,
          fontSize: '22px',
          color: '#9a3412',
        })
        .setOrigin(0.5);
      panel.add(wobble);
    }

    const successLabel = this.recipeIndex === this.goalCount - 1 ? '완성!' : '다음 요리';
    const button = new Button(this, 640, 521, UI.actionWidth, UI.actionHeight, success ? successLabel : '다시 해 볼까?', () => {
      if (success) {
        this.nextRecipe();
      } else {
        this.startRecipe(this.recipeIndex);
      }
    }, {
      fill: success ? 0xa9e3bd : 0xffd6a5,
      hoverFill: success ? 0xcdf2d8 : 0xffe8c7,
      textColor: success ? '#14532d' : '#7c2d12',
      fontSize: UI.action,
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
    if (next >= this.goalCount) {
      this.phase = 'complete';
      Voice.keepForSceneChange();
      this.scene.start(SCENE_KEYS.RESULT, {
        gameId: 'cooking',
        title: '요리교실',
        message:
          this.goalCount === 1
            ? '요리를 완성했어요!'
            : `${this.goalCount}가지 요리를 모두 만들었어요!`,
        emoji: '🍳',
        accent: 0xf97316,
      });
      return;
    }
    this.startRecipe(next);
  }

  private showHint(text: string): void {
    const bubble = this.add.container(700, 286).setDepth(3200);
    const label = gameText(this, 0, 0, text, {
        fontFamily: FONT,
        fontSize: '19px',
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
      const size = Phaser.Math.Between(18, 40);
      const star = this.add
        .image(x, y, 'star')
        .setTint(colors[index % colors.length])
        .setDepth(3200)
        .setDisplaySize(size, size);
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
