import type Phaser from 'phaser';

const bands = [0xff647c, 0xff9d47, 0xffe768, 0x57ebaf, 0x49beff, 0xaa91ff];

// The riders keep orbiting together while the platform drops away.
export function flightSky(scene: Phaser.Scene) {
  const sky = scene.add.container(0, 0).setDepth(2).setAlpha(0);
  const background = scene.add.graphics();
  sky.add(background);
  background.fillStyle(0x65cbff).fillRect(-1400, -1000, 4080, 2500);
  for (let i = 0; i < 40; i++) {
    background.fillStyle(0xe4ffff, i / 40).fillRect(-1400, i * 18, 4080, 18);
  }
  const rainbow = scene.add.graphics();
  sky.add(rainbow);
  for (const [i, color] of bands.entries()) {
    rainbow.lineStyle(27, color).beginPath().arc(640, 870, 710 - i * 25, Math.PI, Math.PI * 2).strokePath();
  }
  const clouds = Array.from({ length: 14 }, (_, i) => {
    const cloud = scene.add.graphics();
    const size = .56 + (i * 43 % 80) / 90;
    cloud.fillStyle(0xc2e7ff).fillEllipse(0, 7, 265, 70)
      .fillStyle(0xfffdf6).fillCircle(-47, -15, 51).fillCircle(13, -36, 63)
      .fillCircle(77, -17, 40).fillEllipse(0, 0, 266, 62);
    cloud.setScale(size);
    sky.add(cloud);
    return cloud;
  });
  const stars = Array.from({ length: 26 }, (_, i) => {
    const star = scene.add.image((i * 437) % 1600 - 160, 116 + (i * 79) % 542, i % 4 ? 'spark' : 'star');
    sky.add(star);
    return star;
  });
  return (time: number, rise: number) => {
    sky.setAlpha(rise);
    rainbow.y = (1 - rise) * 600;
    clouds.forEach((cloud, i) => {
      const x = (i * 531 + 2400 - time * 36 * cloud.scaleX) % 2400 - 550;
      cloud.setPosition(x, 220 + i * 83 % 474 + 18 * Math.sin(time + i) - 330 * (1 - rise));
    });
    stars.forEach((star, i) => {
      const size = (i % 4 ? 28 : 54) * (.72 + .28 * Math.sin(i + time * 3.5));
      star.setDisplaySize(size, size).setAngle(time * 51 + i);
    });
  };
}
