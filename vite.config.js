import { defineConfig } from 'vite';
import { resolve } from 'path';

const rootDir = import.meta.dirname;

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: resolve(rootDir, 'index.html'),
        jacquard: resolve(rootDir, 'jacquard/index.html'),
        census: resolve(rootDir, 'census/index.html'),
        punchCard: resolve(rootDir, 'punch-card/index.html'),
        eniac: resolve(rootDir, 'eniac/index.html'),
        binac: resolve(rootDir, 'binac/index.html'),
        relay: resolve(rootDir, 'relay/index.html'),
        vacuumTube: resolve(rootDir, 'vacuum-tube/index.html'),
        lightBulb: resolve(rootDir, 'light-bulb/index.html'),
        transistor: resolve(rootDir, 'transistor/index.html'),
      },
    },
  },
});
