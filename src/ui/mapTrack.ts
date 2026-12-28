import { nearPromenade } from '../data/promenade.ts';
import { railway, railRed, supportBlue } from '../games/coaster/railway.ts';

type Point = { x: number; y: number };
type Position = Point & { z: number };

// Compress the outer turns more than the centre to fit the whole ride on
// the map without narrowing the corridor either side of the castle.
export function project({ x, y, z }: Position) {
  const dx = x - 640;
  return { x: 632 + dx * (.94 - .14 * (dx / 780) ** 2), y: 94 + z * .817 - y * .31 };
}

const red = '#' + railRed.toString(16);
const blue = '#' + supportBlue.toString(16);

export function drawMapTrack(ctx: CanvasRenderingContext2D) {
  const sections = railway.map(section => ({
    left: project(section.left), right: project(section.right),
    tieLeft: project(section.tieLeft), tieRight: project(section.tieRight),
    top: project(section.base), foot: project({ ...section.base, y: 0 }),
    height: section.center.y, support: section.support, goldTie: section.goldTie,
  }));
  ctx.lineJoin = ctx.lineCap = 'round';

  function line(a: Point, b: Point, width: number, color: string) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // Paint short spans from the low track up, so the upper bridge and its
  // sleepers cover the lower track at crossings. Join the last span to the station.
  const spans = [];
  for (let i = 0; i < sections.length; i += 12) {
    const span = sections.slice(i, i + 12);
    const next = sections[(i + span.length) % sections.length];
    spans.push({ span, next, height: span[Math.floor(span.length / 2)].height });
  }
  spans.sort((a, b) => a.height - b.height);
  for (const { span, next } of spans) {
    for (const { support, foot, top, tieLeft, tieRight } of span) {
      if (!support || nearPromenade(foot.x, foot.y, 10)) continue;
      ctx.beginPath();
      ctx.ellipse(foot.x, foot.y, 7, 4, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#108c90';
      ctx.fill();
      line(top, foot, 6, '#166291');
      line(top, foot, 3.5, '#43b7dd');
      const brace = { x: top.x, y: Math.min(foot.y, top.y + 12) };
      line(brace, tieLeft, 4, blue);
      line(brace, tieRight, 4, blue);
    }
    for (const { tieLeft, tieRight, goldTie } of span) {
      line(tieLeft, tieRight, 6, '#ad663e');
      line(tieLeft, tieRight, 4.3, goldTie ? '#ffc534' : '#fff7de');
    }
    for (const rail of ['left', 'right'] as const) {
      const path = new Path2D();
      const first = span[0][rail], second = (span[1] ?? next)[rail];
      const last = span[span.length - 1][rail], end = next[rail];
      // Overlap adjacent spans slightly to avoid seams at fractional pixels.
      path.moveTo(first.x + (first.x - second.x) * .14, first.y + (first.y - second.y) * .14);
      for (const section of span) path.lineTo(section[rail].x, section[rail].y);
      path.lineTo(end.x + (end.x - last.x) * .14, end.y + (end.y - last.y) * .14);
      ctx.save();
      ctx.lineCap = 'butt';
      ctx.translate(0, 1);
      ctx.lineWidth = 7.5;
      ctx.strokeStyle = '#aa2940';
      ctx.stroke(path);
      ctx.translate(0, -1);
      ctx.lineWidth = 5.8;
      ctx.strokeStyle = red;
      ctx.stroke(path);
      ctx.translate(0, -1.4);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#ffaf95';
      ctx.stroke(path);
      ctx.restore();
    }
  }
}
