// One pair of shells at a time. Motion uses the scene clock, so a pause
// freezes the launch, trails and sound trigger together.
const palettes = [
  [0xff6298, 0xffdb70], [0x44efff, 0xff9cfc], [0xffb337, 0xff557d],
  [0xa581ff, 0x70fff0], [0x49ffbc, 0xffcf6b], [0xff78cb, 0x8bc6ff],
];
const flight = .56;
const lifetime = 1.72;
const rays = 46;
const trail = 6;
export const capacity = 2 * (rays * trail + 1);

type Spark = (x: number, y: number, z: number, size: number, color: number, alpha: number, tail?: number) => void;
export type Shell = {
  x: number; y: number; z: number; radius: number;
  age: number; index: number;
};
const paths = Array.from({ length: rays }, (_, i) => {
  const turn = i * 2.39996323;
  const z = (i + .5) * 2 / rays - 1;
  const scale = Math.sqrt(1 - z * z);
  return { x: Math.cos(turn) * scale, y: Math.sin(turn) * scale, z };
});

function draw(shell: Shell, spark: Spark, trailStep: number) {
  const { index, x, y, z, radius: r, age: t } = shell;
  const colors = palettes[index % palettes.length];
  if (t < 0) {
    for (let i = 0; i < 13; i++) {
      const u = Math.min(1, (-t + i * .013) / flight);
      spark(x - r * .19 * u, y - r * (1.2 * u + .55 * u * u), z,
        i ? .073 : .17, i ? 0xffbc53 : 0xfff9cc, (1 - i / 13) * (1 - u * u));
    }
    return;
  }
  if (t < .32) spark(x, y, z, .56, 0xfff6cb, (1 - t / .32) * .8);
  for (let i = 0; i < rays; i++) {
    const v = paths[i];
    const inner = i % 4 === 1;
    const life = lifetime * (.71 + .29 * ((i * 7) % 13) / 12);
    if (t >= life) continue;
    const intensity = Math.min(1, (life - t) * 1.8) * (.88 + .12 * Math.sin(t * 16 + i));
    const speed = inner ? .56 : .96 + .1 * Math.cos(i * 9);
    const color = colors[inner ? 1 : 0];
    for (let j = 0; j < trail; j++) {
      const age = t - j * trailStep;
      if (age < 0) break;
      const distance = r * speed * (1 - Math.exp(-age * 2.42));
      spark(x + distance * v.x, y + v.y * distance + r * age * (.14 - .28 * age),
        z + distance * v.z, j ? .095 - .009 * j : .162,
        color, Math.min(1, t * 9) * intensity * (j ? .65 * (1 - j / trail) : 1), j);
    }
  }
}

export class FireworkShow {
  private readonly shells: Shell[] = [];
  private remaining = .18;
  private index = 0;
  private readonly trailStep: number;

  constructor(trailStep = .034) { this.trailStep = trailStep; }

  reset() {
    this.shells.length = 0;
    this.remaining = .18;
    this.index = 0;
  }

  update(seconds: number, launch: (shell: Shell) => boolean, boom: (shell: Shell) => void, spark: Spark) {
    const dt = Math.min(.08, Math.max(0, seconds));
    this.remaining -= dt;
    if (this.remaining <= 0) {
      const index = this.index++;
      const shell = { x: 0, y: 0, z: 0, radius: 1, index, age: -flight };
      if (launch(shell)) this.shells.push(shell);
      this.remaining += index % 2 ? 2.67 : .82;
    }
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const shell = this.shells[i];
      const before = shell.age;
      shell.age += dt;
      if (shell.age >= lifetime) {
        this.shells.splice(i, 1);
        continue;
      }
      if (before < 0 && shell.age >= 0) boom(shell);
      draw(shell, spark, this.trailStep);
    }
  }
}
