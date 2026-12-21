import Phaser from 'phaser';

export type ActionIcon = 'home' | 'replay' | 'play' | 'sound' | 'flame';

export function actionIcon(scene: Phaser.Scene, name: ActionIcon): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  switch (name) {
    case 'home':
      g.fillStyle(0xff946b).fillRoundedRect(-14, -4, 28, 22, 5);
      g.fillStyle(0xeb5265).fillTriangle(-20, -2, 20, -2, 0, -21);
      g.fillStyle(0xfff8de).fillRoundedRect(-5, 5, 10, 13, 3);
      break;
    case 'replay':
      g.lineStyle(6, 0x116954).beginPath().arc(0, 0, 15, -0.6, 4.3).strokePath();
      g.fillStyle(0x116954).fillTriangle(-8, -22, 7, -14, -8, -6);
      break;
    case 'play':
      g.fillStyle(0x116954).fillTriangle(-11, -17, 16, 0, -11, 17);
      break;
    case 'sound':
      g.fillStyle(0x9f5926).fillRoundedRect(-17, -7, 13, 14, 4).fillTriangle(-14, 0, 0, -16, 0, 16);
      g.lineStyle(4, 0x9f5926).beginPath().arc(0, 0, 12, -0.9, 0.9).strokePath();
      break;
    case 'flame':
      g.fillStyle(0xef533b).fillTriangle(-14, 4, -4, -20, 14, 4).fillCircle(0, 4, 14);
      g.fillStyle(0xffed7d).fillTriangle(-7, 10, 2, -4, 7, 10).fillCircle(0, 10, 7);
      break;
  }
  return g;
}
