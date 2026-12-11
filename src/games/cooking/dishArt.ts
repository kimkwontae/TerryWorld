import type Phaser from 'phaser';

type Graphics = Phaser.GameObjects.Graphics;

function plate(g: Graphics): void {
  g.fillStyle(0xffffff).fillEllipse(0, 46, 326, 108);
  g.fillStyle(0xddeaf4).fillEllipse(0, 43, 286, 84);
  g.fillStyle(0xfafcff).fillEllipse(0, 38, 247, 64);
}

function bowl(g: Graphics, color: number): void {
  g.fillStyle(0xc3dcee).fillEllipse(0, 30, 238, 80);
  g.fillStyle(0xf9fcff).fillEllipse(0, 12, 244, 94);
  g.fillStyle(color).fillEllipse(0, 8, 214, 68);
  g.fillStyle(0xffffff, 0.34).fillEllipse(-62, -4, 37, 10);
}

function fruitPiece(g: Graphics, x: number, y: number, color: number): void {
  g.fillStyle(color).fillRoundedRect(x - 14, y - 11, 28, 22, 6);
  g.fillStyle(0xffffff, 0.34).fillEllipse(x - 4, y - 4, 11, 5);
}

function soup(g: Graphics, surface: number, edge: number): void {
  plate(g);
  bowl(g, edge);
  g.fillStyle(surface).fillEllipse(0, 4, 191, 55);
  g.fillStyle(0xffe7b5).fillEllipse(-59, -4, 32, 10);
  g.fillStyle(0xffd166).fillRoundedRect(-32, 13, 17, 13, 4);
  g.fillRoundedRect(12, 10, 15, 13, 4).fillRoundedRect(32, -6, 15, 13, 4);
  g.fillStyle(0x56af6b).fillEllipse(-43, -17, 27, 13).fillEllipse(61, 12, 23, 11);
  g.lineStyle(9, 0xacbacb).lineBetween(127, -15, 108, 72);
  g.fillStyle(0xcbd5e1).fillEllipse(129, -20, 34, 24);
}

function sandwich(g: Graphics): void {
  plate(g);
  g.fillStyle(0xaf6e2f).fillRoundedRect(-111, 17, 222, 39, 17);
  g.fillStyle(0xf3bd6f).fillRoundedRect(-106, 14, 212, 30, 15);
  g.fillStyle(0x75bc75).fillRoundedRect(-119, 10, 238, 19, 9);
  g.fillStyle(0xf5a07a).fillRoundedRect(-102, -3, 204, 25, 12);
  g.fillStyle(0xc68238).fillRoundedRect(-116, -45, 232, 54, 23);
  g.fillStyle(0xf8c980).fillRoundedRect(-111, -47, 222, 40, 21);
  g.fillStyle(0xffe5ad).fillRoundedRect(-87, -39, 125, 8, 4);
  g.lineStyle(5, 0x9e773f).lineBetween(10, -37, 10, -76);
  g.fillStyle(0xf77264).fillTriangle(10, -78, 47, -67, 10, -55);
}

function pizza(g: Graphics): void {
  plate(g);
  g.fillStyle(0xbe7636).fillEllipse(0, 20, 246, 120);
  g.fillStyle(0xf3b663).fillEllipse(0, 10, 242, 113);
  g.fillStyle(0xe85d45).fillEllipse(0, 7, 206, 92);
  g.fillStyle(0xffd886).fillEllipse(0, 4, 186, 76);
  for (const [x, y] of [[-61, -3], [-22, 22], [1, -16], [45, 14], [67, -10]]) {
    g.fillStyle(0xd84741).fillEllipse(x, y, 31, 19);
    g.fillStyle(0xf97d59).fillEllipse(x - 3, y - 2, 21, 12);
  }
  g.fillStyle(0xf5ad35).fillEllipse(-45, 12, 11, 8).fillEllipse(24, -7, 11, 8).fillEllipse(14, 23, 11, 8);
}

function toast(g: Graphics): void {
  plate(g);
  g.fillStyle(0xb87838).fillRoundedRect(-96, -43, 192, 108, 31);
  g.fillStyle(0xd39550).fillRoundedRect(-96, -51, 192, 101, 28);
  g.fillStyle(0xffdda0).fillRoundedRect(-85, -44, 170, 83, 23);
  g.fillStyle(0xfff5ce).fillRoundedRect(-71, -33, 142, 59, 19);
  for (const [x, y] of [[-47, -10], [5, 17], [45, -15]]) {
    g.fillStyle(0xe69b35).fillEllipse(x, y, 31, 22);
    g.fillStyle(0xffdd76).fillEllipse(x, y - 2, 27, 18);
    g.fillStyle(0xaf6b41, 0.55).fillCircle(x, y - 2, 2.5);
  }
  fruitPiece(g, -11, -20, 0xe74253);
  fruitPiece(g, -37, 18, 0xed5460);
  fruitPiece(g, 50, 15, 0xe74253);
}

function skewer(g: Graphics): void {
  plate(g);
  g.lineStyle(7, 0xb88446).lineBetween(-119, 64, 117, -45);
  for (const [x, y] of [[-65, 31], [-2, 2], [60, -26]]) {
    g.lineStyle(18, 0xe97558).beginPath().arc(x, y, 22, -0.2, 3.1).strokePath();
    g.lineStyle(9, 0xffb28b).beginPath().arc(x, y - 1, 22, 0.55, 2.55).strokePath();
    g.fillStyle(0xd6594c).fillTriangle(x + 11, y - 11, x + 34, y - 14, x + 23, y + 7);
  }
  fruitPiece(g, -37, 28, 0xf2bd45);
  fruitPiece(g, 24, 4, 0xf2bd45);
  citrus(g, 88, 42, 25, 0xffd65c);
}

function citrus(g: Graphics, x: number, y: number, radius: number, color: number): void {
  g.fillStyle(color).fillCircle(x, y, radius);
  g.lineStyle(2, 0xfff4ca).strokeCircle(x, y, radius * 0.85);
  for (let index = 0; index < 6; index += 1) {
    const angle = index * Math.PI / 3;
    g.lineBetween(x, y, x + Math.cos(angle) * radius * 0.81, y + Math.sin(angle) * radius * 0.81);
  }
}

const DISH_ART = {
  tomatoSoup: (g: Graphics) => soup(g, 0xe65c35, 0xc34430),
  carrotSoup: (g: Graphics) => soup(g, 0xf5a13f, 0xe78228),
  fruitSalad(g: Graphics): void {
    plate(g);
    bowl(g, 0x82c68e);
    fruitPiece(g, -55, 3, 0xf46a57);
    fruitPiece(g, -21, -12, 0xffd875);
    fruitPiece(g, 16, 0, 0xef4e5e);
    fruitPiece(g, 50, 10, 0xffc4a5);
    fruitPiece(g, -11, 21, 0xffdb84);
    g.lineStyle(7, 0xa5b4c5).lineBetween(-128, -26, -124, 66);
    g.lineStyle(4, 0xa5b4c5).lineBetween(-139, -46, -137, -24);
    g.lineBetween(-130, -46, -129, -24).lineBetween(-121, -46, -121, -24);
    g.lineBetween(-137, -24, -121, -24);
  },
  fishSandwich: sandwich,
  tomatoPizza: pizza,
  fruitToast: toast,
  shrimpSkewer: skewer,
  grilledFish(g: Graphics): void {
    plate(g);
    g.fillStyle(0xbb804c).fillTriangle(-72, 12, -124, -21, -130, 51);
    g.fillStyle(0xdca371).fillEllipse(0, 13, 192, 77);
    g.fillStyle(0xf4bf89).fillEllipse(-20, 13, 134, 59);
    g.fillStyle(0x77452f).fillCircle(69, 8, 5);
    g.lineStyle(5, 0xb46b42);
    g.lineBetween(-55, -2, -43, 24).lineBetween(-26, -6, -13, 22).lineBetween(4, -8, 17, 19);
    fruitPiece(g, -29, 55, 0xea8850);
    fruitPiece(g, 1, 48, 0xf2a14e);
    citrus(g, 93, 41, 28, 0xffd65c);
  },
  stewedApple(g: Graphics): void {
    plate(g);
    bowl(g, 0xc88458);
    for (const [x, y, angle] of [[-58, 2, 1.45], [-13, -12, 1.1], [32, 5, 0.9], [65, 4, 1.6]]) {
      g.fillStyle(0xb85b3a).slice(x, y, 22, angle, angle + 2.35).fillPath();
      g.fillStyle(0xf4bb79).slice(x, y, 18, angle, angle + 2.35).fillPath();
    }
    g.fillStyle(0xffdda0).fillEllipse(-7, 23, 27, 8);
  },
  orangeJuice(g: Graphics): void {
    g.fillStyle(0xc9d9e9, 0.48).fillEllipse(0, 88, 182, 24);
    g.lineStyle(9, 0xf27d8b).lineBetween(26, -22, 58, -77);
    g.lineBetween(58, -77, 88, -77);
    g.fillStyle(0xd4ebf7).fillPoints([{ x: -62, y: -52 }, { x: 62, y: -52 }, { x: 42, y: 79 }, { x: -42, y: 79 }], true);
    g.fillStyle(0xf5a744).fillPoints([{ x: -53, y: -25 }, { x: 53, y: -25 }, { x: 37, y: 71 }, { x: -37, y: 71 }], true);
    g.fillStyle(0xffc766).fillEllipse(0, -25, 106, 27);
    g.lineStyle(5, 0xf1fbff).strokeEllipse(0, -52, 125, 29);
    g.fillStyle(0xffffff, 0.45).fillRoundedRect(-34, -12, 10, 62, 5);
    citrus(g, -51, -45, 27, 0xf8a74c);
  },
};

export type DishId = keyof typeof DISH_ART;

export function drawDish(graphics: Graphics, id: DishId): void {
  DISH_ART[id](graphics);
}
