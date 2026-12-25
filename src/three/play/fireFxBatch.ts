import * as T from 'three';

export interface SpriteBatch {
  mesh: T.InstancedMesh;
  material: T.ShaderMaterial;
  geometry: T.PlaneGeometry;
  colorArray: Float32Array;
  alphaArray: Float32Array;
  colorAttr: T.InstancedBufferAttribute;
  alphaAttr: T.InstancedBufferAttribute;
  count: number;
  baseQ: T.Quaternion;
  zAxis: T.Vector3;
  matrix: T.Matrix4;
  position: T.Vector3;
  quaternion: T.Quaternion;
  rotQ: T.Quaternion;
  scale: T.Vector3;
}

export function createBatch(
  scene: T.Scene,
  texture: T.Texture,
  capacity: number,
  blending: T.Blending,
  order: number,
): SpriteBatch {
  const geometry = new T.PlaneGeometry(1, 1);
  const colorArray = new Float32Array(capacity * 3);
  const alphaArray = new Float32Array(capacity);
  const colorAttr = new T.InstancedBufferAttribute(colorArray, 3);
  const alphaAttr = new T.InstancedBufferAttribute(alphaArray, 1);
  geometry.setAttribute('aColor', colorAttr);
  geometry.setAttribute('aAlpha', alphaAttr);
  const material = new T.ShaderMaterial({
    uniforms: { map: { value: texture } },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aAlpha;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vUv = uv;
        vColor = aColor;
        vAlpha = aAlpha;
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D map;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 tex = texture2D(map, vUv);
        float alpha = tex.a * vAlpha;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(tex.rgb * vColor, alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    blending,
  });
  const mesh = new T.InstancedMesh(geometry, material, capacity);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  mesh.count = 0;
  scene.add(mesh);
  return {
    mesh,
    material,
    geometry,
    colorArray,
    alphaArray,
    colorAttr,
    alphaAttr,
    count: 0,
    baseQ: new T.Quaternion(),
    zAxis: new T.Vector3(0, 0, 1),
    matrix: new T.Matrix4(),
    position: new T.Vector3(),
    quaternion: new T.Quaternion(),
    rotQ: new T.Quaternion(),
    scale: new T.Vector3(),
  };
}

export function batchBegin(batch: SpriteBatch, cameraQ: T.Quaternion): void {
  batch.count = 0;
  batch.baseQ.copy(cameraQ);
}

export function batchAdd(
  batch: SpriteBatch,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  rotation: number,
  r: number,
  g: number,
  b: number,
  alpha: number,
  yaw: number,
): void {
  if (batch.count >= batch.mesh.instanceMatrix.count || alpha <= 0.002) {
    return;
  }
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  batch.position.set(x * cos + z * sin, y, -x * sin + z * cos);
  batch.rotQ.setFromAxisAngle(batch.zAxis, rotation);
  batch.quaternion.copy(batch.baseQ).multiply(batch.rotQ);
  batch.scale.set(width, height, 1);
  batch.matrix.compose(batch.position, batch.quaternion, batch.scale);
  batch.mesh.setMatrixAt(batch.count, batch.matrix);
  const c = batch.count * 3;
  batch.colorArray[c] = r;
  batch.colorArray[c + 1] = g;
  batch.colorArray[c + 2] = b;
  batch.alphaArray[batch.count] = alpha;
  batch.count++;
}

export function batchEnd(batch: SpriteBatch): void {
  batch.mesh.count = batch.count;
  batch.mesh.instanceMatrix.needsUpdate = true;
  batch.colorAttr.needsUpdate = true;
  batch.alphaAttr.needsUpdate = true;
}
