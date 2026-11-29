import Phaser from 'phaser';

/**
 * Shared palette for the 3D toy / isometric look.
 * Everything is deliberately soft and pastel so the dark text and the
 * saturated character sprites stay readable.
 */
export const PASTEL = {
  skyTop: 0xcbe9ff,
  skyBottom: 0xfff2e6,
  skyWarm: 0xffe9d8,
  grassA: 0xb9e8c9,
  grassB: 0xd0f2da,
  grassC: 0xa9dfbf,
  grassPathA: 0xffe8c2,
  grassPathB: 0xfff3dc,
  sideLight: 0x93cfa9,
  sideDark: 0x7fbe99,
  cream: 0xfff8ee,
  creamDeep: 0xf6e6cf,
  peach: 0xffd8c8,
  lilac: 0xd9ccff,
  mint: 0xb8ecd9,
  skyBlue: 0xa9dcff,
  butter: 0xffe6a3,
  rose: 0xffc9d6,
  brown: 0xc79b72,
  brownDark: 0xa97c56,
  ink: 0x3f4c63,
  shadow: 0x50617d,
} as const;

export interface IsoPoint {
  x: number;
  y: number;
}

export interface IsoGroundOptions {
  originX: number;
  originY: number;
  cols: number;
  rows: number;
  tileW: number;
  tileH: number;
  topColors?: [number, number];
  sideLight?: number;
  sideDark?: number;
  thickness?: number;
  shadowAlpha?: number;
  colorAt?: (col: number, row: number) => number | null;
}

export function mixTowardWhite(color: number, amount: number): number {
  const red = (color >> 16) & 0xff;
  const green = (color >> 8) & 0xff;
  const blue = color & 0xff;
  const mix = (channel: number): number =>
    Math.round(channel + (255 - channel) * Phaser.Math.Clamp(amount, 0, 1));
  return (mix(red) << 16) | (mix(green) << 8) | mix(blue);
}

export function isoToScreen(
  originX: number,
  originY: number,
  col: number,
  row: number,
  tileW: number,
  tileH: number,
): IsoPoint {
  return {
    x: originX + (col - row) * (tileW / 2),
    y: originY + (col + row) * (tileH / 2),
  };
}

export function drawIsoDiamond(
  graphics: Phaser.GameObjects.Graphics,
  centerX: number,
  centerY: number,
  halfW: number,
  halfH: number,
  color: number,
  alpha = 1,
): void {
  graphics.fillStyle(color, alpha);
  graphics.fillPoints(
    [
      new Phaser.Geom.Point(centerX, centerY - halfH),
      new Phaser.Geom.Point(centerX + halfW, centerY),
      new Phaser.Geom.Point(centerX, centerY + halfH),
      new Phaser.Geom.Point(centerX - halfW, centerY),
    ],
    true,
  );
}

export function drawSoftShadow(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  alpha = 0.16,
  color: number = PASTEL.shadow,
): void {
  // Two very soft layers fake a blurred contact shadow without a texture.
  graphics.fillStyle(color, alpha * 0.55);
  graphics.fillEllipse(x, y + 1, width * 1.08, height * 1.28);
  graphics.fillStyle(color, alpha);
  graphics.fillEllipse(x, y, width, height);
}

/**
 * A thick pastel isometric board, like a wooden toy diorama tile.
 * The top corner is at (originX, originY); the board grows towards the
 * bottom-right and bottom-left.
 */
export function drawIsoGround(
  graphics: Phaser.GameObjects.Graphics,
  options: IsoGroundOptions,
): void {
  const {
    originX,
    originY,
    cols,
    rows,
    tileW,
    tileH,
    topColors = [PASTEL.grassA, PASTEL.grassB],
    sideLight = PASTEL.sideLight,
    sideDark = PASTEL.sideDark,
    thickness = 26,
    shadowAlpha = 0.14,
    colorAt,
  } = options;

  const halfW = tileW / 2;
  const halfH = tileH / 2;
  const top = isoToScreen(originX, originY, 0, 0, tileW, tileH);
  const right = isoToScreen(originX, originY, cols, 0, tileW, tileH);
  const bottom = isoToScreen(originX, originY, cols, rows, tileW, tileH);
  const left = isoToScreen(originX, originY, 0, rows, tileW, tileH);

  // Floating shadow under the whole board.
  drawSoftShadow(
    graphics,
    (left.x + right.x) / 2,
    bottom.y + thickness + 16,
    right.x - left.x,
    tileH * 1.1,
    shadowAlpha,
  );

  // Extruded sides of the toy board.
  graphics.fillStyle(sideDark, 1);
  graphics.fillPoints(
    [
      new Phaser.Geom.Point(left.x, left.y),
      new Phaser.Geom.Point(bottom.x, bottom.y),
      new Phaser.Geom.Point(bottom.x, bottom.y + thickness),
      new Phaser.Geom.Point(left.x, left.y + thickness),
    ],
    true,
  );
  graphics.fillStyle(sideLight, 1);
  graphics.fillPoints(
    [
      new Phaser.Geom.Point(bottom.x, bottom.y),
      new Phaser.Geom.Point(right.x, right.y),
      new Phaser.Geom.Point(right.x, right.y + thickness),
      new Phaser.Geom.Point(bottom.x, bottom.y + thickness),
    ],
    true,
  );

  // Checkerboard top surface. The tiny overlap avoids antialias seams.
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const center = isoToScreen(
        originX,
        originY,
        col + 0.5,
        row + 0.5,
        tileW,
        tileH,
      );
      const explicit = colorAt?.(col, row) ?? null;
      const base = (col + row) % 2 === 0 ? topColors[0] : topColors[1];
      drawIsoDiamond(
        graphics,
        center.x,
        center.y,
        halfW + 1,
        halfH + 0.5,
        explicit ?? base,
      );
    }
  }

  // Rounded-looking cream rim catches the light along the two back edges.
  graphics.lineStyle(5, 0xffffff, 0.36);
  graphics.lineBetween(top.x, top.y + 2, right.x - 8, right.y - 4);
  graphics.lineBetween(top.x, top.y + 2, left.x + 8, left.y - 4);
}

export interface IsoBlockOptions {
  width: number;
  height: number;
  topColor: number;
  leftColor: number;
  rightColor: number;
  shadowAlpha?: number;
}

/**
 * A chunky rounded toy block. (x, y) is the centre of the top face.
 */
export function drawIsoBlock(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  options: IsoBlockOptions,
): void {
  const { width, height, topColor, leftColor, rightColor, shadowAlpha = 0.16 } =
    options;
  const halfW = width / 2;
  const halfH = width / 4;
  const baseY = y + halfH + height;

  drawSoftShadow(graphics, x, baseY + 6, width * 0.92, width * 0.26, shadowAlpha);

  // Left face.
  graphics.fillStyle(leftColor, 1);
  graphics.fillPoints(
    [
      new Phaser.Geom.Point(x - halfW, y),
      new Phaser.Geom.Point(x, y + halfH),
      new Phaser.Geom.Point(x, y + halfH + height),
      new Phaser.Geom.Point(x - halfW, y + height),
    ],
    true,
  );

  // Right face.
  graphics.fillStyle(rightColor, 1);
  graphics.fillPoints(
    [
      new Phaser.Geom.Point(x, y + halfH),
      new Phaser.Geom.Point(x + halfW, y),
      new Phaser.Geom.Point(x + halfW, y + height),
      new Phaser.Geom.Point(x, y + halfH + height),
    ],
    true,
  );

  // Top face.
  drawIsoDiamond(graphics, x, y, halfW, halfH, topColor);

  // Glossy top highlight and rim.
  graphics.fillStyle(0xffffff, 0.18);
  graphics.fillPoints(
    [
      new Phaser.Geom.Point(x, y - halfH + 4),
      new Phaser.Geom.Point(x + halfW - 7, y - 1),
      new Phaser.Geom.Point(x, y + halfH - 5),
      new Phaser.Geom.Point(x - halfW + 7, y - 1),
    ],
    true,
  );
  graphics.lineStyle(2.5, 0xffffff, 0.4);
  graphics.lineBetween(x, y - halfH, x + halfW, y);
  graphics.lineBetween(x, y - halfH, x - halfW, y);
}

export function drawIsoTree(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  groundY: number,
  scale = 1,
  canopyColor: number = PASTEL.mint,
  canopyLight: number = 0xd8f7e6,
): void {
  const s = scale;
  drawSoftShadow(graphics, x, groundY + 2, 78 * s, 22 * s, 0.14);

  // Trunk.
  graphics.fillStyle(PASTEL.brownDark, 1);
  graphics.fillRoundedRect(x - 8 * s, groundY - 46 * s, 16 * s, 48 * s, 7 * s);
  graphics.fillStyle(PASTEL.brown, 1);
  graphics.fillRoundedRect(x - 6 * s, groundY - 46 * s, 9 * s, 48 * s, 5 * s);

  // Round, layered canopy: dark base, lighter middle, glossy top-left.
  graphics.fillStyle(canopyColor, 1);
  graphics.fillCircle(x, groundY - 68 * s, 36 * s);
  graphics.fillCircle(x - 27 * s, groundY - 54 * s, 23 * s);
  graphics.fillCircle(x + 27 * s, groundY - 56 * s, 21 * s);
  graphics.fillStyle(canopyLight, 1);
  graphics.fillCircle(x - 8 * s, groundY - 78 * s, 25 * s);
  graphics.fillCircle(x + 19 * s, groundY - 66 * s, 16 * s);
  graphics.fillStyle(0xffffff, 0.45);
  graphics.fillEllipse(x - 14 * s, groundY - 86 * s, 22 * s, 12 * s);
}

export function drawIsoBush(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  groundY: number,
  scale = 1,
  color: number = PASTEL.grassB,
): void {
  drawSoftShadow(graphics, x, groundY + 1, 66 * scale, 18 * scale, 0.12);
  graphics.fillStyle(color, 1);
  graphics.fillCircle(x - 18 * scale, groundY - 14 * scale, 20 * scale);
  graphics.fillCircle(x + 16 * scale, groundY - 16 * scale, 22 * scale);
  graphics.fillCircle(x, groundY - 26 * scale, 25 * scale);
  graphics.fillStyle(0xffffff, 0.32);
  graphics.fillEllipse(x - 6 * scale, groundY - 36 * scale, 24 * scale, 12 * scale);
}

export function drawIsoFlower(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  groundY: number,
  petalColor: number,
  scale = 1,
): void {
  graphics.lineStyle(3 * scale, 0x78b98f, 1);
  graphics.lineBetween(x, groundY, x, groundY - 16 * scale);
  graphics.fillStyle(petalColor, 1);
  graphics.fillCircle(x - 5 * scale, groundY - 18 * scale, 5 * scale);
  graphics.fillCircle(x + 5 * scale, groundY - 18 * scale, 5 * scale);
  graphics.fillCircle(x, groundY - 23 * scale, 5 * scale);
  graphics.fillCircle(x, groundY - 13 * scale, 5 * scale);
  graphics.fillStyle(0xfff0a6, 1);
  graphics.fillCircle(x, groundY - 18 * scale, 3.4 * scale);
}

/**
 * A small fence made from chunky round posts along a straight line.
 */
export function drawIsoFence(
  graphics: Phaser.GameObjects.Graphics,
  startX: number,
  startY: number,
  count: number,
  stepX: number,
  stepY: number,
): void {
  for (let index = 0; index < count; index += 1) {
    const x = startX + index * stepX;
    const y = startY + index * stepY;
    graphics.fillStyle(0xffffff, 0.5);
    graphics.fillRoundedRect(x - 7, y - 34, 14, 36, 7);
    graphics.fillStyle(0xf4d9bb, 1);
    graphics.fillRoundedRect(x - 5, y - 34, 8, 36, 4);
    graphics.fillStyle(0xffffff, 0.9);
    graphics.fillCircle(x, y - 36, 7);
  }

  graphics.lineStyle(5, 0xffffff, 0.55);
  graphics.lineBetween(startX, startY - 24, startX + (count - 1) * stepX, startY + (count - 1) * stepY - 24);
  graphics.lineStyle(3, 0xf5dcc0, 1);
  graphics.lineBetween(startX, startY - 22, startX + (count - 1) * stepX, startY + (count - 1) * stepY - 22);
}

/**
 * Decorative pastel "toy box" cluster used in the background corners.
 */
export function drawIsoBlockCluster(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  groundY: number,
  scale = 1,
): void {
  drawIsoBlock(graphics, x, groundY - 54 * scale, {
    width: 96 * scale,
    height: 44 * scale,
    topColor: PASTEL.lilac,
    leftColor: 0xb9a8ea,
    rightColor: 0xa794df,
  });
  drawIsoBlock(graphics, x + 44 * scale, groundY - 20 * scale, {
    width: 70 * scale,
    height: 36 * scale,
    topColor: PASTEL.peach,
    leftColor: 0xf0b7a6,
    rightColor: 0xe6a493,
  });
  drawIsoBlock(graphics, x - 50 * scale, groundY - 14 * scale, {
    width: 58 * scale,
    height: 30 * scale,
    topColor: PASTEL.butter,
    leftColor: 0xf0d17d,
    rightColor: 0xe4c165,
  });
}
