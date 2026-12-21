export interface PerformanceProfile {
  lowPower: boolean;
  targetFps: number;
  fpsLimit: number;
  antialias: boolean;
  maxThreePixelRatio: number;
  webgl: boolean;
  reason: string;
}

let cached: PerformanceProfile | null = null;

const LOW_GPU_PATTERN =
  /swiftshader|llvmpipe|software|videocore|mali-4|mali-t[0-9]|mali-g(3\d|5[0-3]|7[0-2])|adreno.*(3\d\d|4\d\d|5\d\d|6[0-2]\d)|powervr|gma|intel.*hd graphics [2-6]/i;
const HIGH_GPU_PATTERN =
  /adreno.*(7\d\d|8\d\d)|mali-g(7[6-9]|8\d)|apple m\d|nvidia|geforce|rtx|radeon rx/i;

function queryOverride(): boolean | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const value = new URLSearchParams(window.location.search).get('perf');
  if (value === 'low') {
    return true;
  }
  if (value === 'high') {
    return false;
  }
  return null;
}

interface RendererInfo {
  renderer: string;
  webgl: boolean;
}

function readRendererInfo(): RendererInfo {
  if (typeof document === 'undefined') {
    return { renderer: '', webgl: false };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ??
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      return { renderer: '', webgl: false };
    }
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = debugInfo
      ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);
    // Release the probe context immediately; some Android WebViews have tight
    // WebGL context limits (Phaser and Three each need their own context).
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return { renderer: String(renderer || '').toLowerCase(), webgl: true };
  } catch {
    return { renderer: '', webgl: false };
  }
}

function detectProfile(): PerformanceProfile {
  const override = queryOverride();
  const nav = (typeof navigator !== 'undefined' ? navigator : {}) as Navigator & {
    deviceMemory?: number;
  };
  const cores = nav.hardwareConcurrency || 4;
  const memory = nav.deviceMemory;
  const { renderer, webgl } = readRendererInfo();
  const android = /android/i.test(nav.userAgent || '');
  const gpuLow = !webgl || LOW_GPU_PATTERN.test(renderer);
  const gpuHigh = webgl && !gpuLow && HIGH_GPU_PATTERN.test(renderer);

  let lowPower = false;
  let reason = 'high';

  if (override !== null) {
    lowPower = override;
    reason = 'query';
  } else if (gpuLow) {
    lowPower = true;
    reason = webgl ? 'gpu-low' : 'no-webgl';
  } else if (memory !== undefined && memory <= 3) {
    lowPower = true;
    reason = 'memory-low';
  } else if (cores <= 4) {
    lowPower = true;
    reason = 'cores-low';
  } else if (memory !== undefined && memory <= 4 && !gpuHigh) {
    lowPower = true;
    reason = 'memory-mid';
  } else if (android && !gpuHigh) {
    // Android WebView often omits deviceMemory. Without a clearly modern GPU,
    // prefer a steady 30 fps over an unstable 40-60 fps.
    lowPower = true;
    reason = 'android-unknown-gpu';
  } else if (memory === undefined && !gpuHigh) {
    lowPower = true;
    reason = 'unknown-device';
  }

  return {
    lowPower,
    targetFps: lowPower ? 30 : 60,
    fpsLimit: lowPower ? 30 : 60,
    antialias: !lowPower,
    maxThreePixelRatio: lowPower ? 1 : 1.5,
    webgl,
    reason,
  };
}

export function getPerformanceProfile(): PerformanceProfile {
  if (!cached) {
    cached = detectProfile();
    if (typeof console !== 'undefined') {
      console.info(
        `[Performance] mode=${cached.lowPower ? 'low' : 'high'} (${cached.reason}) fps=${cached.targetFps} webgl=${cached.webgl}`,
      );
    }
  }
  return cached;
}

export function isLowPerformance(): boolean {
  return getPerformanceProfile().lowPower;
}
