import type Phaser from 'phaser';

interface MemoryInfo {
  usedJSHeapSize: number;
}

/** Optional on-device overlay enabled with ?diag=1 for long-play checks. */
export function installDiagnostics(game: Phaser.Game): void {
  if (typeof document === 'undefined' || !new URLSearchParams(window.location.search).has('diag')) {
    return;
  }
  const box = document.createElement('div');
  box.style.cssText = [
    'position:fixed', 'left:8px', 'bottom:8px', 'z-index:9999',
    'padding:4px 8px', 'border-radius:6px', 'font:12px monospace',
    'color:#e0faff', 'background:rgba(15,23,42,0.72)', 'pointer-events:none',
  ].join(';');
  document.body.appendChild(box);
  window.setInterval(() => {
    const active = game.scene.getScenes(true).map((scene) => scene.scene.key).join(',');
    const textures = Object.keys(game.textures.list).length;
    const memory = (performance as Performance & { memory?: MemoryInfo }).memory;
    const heap = memory ? `${(memory.usedJSHeapSize / 1048576).toFixed(1)}MB` : 'n/a';
    box.textContent = `FPS ${game.loop.actualFps.toFixed(0)} | textures ${textures} | heap ${heap} | ${active}`;
  }, 1000);
}
