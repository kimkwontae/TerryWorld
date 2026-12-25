import * as T from 'three';

const PI = Math.PI;
const TAU = PI * 2;

export function canvasTexture(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): T.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable');
  }
  paint(ctx, width, height);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.minFilter = T.LinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}

export function makeFlameTexture(low: boolean): T.CanvasTexture {
  return canvasTexture(128, low ? 192 : 256, (ctx, w, h) => {
    const cy = h - 10;
    const drawFlame = (scale = 1, ox = 0, oy = 0) => {
      const cx = w / 2 + ox;
      ctx.beginPath();
      ctx.moveTo(cx + ox * 0.15, cy + oy);
      ctx.bezierCurveTo(cx + 34 * scale, cy + oy, cx + 48 * scale, cy - 29 * scale + oy, cx + 40 * scale, cy - 56 * scale + oy);
      ctx.bezierCurveTo(cx + 35 * scale, cy - 80 * scale + oy, cx + 16 * scale, cy - 87 * scale + oy, cx + 13 * scale, cy - 112 * scale + oy);
      ctx.bezierCurveTo(cx + 11 * scale, cy - 132 * scale + oy, cx + 6 * scale, cy - 152 * scale + oy, cx - 2 * scale, cy - 168 * scale + oy);
      ctx.bezierCurveTo(cx - 10 * scale, cy - 142 * scale + oy, cx - 20 * scale, cy - 126 * scale + oy, cx - 18 * scale, cy - 102 * scale + oy);
      ctx.bezierCurveTo(cx - 16 * scale, cy - 80 * scale + oy, cx - 44 * scale, cy - 72 * scale + oy, cx - 46 * scale, cy - 42 * scale + oy);
      ctx.bezierCurveTo(cx - 48 * scale, cy - 18 * scale + oy, cx - 30 * scale, cy + oy, cx + ox * 0.15, cy + oy);
      ctx.closePath();
    };
    // Soft outer aura.
    ctx.save();
    ctx.filter = low ? 'blur(5px)' : 'blur(7px)';
    ctx.fillStyle = 'rgba(255,255,255,0.46)';
    drawFlame(1.06, 0, -2);
    ctx.fill();
    ctx.restore();
    // Main tongue, brighter near the base and fading at the tip.
    ctx.save();
    ctx.filter = low ? 'blur(1px)' : 'blur(1.6px)';
    const gradient = ctx.createLinearGradient(0, cy, 0, 6);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.3, 'rgba(255,255,255,0.98)');
    gradient.addColorStop(0.62, 'rgba(255,255,255,0.86)');
    gradient.addColorStop(0.86, 'rgba(255,255,255,0.42)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    drawFlame(1, 0, 0);
    ctx.fill();
    ctx.restore();
    // Hot glow at the rounded base.
    ctx.save();
    ctx.translate(w / 2 - 2, h * 0.7);
    ctx.scale(1, 1.35);
    const core = ctx.createRadialGradient(0, 0, 2, 0, 0, w * 0.34);
    core.addColorStop(0, 'rgba(255,255,255,0.95)');
    core.addColorStop(0.45, 'rgba(255,255,255,0.45)');
    core.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.34, 0, TAU);
    ctx.fill();
    ctx.restore();
  });
}

export function makePuffTexture(low: boolean): T.CanvasTexture {
  const size = low ? 64 : 128;
  return canvasTexture(size, size, (ctx, w, h) => {
    const blobs: Array<[number, number, number]> = [
      [0.5, 0.57, 0.31],
      [0.38, 0.49, 0.22],
      [0.63, 0.46, 0.23],
      [0.44, 0.36, 0.19],
      [0.59, 0.67, 0.22],
      [0.31, 0.66, 0.16],
      [0.71, 0.63, 0.16],
      [0.56, 0.25, 0.13],
    ];
    for (const [x, y, r] of blobs) {
      const g = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w);
      g.addColorStop(0, 'rgba(255,255,255,0.72)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.36)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x * w, y * h, r * w, 0, TAU);
      ctx.fill();
    }
    // Keep the corners fully transparent so puffs never show a square edge.
    const mask = ctx.createRadialGradient(w / 2, h / 2, w * 0.22, w / 2, h / 2, w * 0.5);
    mask.addColorStop(0, 'rgba(255,255,255,1)');
    mask.addColorStop(0.8, 'rgba(255,255,255,0.92)');
    mask.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  });
}

export function makeSoftTexture(): T.CanvasTexture {
  return canvasTexture(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.3, 'rgba(255,255,255,0.92)');
    g.addColorStop(0.68, 'rgba(255,255,255,0.32)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

export function makeStreakTexture(): T.CanvasTexture {
  const width = 64;
  const height = 128;
  const tex = canvasTexture(width, height, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const u = (x + 0.5) / w;
        const v = (y + 0.5) / h;
        const edge = Math.pow(Math.max(0, Math.sin(PI * u)), 0.55);
        const wave = Math.sin(TAU * (v * 3 + 0.18 * Math.sin(TAU * (v * 2 + u))));
        const strand = Math.sin(TAU * (u * 8 + 0.32 * Math.sin(TAU * v * 2)));
        const fine = Math.sin(TAU * (u * 3 + v * 5)) * 0.5 + 0.5;
        let a = edge * (0.86 + 0.1 * wave + 0.08 * strand) * (0.9 + 0.1 * fine);
        a = Math.max(0, Math.min(1, a));
        const core = Math.exp(-(((u - 0.5) / 0.23) ** 2));
        const i = (y * w + x) * 4;
        img.data[i] = Math.round(64 + 190 * core);
        img.data[i + 1] = Math.round(164 + 90 * core);
        img.data[i + 2] = 255;
        img.data[i + 3] = Math.round(a * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
  });
  tex.wrapS = T.ClampToEdgeWrapping;
  tex.wrapT = T.RepeatWrapping;
  return tex;
}

export function makePuddleTexture(): T.CanvasTexture {
  return canvasTexture(256, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(1, 0.5);
    const g = ctx.createRadialGradient(-10, -4, 8, 0, 0, 114);
    g.addColorStop(0, 'rgba(34,132,177,0.62)');
    g.addColorStop(0.55, 'rgba(57,168,214,0.54)');
    g.addColorStop(0.84, 'rgba(106,209,240,0.34)');
    g.addColorStop(1, 'rgba(190,241,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 114, 0, TAU);
    ctx.fill();
    // Soft sky reflections.
    ctx.fillStyle = 'rgba(225,250,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(-30, -16, 46, 17, -0.3, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.beginPath();
    ctx.ellipse(36, -30, 22, 7, 0.25, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.ellipse(24, 24, 30, 8, -0.15, 0, TAU);
    ctx.fill();
    ctx.restore();
  });
}
