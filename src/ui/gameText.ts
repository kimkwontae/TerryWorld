import Phaser from 'phaser';
import { LANGUAGE_CHANGED, translate } from '../i18n/language';
import { FONT } from './theme';

type Style = Phaser.Types.GameObjects.Text.TextStyle;

// Text is rasterized into a texture. Supersample the glyphs and use linear
// filtering even on tablets where the rest of the scene uses nearest sampling.
class GameText extends Phaser.GameObjects.Text {
  private source = '';
  private maxLabelWidth?: number;

  constructor(scene: Phaser.Scene, x: number, y: number, text: string, style: Style) {
    super(scene, x, y, '', { fontFamily: FONT, ...style, resolution: 2 });
    this.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.setText(text);
    const events = scene.game.events;
    const refresh = () => this.setText(this.source);
    events.on(LANGUAGE_CHANGED, refresh);
    this.once(Phaser.GameObjects.Events.DESTROY, () => events.off(LANGUAGE_CHANGED, refresh));
  }

  override setText(value: string | string[]): this {
    this.source = Array.isArray(value) ? value.join('\n') : value;
    super.setText(translate(this.source));
    if (this.maxLabelWidth) this.fitTo(this.maxLabelWidth);
    return this;
  }

  fitTo(width: number): this {
    this.maxLabelWidth = width;
    return this.setScale(Math.min(1, width / Math.max(1, this.width)));
  }
}

export function gameText(scene: Phaser.Scene, x: number, y: number, text: string, style: Style) {
  return scene.add.existing(new GameText(scene, x, y, text, style));
}
