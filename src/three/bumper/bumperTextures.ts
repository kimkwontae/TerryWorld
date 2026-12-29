import * as THREE from 'three';
import { isLowPerformance } from '../../systems/PerformanceProfile';

export function makeMatteMaterial(
  parameters: THREE.MeshStandardMaterialParameters,
): THREE.Material {
  if (!isLowPerformance()) {
    return new THREE.MeshStandardMaterial(parameters);
  }
  return new THREE.MeshLambertMaterial({
    color: parameters.color,
    map: parameters.map ?? null,
    emissive: parameters.emissive,
    emissiveIntensity: parameters.emissiveIntensity,
    transparent: parameters.transparent,
    opacity: parameters.opacity,
    side: parameters.side,
    depthWrite: parameters.depthWrite,
  });
}

export function makeFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  if (context) {
    const cells = 8;
    const size = canvas.width / cells;
    const colors = ['#fff4e4', '#ffe8cf', '#fff7ec', '#ffe2c4'];
    for (let row = 0; row < cells; row += 1) {
      for (let col = 0; col < cells; col += 1) {
        context.fillStyle = colors[(row * 3 + col * 5) % colors.length];
        context.fillRect(col * size, row * size, size, size);
      }
    }
    // Soft pastel confetti dots, like the 2D arenas.
    const dots = [
      [80, 110, '#ffd0df'],
      [400, 150, '#cfe8ff'],
      [200, 360, '#fff0a8'],
      [420, 390, '#d8f1d8'],
      [310, 70, '#ffe2c7'],
    ];
    dots.forEach(([x, y, color]) => {
      context.fillStyle = String(color);
      context.globalAlpha = 0.55;
      context.beginPath();
      context.arc(Number(x), Number(y), 22, 0, Math.PI * 2);
      context.fill();
    });
    context.globalAlpha = 1;
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function makeSkyTexture(sky: { sky: number; horizon: number }): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, '#' + sky.sky.toString(16).padStart(6, '0'));
    gradient.addColorStop(.45, '#' + sky.horizon.toString(16).padStart(6, '0'));
    context.fillStyle = gradient;
    context.fillRect(0, 0, 16, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function makeStarShape(): THREE.Shape {
  const shape = new THREE.Shape();
  // Match the rounded reward icon. Three uses positive Y for the top tip.
  const corners = Array.from({ length: 10 }, (_, i) => {
    const angle = Math.PI / 2 - i * Math.PI / 5;
    const radius = i % 2 ? .23 : .46;
    return new THREE.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius);
  });
  corners.forEach((p, i) => {
    const trim = i % 2 ? .14 : .24;
    const start = p.clone().lerp(corners[(i + 9) % 10], trim);
    const end = p.clone().lerp(corners[(i + 1) % 10], trim);
    if (i === 0) shape.moveTo(start.x, start.y);
    else shape.lineTo(start.x, start.y);
    shape.quadraticCurveTo(p.x, p.y, end.x, end.y);
  });
  shape.closePath();
  return shape;
}

/**
 * The 3D bumper-car arena. Keeps all gameplay logic in normal world units and
 * uses Three only for the visuals and the follow camera.
 */
