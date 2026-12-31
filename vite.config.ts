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
    rollupOptions: {
      output: {
        // Android APK ZIP entries can omit the UTF-8 filename flag. Keep
        // Korean source names as lookup keys, with ASCII URLs in both packages.
        assetFileNames: asset => asset.names.some(name => name.endsWith('.mp3'))
          ? 'assets/voice-[hash:16][extname]'
          : 'assets/[name]-[hash][extname]',
      },
    },
  },
  plugins: [{
    name: 'offline-game-assets',
    apply: 'build',
    transformIndexHtml(html) {
      // Restrict production requests to the local Capacitor origin. The bridge
      // injects an inline bootstrap before loading our module.
      const policy = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' blob:; object-src 'none'; frame-src 'none'; base-uri 'none'";
      return html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}">`);
    },
    writeBundle({ dir }) {
      // Keep source art, generation drafts and old packs out of the offline APK.
      for (const path of ['assets/toy', 'assets/audio', 'assets/park/NanumSquareRoundB.woff2', 'licenses']) {
        cpSync(resolve('public', path), resolve(dir ?? 'dist', path), { recursive: true });
      }
    },
  }],
});
