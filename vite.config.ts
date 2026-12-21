import { cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    host: true,
    port: 5173,
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 2000,
    copyPublicDir: false,
  },
  plugins: [{
    name: 'offline-game-assets',
    apply: 'build',
    writeBundle({ dir }) {
      // Keep source art, generation drafts and old packs out of the offline APK.
      for (const path of ['assets/toy', 'assets/audio', 'assets/park/NanumSquareRoundB.woff2', 'licenses']) {
        cpSync(resolve('public', path), resolve(dir ?? 'dist', path), { recursive: true });
      }
    },
  }],
});
